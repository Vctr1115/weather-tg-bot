#!/bin/bash

# Скрипт для отключения спящего режима ПК и экрана

echo "🚀 Настройка ПК для непрерывной работы бота..."

# Отключение автоматического спящего режима при подключенном питании
echo "⚙️  Отключение автоматического сна при питании от сети..."
gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-timeout 0

# Отключение автоматического спящего режима при работе от батареи (увеличиваем до 4 часов)
echo "🔋 Увеличение времени до сна на батарее до 4 часов..."
gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-battery-timeout 14400

# Отключение блокировки экрана
echo "🔓 Отключение автоблокировки экрана..."
gsettings set org.gnome.desktop.screensaver lock-enabled false

# Отключение автоматического выключения экрана при питании от сети
echo "💻 Отключение автовыключения экрана при питании от сети..."
gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type 'nothing'

# Показать текущие настройки
echo ""
echo "✅ Настройки применены!"
echo ""
echo "📋 Текущие настройки:"
echo "• Сон при питании от сети: $(gsettings get org.gnome.settings-daemon.plugins.power sleep-inactive-ac-timeout) сек (0 = отключен)"
echo "• Сон на батарее: $(gsettings get org.gnome.settings-daemon.plugins.power sleep-inactive-battery-timeout) сек"
echo "• Блокировка экрана: $(gsettings get org.gnome.desktop.screensaver lock-enabled)"
echo ""

# Countdown для выключения экрана
echo "⏱️  Экран выключится через 3 секунды..."
echo "💡 Нажмите Ctrl+C для отмены"

for i in 3 2 1; do
    echo "   $i..."
    sleep 1
done

echo ""
echo "🖥️  Выключение экрана..."

# Выключение экрана
xset dpms force off

echo "✅ Готово! ПК настроен для непрерывной работы бота."
echo ""
echo "🔄 Для возврата настроек запустите: ./restore-sleep.sh"