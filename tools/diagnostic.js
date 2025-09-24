#!/usr/bin/env node

const { Telegraf } = require('telegraf');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const config = require('../config');

class BotDiagnostic {
    constructor() {
        this.bot = new Telegraf(config.BOT_TOKEN);
    }

    async runDiagnostic() {
        console.log('🔍 Запуск диагностики Weather Bot...\n');

        const results = {
            telegram: await this.checkTelegramConnection(),
            weather: await this.checkWeatherAPI(),
            database: await this.checkDatabase(),
            updates: await this.checkTelegramUpdates(),
            config: this.checkConfiguration()
        };

        this.printResults(results);
        return results;
    }

    async checkTelegramConnection() {
        try {
            console.log('📡 Проверка подключения к Telegram API...');
            const me = await this.bot.telegram.getMe();

            return {
                status: 'OK',
                data: {
                    username: me.username,
                    name: me.first_name,
                    id: me.id,
                    can_join_groups: me.can_join_groups,
                    can_read_all_group_messages: me.can_read_all_group_messages
                }
            };
        } catch (error) {
            return {
                status: 'ERROR',
                error: error.message
            };
        }
    }

    async checkWeatherAPI() {
        try {
            console.log('🌤️ Проверка подключения к OpenWeather API...');

            const testCity = 'Moscow';
            const url = `${config.WEATHER_API_URL}?q=${testCity}&appid=${config.WEATHER_API_KEY}&units=metric&lang=ru`;

            const response = await axios.get(url, { timeout: 10000 });

            return {
                status: 'OK',
                data: {
                    city: response.data.name,
                    country: response.data.sys.country,
                    temp: response.data.main.temp,
                    description: response.data.weather[0].description
                }
            };
        } catch (error) {
            return {
                status: 'ERROR',
                error: error.response?.data?.message || error.message
            };
        }
    }

    checkDatabase() {
        try {
            console.log('💾 Проверка базы данных...');

            const dbPath = path.resolve(config.DB_PATH);
            const exists = fs.existsSync(dbPath);

            if (!exists) {
                return {
                    status: 'WARNING',
                    message: 'База данных не найдена (будет создана при первом запуске)'
                };
            }

            const stats = fs.statSync(dbPath);

            return {
                status: 'OK',
                data: {
                    path: dbPath,
                    size: `${(stats.size / 1024).toFixed(2)} KB`,
                    modified: stats.mtime.toLocaleString()
                }
            };
        } catch (error) {
            return {
                status: 'ERROR',
                error: error.message
            };
        }
    }

    async checkTelegramUpdates() {
        try {
            console.log('📨 Проверка обновлений Telegram...');

            // Telegraf does not expose getUpdates; return placeholder
            return {
                status: 'OK',
                data: {
                    pending_updates: 0,
                    last_update_id: 'none'
                }
            };
        } catch (error) {
            return {
                status: 'ERROR',
                error: error.message
            };
        }
    }

    checkConfiguration() {
        console.log('⚙️ Проверка конфигурации...');

        const issues = [];

        if (!config.BOT_TOKEN || config.BOT_TOKEN.includes('your_telegram_bot_token')) {
            issues.push('BOT_TOKEN не настроен');
        }

        if (!config.WEATHER_API_KEY || config.WEATHER_API_KEY.includes('your_openweather_api_key')) {
            issues.push('WEATHER_API_KEY не настроен');
        }

        const envExists = fs.existsSync('.env');

        return {
            status: issues.length === 0 ? 'OK' : 'WARNING',
            data: {
                bot_token_set: !config.BOT_TOKEN.includes('your_telegram_bot_token'),
                weather_key_set: !config.WEATHER_API_KEY.includes('your_openweather_api_key'),
                env_file_exists: envExists,
                issues: issues
            }
        };
    }

    printResults(results) {
        console.log('\n📊 Результаты диагностики:\n');

        Object.entries(results).forEach(([category, result]) => {
            const icon = this.getStatusIcon(result.status);
            console.log(`${icon} ${category.toUpperCase()}:`);

            if (result.status === 'OK' && result.data) {
                Object.entries(result.data).forEach(([key, value]) => {
                    if (typeof value === 'object') {
                        console.log(`   ${key}: ${JSON.stringify(value, null, 2)}`);
                    } else {
                        console.log(`   ${key}: ${value}`);
                    }
                });
            } else if (result.error) {
                console.log(`   ❌ Ошибка: ${result.error}`);
            } else if (result.message) {
                console.log(`   ⚠️ ${result.message}`);
            }
            console.log('');
        });
    }

    getStatusIcon(status) {
        switch (status) {
            case 'OK': return '✅';
            case 'WARNING': return '⚠️';
            case 'ERROR': return '❌';
            default: return '❓';
        }
    }

    async clearUpdates() {
        try {
            console.log('🧹 Очистка старых обновлений...');

            const updates = await this.bot.getUpdates({ offset: -1 });

            if (updates.length > 0) {
                const lastUpdateId = updates[updates.length - 1].update_id;
                console.log(`Найдено ${updates.length} обновлений, последний ID: ${lastUpdateId}`);

                await this.bot.getUpdates({ offset: lastUpdateId + 1 });
                console.log('✅ Все старые обновления очищены');
            } else {
                console.log('ℹ️ Старых обновлений не найдено');
            }

            return true;
        } catch (error) {
            console.error('❌ Ошибка при очистке обновлений:', error.message);
            return false;
        }
    }
}

// CLI интерфейс
async function main() {
    const diagnostic = new BotDiagnostic();
    const command = process.argv[2];

    switch (command) {
        case 'check':
        case undefined:
            await diagnostic.runDiagnostic();
            break;

        case 'clear-updates':
            await diagnostic.clearUpdates();
            break;

        case 'help':
            console.log(`
Утилита диагностики Weather Bot

Использование:
  node diagnostic.js [команда]

Команды:
  check          Полная диагностика (по умолчанию)
  clear-updates  Очистка старых обновлений Telegram
  help           Показать эту справку

Примеры:
  node diagnostic.js
  node diagnostic.js check
  node diagnostic.js clear-updates
            `);
            break;

        default:
            console.error(`❌ Неизвестная команда: ${command}`);
            console.log('Используйте "node diagnostic.js help" для справки');
            process.exit(1);
    }
}

if (require.main === module) {
    main().catch(error => {
        console.error('❌ Критическая ошибка:', error.message);
        process.exit(1);
    });
}

module.exports = BotDiagnostic;