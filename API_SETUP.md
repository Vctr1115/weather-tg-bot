# Настройка API ключей

## OpenWeatherMap API

Текущий API ключ не работает. Нужно получить новый:

### 1. Регистрация на OpenWeatherMap

1. Перейдите на https://openweathermap.org/api
2. Нажмите "Sign Up" для регистрации
3. Заполните форму регистрации
4. Подтвердите email

### 2. Получение API ключа

1. Войдите в аккаунт
2. Перейдите в раздел "API keys"
3. Скопируйте ваш API ключ
4. **Важно:** Новые ключи активируются в течение 2 часов!

### 3. Добавление ключа в бота

Замените в файле `config.js`:
```javascript
WEATHER_API_KEY: process.env.WEATHER_API_KEY || 'ВАШ_НОВЫЙ_API_КЛЮЧ',
```

Или создайте файл `.env`:
```
BOT_TOKEN=7974541940:AAF3YKmYPCWNbjx1YL_Gn9BYw3gnklQN_8c
WEATHER_API_KEY=ВАШ_НОВЫЙ_API_КЛЮЧ
```

### 4. Тестирование

После активации ключа (через 2 часа) протестируйте:
```bash
curl "https://api.openweathermap.org/data/2.5/weather?q=Moscow&appid=ВАШ_КЛЮЧ&units=metric&lang=ru"
```

## Альтернативные API

Если OpenWeatherMap не подходит, можно использовать:

1. **AccuWeather API** - https://developer.accuweather.com/
2. **WeatherAPI** - https://www.weatherapi.com/
3. **OpenMeteo** - https://open-meteo.com/ (бесплатный, без ключа)

## Временное решение

Пока ключ не активирован, бот будет показывать сообщения об ошибке API.