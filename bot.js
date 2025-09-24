const { Telegraf } = require('telegraf');
const config = require('./config');
const Database = require('./database');
const WeatherService = require('./weather');
const logger = require('./logger');

class WeatherBot {
    constructor() {
        this.bot = new Telegraf(config.BOT_TOKEN);
        this.db = new Database();
        this.weatherService = new WeatherService();
        this.userStates = new Map();
        this.setupCommands();
        this.setupErrorHandling();
    }

    // Безопасная отправка сообщений
    async safeReply(ctx, message, options = {}, retries = 2) {
        if (!ctx || typeof ctx.reply !== 'function') {
            console.error('Ошибка: Некорректный объект контекста для reply');
            return false;
        }

        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                await ctx.reply(message, options);
                return true;
            } catch (error) {
                if (attempt === retries) {
                    console.error(`Ошибка при отправке сообщения после ${retries + 1} попыток:`, error);
                    return false;
                }

                console.log(`Попытка ${attempt + 1} не удалась, повторяем через 1 сек...`);
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
        return false;
    }

    async initialize() {
        try {
            await this.validateBotConfiguration();
            await this.clearOldUpdates();
            await this.startPolling();
            await this.setupBotCommands();
            logger.info('Bot инициализирован успешно');
        } catch (error) {
            logger.error('Ошибка инициализации бота', { error: error.message });
            throw error;
        }
    }

    async validateBotConfiguration() {
        try {
            logger.info('Проверка конфигурации бота...');

            // Проверяем токен
            if (!config.BOT_TOKEN || config.BOT_TOKEN.includes('your_telegram_bot_token')) {
                throw new Error('Не настроен BOT_TOKEN');
            }

            // Проверяем соединение с Telegram API
            const me = await this.bot.telegram.getMe();
            logger.botStarted(me);

            // Проверяем API ключ погоды
            if (!config.WEATHER_API_KEY || config.WEATHER_API_KEY.includes('your_openweather_api_key')) {
                logger.warn('Не настроен WEATHER_API_KEY');
            }

            return true;
        } catch (error) {
            throw new Error(`Ошибка валидации конфигурации: ${error.message}`);
        }
    }

    async startPolling() {
        try {
            console.log('Запуск polling...');
            const launchPromise = this.bot.launch({ polling: true });
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Launch timeout')), 5000)
            );

            await Promise.race([launchPromise, timeoutPromise]);
            console.log('Polling запущен успешно');
        } catch (error) {
            if (error.message === 'Launch timeout') {
                console.log('Telegraf launch timeout, but continuing...');
                return;
            }
            throw new Error(`Ошибка запуска polling: ${error.message}`);
        }
    }

    setupCommands() {
        // Telegraf command handlers
        this.bot.start((ctx) => this.handleStart(ctx));
        this.bot.command('weather', (ctx) => this.handleWeather(ctx));
        this.bot.command('stop', (ctx) => this.handleStop(ctx));
        this.bot.command('help', (ctx) => this.handleHelp(ctx));
        this.bot.command('menu', (ctx) => this.showMainMenu(ctx));
        this.bot.command('presentation', (ctx) => this.showPresentation(ctx));

        // City command with parameter
        this.bot.command('city', (ctx) => {
            const cityName = ctx.message.text.split(' ').slice(1).join(' ');
            if (cityName) {
                this.handleCity(ctx, [null, cityName]);
            } else {
                this.safeReply(ctx, 'Пожалуйста, укажите название города. Например: /city Москва');
            }
        });

        // Callback query handler
        this.bot.on('callback_query', (ctx) => this.handleCallbackQuery(ctx));

        // Text message handler
        this.bot.hears(/.+/, (ctx) => {
            if (ctx.message.text.startsWith('/')) {
                return;
            }

            const chatId = ctx.chat.id;
            const userState = this.userStates.get(chatId);

            if (userState === 'waiting_for_city') {
                this.handleCityInput(ctx);
            } else {
                this.handleUnknownCommand(ctx);
            }
        });
    }

    setupErrorHandling() {
        this.bot.on('error', (error) => {
            console.error('Ошибка бота:', error);
        });

        this.bot.on('polling_error', async (error) => {
            logger.pollingError(error);

            // Обработка ошибки "query is too old"
            if (error.message.includes('query is too old') ||
                error.message.includes('query ID is invalid')) {
                logger.info('Обнаружена ошибка устаревших обновлений, очищаем...');
                await this.clearOldUpdates();
                return;
            }

            // Обработка ошибок сети
            if (error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
                logger.warn('Проблемы с сетью, повторная попытка через 30 секунд...');
                setTimeout(() => {
                    this.restartPolling();
                }, 30000);
                return;
            }

            // Критические ошибки - полный перезапуск
            if (error.code === 'ETELEGRAM' && error.response?.statusCode >= 500) {
                logger.error('Критическая ошибка API, перезапуск через 60 секунд...');
                setTimeout(() => {
                    this.restartPolling();
                }, 60000);
                return;
            }
        });
    }

    async clearOldUpdates() {
        try {
            logger.debug('Получение старых обновлений...');
            const updates = await this.bot.telegram.getUpdates({ offset: -1 });

            if (updates.length > 0) {
                const lastUpdateId = updates[updates.length - 1].update_id;
                logger.info(`Найдено ${updates.length} обновлений, последний ID: ${lastUpdateId}`);

                // Подтверждаем обработку всех обновлений
                await this.bot.telegram.getUpdates({ offset: lastUpdateId + 1 });
                logger.updatesCleared(updates.length);
            } else {
                logger.debug('Старых обновлений не найдено');
            }
        } catch (error) {
            logger.error('Ошибка при очистке обновлений', { error: error.message });
        }
    }

    restartPolling() {
        try {
            logger.warn('Перезапуск polling...');
            this.bot.stopPolling();

            setTimeout(() => {
                this.bot.startPolling({ restart: true });
                logger.pollingRestarted();
            }, 5000);
        } catch (error) {
            logger.error('Ошибка при перезапуске polling', { error: error.message });
        }
    }

    async handleStart(ctx) {
        // Добавляем проверки безопасности для ctx
        if (!ctx || typeof ctx.reply !== 'function') {
            console.error('Ошибка: Некорректный объект контекста в handleStart');
            return;
        }

        if (!ctx.chat || !ctx.chat.id) {
            console.error('Ошибка: Отсутствует chat.id в контексте');
            return;
        }

        const chatId = ctx.chat.id;

        try {
            const users = await this.db.getActiveUsers();
            const user = users.find(u => u.chat_id === chatId);

            if (user) {
                await this.showMainMenu(ctx);
                return;
            }

            this.userStates.set(chatId, 'waiting_for_city');

            const welcomeMessage = `Привет! 👋

Я бот для уведомлений о дожде. Я буду предупреждать вас, когда вероятность дождя превышает ${config.RAIN_THRESHOLD}%.

🏙️ Напишите название вашего города:

💡 Примеры: Хуа Хин, Москва, Hua Hin, Moscow`;

            const keyboard = {
                inline_keyboard: [[
                    { text: '🧪 Тест API (случайная погода)', callback_data: 'test_weather' }
                ]]
            };

            await this.safeReply(ctx, welcomeMessage, {
                reply_markup: keyboard
            });
        } catch (error) {
            console.error('Ошибка отправки приветствия:', error);
            console.error('Контекст:', JSON.stringify(ctx, null, 2));
        }
    }

    async handleCity(ctx, match) {
        const chatId = ctx.chat.id;
        const city = match[1].trim();

        if (!city) {
            await this.safeReply(ctx, 'Пожалуйста, укажите название города. Например: /city Москва');
            return;
        }

        try {
            const weatherData = await this.weatherService.getWeatherData(city);

            await this.db.addUser(chatId, weatherData.city);

            const confirmMessage = `✅ Город успешно установлен: ${weatherData.city}

Теперь я буду отправлять вам уведомления о дожде каждый час, если вероятность осадков превысит ${config.RAIN_THRESHOLD}%.

Текущая погода:
${this.weatherService.formatWeatherMessage(weatherData)}`;

            await this.safeReply(ctx, confirmMessage);

        } catch (error) {
            console.error('Ошибка установки города:', error);
            await this.safeReply(ctx, `❌ Ошибка: ${error.message}\n\nПроверьте правильность написания названия города.`);
        }
    }

    async handleWeather(ctx) {
        const chatId = ctx.chat.id;
        await this.handleWeatherButton(chatId);
    }

    async handleStop(ctx) {
        const chatId = ctx.chat.id;
        await this.handleStopButton(chatId);
    }

    async handleHelp(ctx) {
        const chatId = ctx.chat.id;
        await this.handleHelpButton(chatId);
    }

    async handleUnknownCommand(ctx) {
        const chatId = ctx.chat.id;
        const keyboard = {
            inline_keyboard: [[
                { text: '📋 Главное меню', callback_data: 'main_menu' }
            ]]
        };

        await this.safeReply(ctx, '❓ Не понимаю эту команду. Воспользуйтесь меню:', {
            reply_markup: keyboard
        });
    }

    async showMainMenu(ctx, retryCount = 0) {
        const chatId = ctx.chat.id;

        try {
            const users = await this.db.getActiveUsers();
            const user = users.find(u => u.chat_id === chatId);

            if (!user) {
                await this.handleStart(ctx);
                return;
            }

            const menuMessage = `🏠 Главное меню

🏙️ Ваш город: ${user.city}
🔔 Уведомления: включены`;

            const keyboard = {
                inline_keyboard: [
                    [{ text: '🌤️ Текущая погода', callback_data: 'current_weather' }],
                    [{ text: '🏙️ Изменить город', callback_data: 'change_city' }],
                    [{ text: '🔕 Отключить уведомления', callback_data: 'disable_notifications' }],
                    [{ text: '❓ Справка', callback_data: 'help' }]
                ]
            };

            const success = await this.safeReply(ctx, menuMessage, {
                reply_markup: keyboard
            });

            if (!success && retryCount < 2) {
                console.log(`Автоматический повтор показа главного меню через 2 сек (попытка ${retryCount + 1}/2)...`);
                setTimeout(() => {
                    this.showMainMenu(ctx, retryCount + 1);
                }, 2000);
            }
        } catch (error) {
            console.error('Ошибка показа главного меню:', error);

            if (retryCount < 2) {
                console.log(`Автоматический повтор главного меню после ошибки через 3 сек...`);
                setTimeout(() => {
                    this.showMainMenu(ctx, retryCount + 1);
                }, 3000);
            }
        }
    }

    async handleCallbackQuery(ctx) {
        const callbackQuery = ctx.callbackQuery;
        let chatId;
        if (callbackQuery.message && callbackQuery.message.chat) {
            chatId = callbackQuery.message.chat.id;
        } else if (callbackQuery.from && callbackQuery.from.id) {
            chatId = callbackQuery.from.id;
        } else {
            console.error('Callback query without chat/from:', callbackQuery);
            return;
        }
        const data = callbackQuery.data;

        try {
            await ctx.answerCbQuery();
        } catch (e) {
            // ignore callback query errors
        }

        try {
            switch (data) {
                case 'set_city':
                case 'change_city':
                    await this.promptForCity(chatId);
                    break;
                case 'current_weather':
                    await this.handleWeatherButton(chatId);
                    break;
                case 'disable_notifications':
                    await this.handleStopButton(chatId);
                    break;
                case 'help':
                    await this.handleHelpButton(chatId);
                    break;
                case 'main_menu':
                    await this.showMainMenu(ctx);
                    break;
                case 'back_to_menu':
                    await this.showMainMenu(ctx);
                    break;
                case 'test_weather':
                    await this.handleTestWeather(chatId);
                    break;
                default:
                    if (data.startsWith('quick_city_')) {
                        const cityName = data.replace('quick_city_', '');
                        await this.handleQuickCitySelection(chatId, cityName);
                    }
                    break;
            }
        } catch (error) {
            console.error('Ошибка обработки callback query:', error);

            // Автоматически попробуем восстановить состояние
            if (data === 'main_menu') {
                console.log('Автоматическое восстановление главного меню...');
                setTimeout(() => {
                    this.showMainMenu(ctx);
                }, 1500);
            } else {
                // Для других ошибок показываем меню как fallback
                console.log('Автоматическое переключение на главное меню после ошибки...');
                setTimeout(() => {
                    this.showMainMenu(ctx);
                }, 2000);
            }
        }
    }

    async promptForCity(chatId) {
        this.userStates.set(chatId, 'waiting_for_city');

        const keyboard = {
            inline_keyboard: [
                [
                    { text: '🇹🇭 Хуа Хин', callback_data: 'quick_city_Hua Hin' },
                    { text: '🇷🇺 Москва', callback_data: 'quick_city_Москва' }
                ],
                [
                    { text: '🇷🇺 СПБ', callback_data: 'quick_city_Санкт-Петербург' },
                    { text: '🇷🇺 Екатеринбург', callback_data: 'quick_city_Екатеринбург' }
                ],
                [
                    { text: '❌ Отмена', callback_data: 'main_menu' }
                ]
            ]
        };

        await this.bot.telegram.sendMessage(chatId, '🏙️ Выберите город или напишите название:\n\n💡 Можно писать на русском или английском языке:\n• Хуа Хин / Hua Hin\n• Москва / Moscow', {
            reply_markup: keyboard
        });
    }

    async handleCityInput(ctx) {
        const chatId = ctx.chat.id;
        const city = ctx.message.text.trim();

        this.userStates.delete(chatId);

        if (!city) {
            await this.safeReply(ctx, '❌ Пожалуйста, укажите название города.');
            return;
        }

        try {
            const weatherData = await this.weatherService.getWeatherData(city);
            await this.db.addUser(chatId, weatherData.city);

            const keyboard = {
                inline_keyboard: [
                    [{ text: '🌤️ Показать погоду', callback_data: 'current_weather' }],
                    [{ text: '📋 Главное меню', callback_data: 'main_menu' }]
                ]
            };

            await this.safeReply(ctx, `✅ Город успешно установлен: ${weatherData.city}\n\nТеперь я буду отправлять вам уведомления о дожде с ${config.NOTIFICATION_START_HOUR}:00 до ${config.NOTIFICATION_END_HOUR}:00, если вероятность осадков превысит ${config.RAIN_THRESHOLD}%.`, {
                reply_markup: keyboard
            });

        } catch (error) {
            console.error('Ошибка установки города:', error);

            const keyboard = {
                inline_keyboard: [
                    [{ text: '🔄 Попробовать снова', callback_data: 'set_city' }],
                    [{ text: '📋 Главное меню', callback_data: 'main_menu' }]
                ]
            };

            await this.bot.telegram.sendMessage(chatId, `❌ Ошибка: ${error.message}\n\nПроверьте правильность написания названия города.`, {
                reply_markup: keyboard
            });
        }
    }

    async handleWeatherButton(chatId, retryCount = 0) {
        try {
            const users = await this.db.getActiveUsers();
            const user = users.find(u => u.chat_id === chatId);

            if (!user) {
                await this.promptForCity(chatId);
                return;
            }

            const weatherData = await this.weatherService.getWeatherData(user.city);
            const message = this.weatherService.formatWeatherMessage(weatherData);

            const keyboard = {
                inline_keyboard: [[
                    { text: '📋 Главное меню', callback_data: 'main_menu' }
                ]]
            };

            try {
                await this.bot.telegram.sendMessage(chatId, message, {
                    reply_markup: keyboard
                });
            } catch (sendError) {
                if (retryCount < 2) {
                    console.log(`Повторная отправка погоды через 2 сек...`);
                    setTimeout(() => {
                        this.handleWeatherButton(chatId, retryCount + 1);
                    }, 2000);
                    return;
                }
                throw sendError;
            }

            await this.db.logWeatherCheck(chatId, user.city, weatherData.temperature, weatherData.rainProbability, weatherData.description);

        } catch (error) {
            console.error('Ошибка получения погоды:', error);

            const keyboard = {
                inline_keyboard: [[
                    { text: '📋 Главное меню', callback_data: 'main_menu' }
                ]]
            };

            try {
                await this.bot.telegram.sendMessage(chatId, '❌ Не удалось получить данные о погоде. Попробуйте позже.', {
                    reply_markup: keyboard
                });
            } catch (sendError) {
                console.error('Не удалось отправить сообщение об ошибке погоды:', sendError);
            }
        }
    }

    async handleStopButton(chatId) {
        try {
            await this.db.deactivateUser(chatId);

            const keyboard = {
                inline_keyboard: [[
                    { text: '🔄 Включить снова', callback_data: 'set_city' }
                ]]
            };

            await this.bot.telegram.sendMessage(chatId, '✅ Уведомления отключены. Используйте кнопку ниже для возобновления.', {
                reply_markup: keyboard
            });
        } catch (error) {
            console.error('Ошибка отключения пользователя:', error);
            await this.bot.telegram.sendMessage(chatId, '❌ Произошла ошибка. Попробуйте позже.');
        }
    }

    async handleHelpButton(chatId) {
        const helpMessage = `📖 Справка по боту:\n\n🌧️ Бот автоматически отправляет уведомления с ${config.NOTIFICATION_START_HOUR}:00 до ${config.NOTIFICATION_END_HOUR}:00, если вероятность дождя превышает ${config.RAIN_THRESHOLD}%.\n\n☂️ Напоминание о зонте при вероятности ${config.UMBRELLA_THRESHOLD}% и выше\n🏙️ Вы можете изменить город в любое время\n🔔 Включать и отключать уведомления\n🌤️ Получать текущую погоду\n\n💡 Используйте кнопки меню для удобной навигации!`;

        const keyboard = {
            inline_keyboard: [[
                { text: '📋 Главное меню', callback_data: 'main_menu' }
            ]]
        };

        await this.bot.telegram.sendMessage(chatId, helpMessage, {
            reply_markup: keyboard
        });
    }

    async sendRainAlert(chatId, weatherData) {
        const alertMessage = `🌧️ Внимание! Высокая вероятность дождя в г. ${weatherData.city}

📊 Вероятность осадков: ${weatherData.rainProbability}%
🌡️ Температура: ${weatherData.temperature > 0 ? '+' : ''}${weatherData.temperature}°C
⏰ Время: ${new Date().toLocaleTimeString('ru-RU')}

Не забудьте зонт! ☂️`;

        try {
            await this.bot.telegram.sendMessage(chatId, alertMessage);
            return true;
        } catch (error) {
            console.error(`Ошибка отправки уведомления пользователю ${chatId}:`, error);
            return false;
        }
    }

    getBot() {
        // Return adapter for scheduler compatibility
        return {
            sendMessage: (chatId, text, opts) => this.bot.telegram.sendMessage(chatId, text, opts)
        };
    }

    getDatabase() {
        return this.db;
    }

    getWeatherService() {
        return this.weatherService;
    }

    async handleTestWeather(chatId) {
        const testCities = ['London', 'Paris', 'Tokyo', 'New York', 'Sydney', 'Berlin', 'Moscow', 'Bangkok'];
        const randomCity = testCities[Math.floor(Math.random() * testCities.length)];

        try {
            const weatherData = await this.weatherService.getWeatherData(randomCity);
            const message = `🧪 Тест API - случайная погода:\n\n${this.weatherService.formatWeatherMessage(weatherData)}\n\n✅ API работает! Теперь введите ваш город.`;

            const keyboard = {
                inline_keyboard: [[
                    { text: '🧪 Еще тест', callback_data: 'test_weather' }
                ]]
            };

            await this.bot.telegram.sendMessage(chatId, message, {
                reply_markup: keyboard
            });

        } catch (error) {
            console.error('Ошибка тестирования API:', error);

            const keyboard = {
                inline_keyboard: [[
                    { text: '🧪 Повторить тест', callback_data: 'test_weather' }
                ]]
            };

            await this.bot.telegram.sendMessage(chatId, `❌ Тест API не прошел:\n${error.message}\n\nВведите ваш город - он сохранится, и когда API заработает, уведомления начнут приходить.`, {
                reply_markup: keyboard
            });
        }
    }

    async handleQuickCitySelection(chatId, cityName) {
        this.userStates.delete(chatId);

        try {
            const weatherData = await this.weatherService.getWeatherData(cityName);
            await this.db.addUser(chatId, weatherData.city);

            const keyboard = {
                inline_keyboard: [
                    [{ text: '🌤️ Показать погоду', callback_data: 'current_weather' }],
                    [{ text: '📋 Главное меню', callback_data: 'main_menu' }]
                ]
            };

            await this.bot.telegram.sendMessage(chatId, `✅ Город успешно установлен: ${weatherData.city}\n\nТеперь я буду отправлять вам уведомления о дожде с ${config.NOTIFICATION_START_HOUR}:00 до ${config.NOTIFICATION_END_HOUR}:00, если вероятность осадков превысит ${config.RAIN_THRESHOLD}%.`, {
                reply_markup: keyboard
            });

        } catch (error) {
            console.error('Ошибка установки города:', error);

            const keyboard = {
                inline_keyboard: [
                    [{ text: '🔄 Попробовать снова', callback_data: 'set_city' }],
                    [{ text: '📋 Главное меню', callback_data: 'main_menu' }]
                ]
            };

            await this.bot.telegram.sendMessage(chatId, `❌ Ошибка: ${error.message}\n\nПроверьте правильность написания названия города.`, {
                reply_markup: keyboard
            });
        }
    }

    async setupBotCommands() {
        try {
            await this.bot.telegram.setMyCommands([
                { command: 'start', description: '🚀 Начать работу с ботом' },
                { command: 'menu', description: '📋 Главное меню' },
                { command: 'weather', description: '🌤️ Текущая погода' },
                { command: 'presentation', description: '🎯 Презентация бота' },
                { command: 'help', description: '❓ Справка' }
            ]);
            console.log('Команды бота установлены');
        } catch (error) {
            console.error('Ошибка установки команд бота:', error);
        }
    }

    async shutdown() {
        try {
            logger.info('Начинаем graceful shutdown бота...');

            // Останавливаем polling
            logger.info('Остановка polling...');
            await this.bot.stop();

            // Закрываем соединение с базой данных
            if (this.db) {
                logger.info('Закрытие соединения с базой данных...');
                this.db.close();
            }

            // Очищаем состояния пользователей
            this.userStates.clear();

            logger.botStopped();
            logger.info('Graceful shutdown завершен');
        } catch (error) {
            logger.error('Ошибка при graceful shutdown', { error: error.message });
            throw error;
        }
    }

    async showPresentation(ctx) {
        const presentationMessage = `🎯 Презентация Telegram бота

📱 Открыть интерактивную презентацию с анимациями и красивым дизайном!

✨ Содержание:
• 🏗️ Архитектура системы
• 🚀 Запуск в 3 шага
• 💡 Технологический стек
• ⚡ Автоматизация деплоя

👆 Нажмите кнопку ниже для запуска мини-приложения`;

        const keyboard = {
            inline_keyboard: [
                [{
                    text: '🚀 Открыть презентацию',
                    web_app: { url: 'https://cheery-cat-a98593.netlify.app' }
                }],
                [{
                    text: '📋 Главное меню',
                    callback_data: 'main_menu'
                }]
            ]
        };

        await this.safeReply(ctx, presentationMessage, {
            reply_markup: keyboard
        });
    }
}

module.exports = WeatherBot;