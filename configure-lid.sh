#!/bin/bash

# Скрипт для настройки поведения при закрытии крышки ноутбука

echo "🔧 Настройка поведения при закрытии крышки..."

# Создание резервной копии конфигурации
echo "💾 Создание резервной копии /etc/systemd/logind.conf..."
sudo cp /etc/systemd/logind.conf /etc/systemd/logind.conf.backup

# Изменение настроек крышки
echo "⚙️  Настройка игнорирования закрытия крышки..."

# Создаем временный файл с новыми настройками
sudo sed -E 's/^#?HandleLidSwitch=.*/HandleLidSwitch=ignore/' /etc/systemd/logind.conf > /tmp/logind.conf.new
sudo sed -E -i 's/^#?HandleLidSwitchExternalPower=.*/HandleLidSwitchExternalPower=ignore/' /tmp/logind.conf.new

# Применяем изменения
sudo cp /tmp/logind.conf.new /etc/systemd/logind.conf
sudo rm /tmp/logind.conf.new

# Проверяем изменения
echo "📋 Текущие настройки крышки:"
grep -E "HandleLidSwitch" /etc/systemd/logind.conf

# Перезапускаем сервис
echo "🔄 Перезапуск systemd-logind..."
sudo systemctl restart systemd-logind

# Проверяем XFCE power manager
if pgrep -f "xfce4-power-manager" > /dev/null; then
    echo "⚠️  Обнаружен XFCE Power Manager, который может переопределять настройки."
    echo "💡 Рекомендация: отключите управление крышкой в XFCE настройках энергосбережения."
fi

echo ""
echo "✅ Готово! Теперь система не будет засыпать при закрытии крышки."
echo ""
echo "📝 Для возврата настроек: sudo cp /etc/systemd/logind.conf.backup /etc/systemd/logind.conf && sudo systemctl restart systemd-logind"