#!/bin/bash

# Скрипт автозапуска Weather Bot
# Добавьте этот скрипт в автозагрузку системы

cd "/home/vito/Рабочий стол/Проекты/Weather-2bot"

# Ожидание запуска Docker
while ! sudo docker info >/dev/null 2>&1; do
    echo "Waiting for Docker to start..."
    sleep 5
done

# Запуск бота через docker-compose с sudo
sudo docker-compose up -d

echo "Weather bot started successfully"