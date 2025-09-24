const WeatherBot = require('./bot');
const WeatherScheduler = require('./scheduler');
const logger = require('./logger');

async function main() {
    console.log('Запуск Weather Bot...');

    try {
        const weatherBot = new WeatherBot();

        // Инициализируем бота с проверками
        await weatherBot.initialize();

        const bot = weatherBot.getBot();
        const database = weatherBot.getDatabase();
        const weatherService = weatherBot.getWeatherService();

        const scheduler = new WeatherScheduler(bot, database, weatherService);
        scheduler.start();

        console.log('Weather Bot успешно запущен!');
        console.log('Нажмите Ctrl+C для остановки бота');

        // Graceful shutdown обработчики
        const gracefulShutdown = async (signal) => {
            logger.warn(`Получен сигнал ${signal}, начинаем graceful shutdown...`);

            try {
                // Останавливаем планировщик
                if (scheduler) {
                    logger.info('Остановка планировщика...');
                    scheduler.stop();
                }

                // Останавливаем бота
                if (weatherBot) {
                    await weatherBot.shutdown();
                }

                logger.info('Graceful shutdown завершен успешно');
                process.exit(0);
            } catch (error) {
                logger.error('Ошибка при graceful shutdown', { error: error.message });
                process.exit(1);
            }
        };

        // Обработчики сигналов
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

        // Обработчик необработанных исключений
        process.on('uncaughtException', (error) => {
            logger.error('Необработанное исключение', {
                error: error.message,
                stack: error.stack
            });
            gracefulShutdown('uncaughtException');
        });

        // Обработчик необработанных Promise rejections
        process.on('unhandledRejection', (reason, promise) => {
            logger.error('Необработанное отклонение Promise', {
                reason: reason?.message || reason,
                promise: promise.toString()
            });
            gracefulShutdown('unhandledRejection');
        });

    } catch (error) {
        console.error('Ошибка запуска бота:', error);
        process.exit(1);
    }
}

main();