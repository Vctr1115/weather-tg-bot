# Настройка Docker для Weather Bot

## Первоначальная настройка Docker

1. **Добавление пользователя в группу docker:**
```bash
sudo usermod -aG docker $USER
```

2. **Перезагрузка сессии (или перезапуск ПК):**
```bash
newgrp docker
# или
sudo reboot
```

3. **Проверка работы без sudo:**
```bash
docker --version
docker ps
```

## Использование бота

### Разработка
```bash
./manage.sh dev
```

### Продакшн (Docker)
```bash
# Сборка образа
./manage.sh build

# Запуск
./manage.sh start

# Просмотр логов
./manage.sh logs

# Остановка
./manage.sh stop

# Перезапуск
./manage.sh restart

# Статус
./manage.sh status
```

## Автозапуск при загрузке системы

### Вариант 1: Systemd сервис
Создать файл `/etc/systemd/system/weather-bot.service`:
```ini
[Unit]
Description=Weather Bot
Wants=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/home/vito/Рабочий стол/Проекты/Weather-2bot/manage.sh start
ExecStop=/home/vito/Рабочий стол/Проекты/Weather-2bot/manage.sh stop
User=vito

[Install]
WantedBy=multi-user.target
```

Затем:
```bash
sudo systemctl enable weather-bot.service
sudo systemctl start weather-bot.service
```

### Вариант 2: Автозапуск в .bashrc
Добавить в `~/.bashrc`:
```bash
# Автозапуск Weather Bot
if [ -f "/home/vito/Рабочий стол/Проекты/Weather-2bot/manage.sh" ]; then
    /home/vito/Рабочий стол/Проекты/Weather-2bot/manage.sh status > /dev/null 2>&1
    if [ $? -ne 0 ]; then
        echo "Запуск Weather Bot..."
        /home/vito/Рабочий стол/Проекты/Weather-2bot/manage.sh start
    fi
fi
```

## Мониторинг и обслуживание

- **Логи:** `./manage.sh logs`
- **Статус:** `./manage.sh status`
- **Обновление:** пересобрать образ с `./manage.sh build`
- **Бэкап данных:** папки `logs/` и `data/` сохраняются вне контейнера