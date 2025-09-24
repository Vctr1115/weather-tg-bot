const WeatherBotClass = require('../bot');
const Database = require('../database');

async function run() {
    console.log('Starting full integration test (mocked bot)...');

    const wb = new WeatherBotClass();

    // Заменим реальные методы бота на mock-методы
    const messages = [];
    const mockBot = {
        sendMessage: async (chatId, text, opts) => {
            messages.push({ chatId, text, opts });
            return { message_id: Math.floor(Math.random()*100000) };
        },
        onText: () => {},
        on: () => {},
        answerCallbackQuery: async () => {},
        getMe: async () => ({ username: 'mock', first_name: 'mock', id: 1 }),
        setMyCommands: async () => {}
    };

    // Подменяем внутриигровой бот
    wb.bot = mockBot;

    // Инициализация (проверка конфигов и очистка обновлений пропустим)
    try {
        await wb.validateBotConfiguration();
    } catch (e) {
        console.warn('validateBotConfiguration warning (expected if tokens mocked):', e.message);
    }

    // Симулируем /start
    console.log('\nSimulate /start');
    await wb.handleStart({ chat: { id: 999999 } });

    // Симулируем ввод города (как текстовое сообщение)
    console.log('\nSimulate entering city: Moscow');
    await wb.handleCityInput({ chat: { id: 999999 }, text: 'Moscow' });

    // Симулируем кнопку показать погоду
    console.log('\nSimulate /weather');
    await wb.handleWeatherButton({ chat: { id: 999999 } });

    // Проверка БД
    const db = new Database();
    const users = await db.getActiveUsers();
    console.log('\nActive users in DB:', users);

    console.log('\nMessages collected from mock bot:');
    console.log(messages.map(m => ({ chatId: m.chatId, textStart: m.text.slice(0,60) })));

    db.close();
    console.log('\nFull integration test finished');
}

run().catch(err => {
    console.error('Full test error:', err);
});