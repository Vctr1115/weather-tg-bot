# Используем официальный Node.js образ
FROM node:18-alpine

# Создаем рабочую директорию
WORKDIR /app

# Копируем package.json и package-lock.json для установки зависимостей
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci --only=production

# Копируем исходный код приложения
COPY . .

# Создаем директории для логов и базы данных
RUN mkdir -p logs data

# Устанавливаем права доступа
RUN chown -R node:node /app

# Переключаемся на пользователя node для безопасности
USER node

# Открываем порт (если нужен для webhook)
EXPOSE 3000

# Команда запуска
CMD ["node", "index.js"]