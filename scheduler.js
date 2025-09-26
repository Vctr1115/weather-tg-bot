const cron = require('node-cron');
const config = require('./config');

class WeatherScheduler {
    constructor(bot, database, weatherService) {
        this.bot = bot;
        this.database = database;
        this.weatherService = weatherService;
        this.task = null;
    }

    start() {
        console.log('Запуск планировщика проверки погоды...');

        this.task = cron.schedule(config.CHECK_INTERVAL, async () => {
            await this.checkWeatherForAllUsers();
        }, {
            scheduled: true,
            timezone: "Asia/Bangkok"
        });

        console.log(`Планировщик запущен. Проверка погоды каждый час (${config.CHECK_INTERVAL})`);
    }

    stop() {
        if (this.task) {
            this.task.stop();
            console.log('Планировщик остановлен');
        }
    }

    async checkWeatherForAllUsers() {
        console.log('Начинаем проверку погоды для всех пользователей...');

    // compute current hour in Bangkok timezone to ensure notifications align with Bangkok time
    const currentHour = parseInt(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Bangkok' }).format(new Date()), 10);

        if (currentHour < config.NOTIFICATION_START_HOUR || currentHour >= config.NOTIFICATION_END_HOUR) {
            console.log(`Пропускаем отправку уведомлений в ночное время (${currentHour}:00). Разрешенное время: ${config.NOTIFICATION_START_HOUR}:00-${config.NOTIFICATION_END_HOUR}:00`);
            return;
        }

        try {
            const users = await this.database.getActiveUsers();
            console.log(`Найдено активных пользователей: ${users.length}`);

            for (const user of users) {
                await this.checkWeatherForUser(user);
            }

            console.log('Проверка погоды завершена');
        } catch (error) {
            console.error('Ошибка при проверке погоды для пользователей:', error);
        }
    }

    async checkWeatherForUser(user) {
        try {
            console.log(`Проверяем погоду для пользователя ${user.chat_id} в городе ${user.city}`);

            const weatherData = await this.weatherService.getWeatherData(user.city);

            await this.database.logWeatherCheck(
                user.chat_id,
                user.city,
                weatherData.temperature,
                weatherData.rainProbability,
                weatherData.description
            );

            if (weatherData.rainProbability >= config.UMBRELLA_THRESHOLD) {
                console.log(`Отправляем уведомление пользователю ${user.chat_id} - вероятность дождя: ${weatherData.rainProbability}%`);

                const success = await this.sendRainAlert(user.chat_id, weatherData);

                if (success) {
                    console.log(`Уведомление успешно отправлено пользователю ${user.chat_id}`);
                } else {
                    console.log(`Не удалось отправить уведомление пользователю ${user.chat_id}`);
                }
            } else {
                console.log(`Пользователю ${user.chat_id} уведомление не требуется - вероятность дождя: ${weatherData.rainProbability}%`);
            }

        } catch (error) {
            console.error(`Ошибка проверки погоды для пользователя ${user.chat_id}:`, error);
        }
    }

    async sendRainAlert(chatId, weatherData) {
    const alertMessage = `🌧️ Внимание! Высокая вероятность дождя в г. ${weatherData.city}

📊 Вероятность осадков: ${weatherData.rainProbability}%
🌡️ Температура: ${weatherData.temperature > 0 ? '+' : ''}${weatherData.temperature}°C
⏰ Время: ${new Date().toLocaleTimeString('ru-RU')}

Не забудьте зонт! ☂️`;

        try {
            await this.bot.sendMessage(chatId, alertMessage);
            return true;
        } catch (error) {
            console.error(`Ошибка отправки уведомления пользователю ${chatId}:`, error);

            if (error.response && error.response.statusCode === 403) {
                console.log(`Пользователь ${chatId} заблокировал бота, деактивируем его`);
                await this.database.deactivateUser(chatId);
            }

            return false;
        }
    }

    async runManualCheck() {
        console.log('Запуск ручной проверки погоды...');
        await this.checkWeatherForAllUsers();
    }
}

module.exports = WeatherScheduler;
