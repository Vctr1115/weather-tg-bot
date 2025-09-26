const axios = require('axios');
const config = require('./config');
const { normalizeCityName } = require('./city-aliases');

class WeatherService {
    constructor() {
        this.apiKey = config.WEATHER_API_KEY;
        this.apiUrl = config.WEATHER_API_URL;
    }

    async getWeatherData(city) {
        const normalizedCity = normalizeCityName(city);

        try {
            const response = await axios.get(this.apiUrl, {
                params: {
                    q: normalizedCity,
                    appid: this.apiKey,
                    units: 'metric',
                    lang: 'ru'
                },
                timeout: 10000,
                headers: {
                    'User-Agent': 'WeatherBot/1.0'
                }
            });

            const data = response.data;
            const rainProbability = this.calculateRainProbability(data);

            return {
                temperature: Math.round(data.main.temp),
                rainProbability,
                description: data.weather[0].description,
                city: data.name,
                humidity: data.main.humidity,
                clouds: data.clouds.all
            };
        } catch (error) {
            console.error('Ошибка получения данных о погоде:', error.message);

            if (error.response && error.response.status === 401) {
                throw new Error('Неверный API ключ погодного сервиса. Обратитесь к администратору.');
            }

            if (error.response && error.response.status === 404) {
                throw new Error(`Город "${city}" не найден. Попробуйте другое написание или проверьте название.`);
            }

            throw new Error(`Не удалось получить данные о погоде для города ${city}${normalizedCity !== city ? ` (попробовали: ${normalizedCity})` : ''}. Попробуйте позже.`);
        }
    }

    calculateRainProbability(weatherData) {
        const clouds = weatherData.clouds.all;
        const humidity = weatherData.main.humidity;
        const weatherId = weatherData.weather[0].id;

        if (weatherId >= 200 && weatherId < 600) {
            return 90;
        }

        if (weatherId >= 600 && weatherId < 700) {
            return 85;
        }

        if (weatherId >= 700 && weatherId < 800) {
            return 30;
        }

        let probability = 0;
        probability += clouds * 0.4;
        probability += (humidity - 50) * 0.8;

        if (humidity > 80 && clouds > 70) {
            probability += 20;
        }

        return Math.max(0, Math.min(100, Math.round(probability)));
    }

    formatWeatherMessage(weatherData) {
        const rainEmoji = weatherData.rainProbability > config.RAIN_THRESHOLD ? '🌧️' : '☀️';
        let endMessage = 'Хорошая погода! 😊';

        if (weatherData.rainProbability >= config.UMBRELLA_THRESHOLD) {
            endMessage = weatherData.rainProbability >= config.UMBRELLA_THRESHOLD ?
                'Не забудьте зонт! ☂️' :
                'Возможен дождь 🌦️';
        }

        return `${rainEmoji} Прогноз погоды для г. ${weatherData.city}

📊 Вероятность осадков: ${weatherData.rainProbability}%
🌡️ Температура: ${weatherData.temperature > 0 ? '+' : ''}${weatherData.temperature}°C
🌤️ Описание: ${weatherData.description}
💧 Влажность: ${weatherData.humidity}%
☁️ Облачность: ${weatherData.clouds}%
⏰ Время: ${new Date().toLocaleTimeString('ru-RU')}

${endMessage}`;
    }
}

module.exports = WeatherService;
