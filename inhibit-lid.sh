#!/bin/bash

# Постоянная блокировка закрытия крышки для Weather Bot

echo "🔒 Создание постоянной блокировки закрытия крышки..."

# Убиваем предыдущие блокировки weather bot если есть
pkill -f "systemd-inhibit.*Weather Bot" 2>/dev/null || true

# Создаём новую блокировку в фоне
nohup systemd-inhibit --what=handle-lid-switch --who="Weather Bot" --why="Keep bot running with lid closed" sleep infinity > /dev/null 2>&1 &

echo "✅ Блокировка создана."
echo "📋 Проверить блокировки: systemd-inhibit --list | grep 'Weather Bot'"