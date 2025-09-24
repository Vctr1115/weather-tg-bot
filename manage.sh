#!/bin/bash

# Скрипт управления Weather Bot

# Функция для автоматического определения нужен ли sudo
docker_cmd() {
    if docker ps >/dev/null 2>&1; then
        docker "$@"
    else
        echo "🔐 Требуется пароль для Docker команд..."
        sudo docker "$@"
    fi
}

case "$1" in
    "dev")
        echo "🚀 Запуск в режиме разработки..."
        node index.js
        ;;
    "dev-hot")
        echo "🔥 Запуск с горячей заменой..."
        npm run dev
        ;;
    "restart-dev")
        echo "🔄 Быстрый перезапуск для разработки..."
        pkill -f "node index.js" 2>/dev/null || true
        sleep 1
        node index.js &
        echo "✅ Бот перезапущен"
        ;;
    "build")
        echo "🔨 Сборка Docker образа..."
        docker_cmd build -t weather-bot .
        ;;
    "start")
        echo "▶️  Запуск продакшн версии через Docker..."
        docker_cmd run -d \
            --name weather-bot-production \
            --restart unless-stopped \
            --env-file .env.production \
            -v "$(pwd)/logs:/app/logs" \
            -v "$(pwd)/data:/app/data" \
            -v "$(pwd)/config.js:/app/config.js:ro" \
            weather-bot
        echo "✅ Бот запущен в фоне"
        ;;
    "stop")
        echo "⏹️  Остановка продакшн версии..."
        docker_cmd stop weather-bot-production
        docker_cmd rm weather-bot-production
        echo "✅ Бот остановлен"
        ;;
    "logs")
        echo "📋 Логи продакшн версии:"
        docker_cmd logs weather-bot-production -f
        ;;
    "status")
        echo "📊 Статус контейнера:"
        docker_cmd ps -a | grep weather-bot
        ;;
    "restart")
        echo "🔄 Перезапуск продакшн версии..."
        $0 stop
        sleep 2
        $0 start
        ;;
    "no-sleep")
        echo "💤 Отключение спящего режима для непрерывной работы бота..."
        ./disable-sleep.sh
        ;;
    "restore-sleep")
        echo "🔄 Восстановление обычных настроек энергосбережения..."
        ./restore-sleep.sh
        ;;
    "lid-ignore")
        echo "💻 Настройка игнорирования закрытия крышки..."
        ./configure-lid.sh
        ;;
    "lid-check")
        echo "📋 Проверка настроек крышки:"
        echo ""
        echo "Текущие настройки:"
        grep -E "HandleLidSwitch" /etc/systemd/logind.conf
        echo ""
        echo "Активные inhibitor'ы:"
        systemd-inhibit --list | grep -E "(lid|sleep)" || echo "  Нет активных блокировок"
        ;;
    *)
        echo "🤖 Weather Bot Management"
        echo ""
        echo "Использование: $0 {command}"
        echo ""
        echo "Команды:"
        echo "  dev           - Запуск в режиме разработки"
        echo "  dev-hot       - Запуск с горячей заменой (nodemon)"
        echo "  restart-dev   - Быстрый перезапуск (для разработки)"
        echo "  build         - Сборка Docker образа"
        echo "  start         - Запуск продакшн версии"
        echo "  stop          - Остановка продакшн версии"
        echo "  restart       - Перезапуск продакшн версии"
        echo "  logs          - Просмотр логов"
        echo "  status        - Статус контейнера"
        echo "  no-sleep      - Отключить спящий режим ПК"
        echo "  restore-sleep - Восстановить обычные настройки сна"
        echo "  lid-ignore    - Игнорировать закрытие крышки (не засыпать)"
        echo "  lid-check     - Проверить настройки крышки"
        echo ""
        echo "Примеры:"
        echo "  $0 no-sleep   # Настроить ПК для 24/7 работы"
        echo "  $0 lid-ignore # Игнорировать закрытие крышки"
        echo "  $0 dev-hot    # Разработка с автоперезагрузкой"
        echo "  $0 dev        # Обычная разработка"
        echo "  $0 build      # Сборка образа"
        echo "  $0 start      # Запуск продакшн"
        echo "  $0 restore-sleep # Вернуть обычные настройки"
        echo ""
        echo "💡 Подсказка: если просит пароль, выполните в терминале:"
        echo "   sudo usermod -aG docker \$USER && newgrp docker"
        ;;
esac