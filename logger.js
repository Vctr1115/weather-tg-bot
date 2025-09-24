const fs = require('fs');
const path = require('path');

class Logger {
    constructor(options = {}) {
        this.logLevel = options.logLevel || 'info';
        this.logToFile = options.logToFile !== false;
        this.logToConsole = options.logToConsole !== false;
        this.logDir = options.logDir || './logs';
        this.maxFileSize = options.maxFileSize || 10 * 1024 * 1024; // 10MB
        this.maxFiles = options.maxFiles || 5;

        if (this.logToFile) {
            this.ensureLogDir();
        }

        this.levels = {
            error: 0,
            warn: 1,
            info: 2,
            debug: 3
        };

        this.colors = {
            error: '\x1b[31m',
            warn: '\x1b[33m',
            info: '\x1b[36m',
            debug: '\x1b[35m',
            reset: '\x1b[0m'
        };
    }

    ensureLogDir() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    shouldLog(level) {
        return this.levels[level] <= this.levels[this.logLevel];
    }

    formatMessage(level, message, meta = {}) {
        const timestamp = new Date().toISOString();
        const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
        return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
    }

    writeToFile(level, formattedMessage) {
        if (!this.logToFile) return;

        const logFile = path.join(this.logDir, `${level}.log`);
        const mainLogFile = path.join(this.logDir, 'bot.log');

        try {
            // Проверяем размер файла перед записью
            if (fs.existsSync(mainLogFile)) {
                const stats = fs.statSync(mainLogFile);
                if (stats.size > this.maxFileSize) {
                    this.rotateLogFile(mainLogFile);
                }
            }

            // Записываем в основной лог
            fs.appendFileSync(mainLogFile, formattedMessage + '\n');

            // Записываем в лог уровня (только для error и warn)
            if (level === 'error' || level === 'warn') {
                fs.appendFileSync(logFile, formattedMessage + '\n');
            }
        } catch (error) {
            console.error('Ошибка записи в лог файл:', error.message);
        }
    }

    rotateLogFile(logFile) {
        const dir = path.dirname(logFile);
        const baseName = path.basename(logFile, '.log');

        // Сдвигаем существующие файлы
        for (let i = this.maxFiles - 1; i > 0; i--) {
            const oldFile = path.join(dir, `${baseName}.${i}.log`);
            const newFile = path.join(dir, `${baseName}.${i + 1}.log`);

            if (fs.existsSync(oldFile)) {
                if (i === this.maxFiles - 1) {
                    fs.unlinkSync(oldFile); // Удаляем самый старый файл
                } else {
                    fs.renameSync(oldFile, newFile);
                }
            }
        }

        // Переименовываем текущий файл
        const firstRotatedFile = path.join(dir, `${baseName}.1.log`);
        fs.renameSync(logFile, firstRotatedFile);
    }

    log(level, message, meta = {}) {
        if (!this.shouldLog(level)) return;

        const formattedMessage = this.formatMessage(level, message, meta);

        if (this.logToConsole) {
            const coloredMessage = `${this.colors[level]}${formattedMessage}${this.colors.reset}`;
            console.log(coloredMessage);
        }

        this.writeToFile(level, formattedMessage);
    }

    error(message, meta = {}) {
        this.log('error', message, meta);
    }

    warn(message, meta = {}) {
        this.log('warn', message, meta);
    }

    info(message, meta = {}) {
        this.log('info', message, meta);
    }

    debug(message, meta = {}) {
        this.log('debug', message, meta);
    }

    // Специальные методы для бота
    botStarted(botInfo) {
        this.info('Бот запущен', {
            username: botInfo.username,
            name: botInfo.first_name,
            id: botInfo.id
        });
    }

    botStopped() {
        this.info('Бот остановлен');
    }

    pollingError(error) {
        this.error('Ошибка polling', {
            message: error.message,
            code: error.code,
            statusCode: error.response?.statusCode
        });
    }

    pollingRestarted() {
        this.warn('Polling перезапущен');
    }

    updatesCleared(count) {
        this.info('Обновления очищены', { count });
    }

    userCommand(userId, username, command, chatType = 'private') {
        this.info('Команда пользователя', {
            userId,
            username,
            command,
            chatType
        });
    }

    weatherRequest(userId, city, success = true) {
        const level = success ? 'info' : 'warn';
        this.log(level, 'Запрос погоды', {
            userId,
            city,
            success
        });
    }

    scheduledCheck(usersCount, notificationsSent) {
        this.info('Плановая проверка погоды', {
            usersCount,
            notificationsSent
        });
    }

    databaseError(operation, error) {
        this.error('Ошибка базы данных', {
            operation,
            error: error.message
        });
    }

    apiError(service, error) {
        this.error(`Ошибка API ${service}`, {
            service,
            error: error.message,
            statusCode: error.response?.status
        });
    }
}

// Создаем глобальный экземпляр логгера
const logger = new Logger({
    logLevel: process.env.LOG_LEVEL || 'info',
    logToFile: process.env.LOG_TO_FILE !== 'false',
    logToConsole: process.env.LOG_TO_CONSOLE !== 'false'
});

module.exports = logger;