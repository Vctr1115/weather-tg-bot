require('dotenv').config();

module.exports = {
    BOT_TOKEN: process.env.BOT_TOKEN || '7974541940:AAF3YKmYPCWNbjx1YL_Gn9BYw3gnklQN_8c',
    WEATHER_API_KEY: process.env.WEATHER_API_KEY || '7e313bd5627a095fabbada2981ab0ea0',
    WEATHER_API_URL: 'https://api.openweathermap.org/data/2.5/weather',
    DB_PATH: './weather_bot.db',
    RAIN_THRESHOLD: 60,
    UMBRELLA_THRESHOLD: 80,
    CHECK_INTERVAL: '0 * * * *',
    NOTIFICATION_START_HOUR: 10,
    NOTIFICATION_END_HOUR: 22
};