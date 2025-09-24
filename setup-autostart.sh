#!/bin/bash

echo "Настройка автозапуска Weather Bot..."

# Добавляем cron job для запуска при перезагрузке
(crontab -l 2>/dev/null; echo "@reboot sleep 30 && cd '/home/vito/Рабочий стол/Проекты/Weather-2bot' && sudo docker-compose up -d") | crontab -

echo "Автозапуск настроен через cron."
echo "Бот будет запускаться автоматически через 30 секунд после перезагрузки."
echo ""
echo "Для проверки cron jobs выполните: crontab -l"
echo "Для ручного запуска: cd '/home/vito/Рабочий стол/Проекты/Weather-2bot' && sudo docker-compose up -d"