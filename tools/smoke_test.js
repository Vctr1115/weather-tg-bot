const WeatherService = require('../weather');
const Database = require('../database');
const WeatherScheduler = require('../scheduler');

(async () => {
    try {
        console.log('Starting smoke tests...');

        const weatherService = new WeatherService();
        const db = new Database();

        console.log('\n1) Fetch weather for Moscow');
        const weather = await weatherService.getWeatherData('Moscow');
        console.log('Weather fetched:', weather);

        console.log('\n2) Add test user and read active users');
        await db.addUser(12345678, weather.city);
        const users = await db.getActiveUsers();
        console.log('Active users:', users);

        console.log('\n3) Run scheduler check for test user (mock bot)');
        const mockBot = { sendMessage: async (chatId, text) => { console.log(`[mockBot] sendMessage to ${chatId}: ${text.slice(0,60)}...`); return true; } };
        const scheduler = new WeatherScheduler(mockBot, db, weatherService);
        await scheduler.checkWeatherForUser(users[0]);

        console.log('\nSmoke tests completed successfully');
        db.close();
    } catch (err) {
        console.error('Smoke test failed:', err);
    }
})();