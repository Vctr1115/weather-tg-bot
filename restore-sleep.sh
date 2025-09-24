#!/bin/bash

# Скрипт для восстановления обычных настроек сна и экрана

echo "🔄 Восстановление обычных настроек энергосбережения..."

# Восстановление автоматического спящего режима при подключенном питании (20 минут)
echo "💤 Включение автоматического сна при питании от сети (20 мин)..."
gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-timeout 1200

# Восстановление автоматического спящего режима при работе от батареи (15 минут)
echo "🔋 Восстановление сна на батарее (15 мин)..."
gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-battery-timeout 900

# Включение блокировки экрана
echo "🔒 Включение автоблокировки экрана..."
gsettings set org.gnome.desktop.screensaver lock-enabled true

# Восстановление автоматического выключения экрана при питании от сети
echo "💻 Восстановление настроек экрана..."
gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type 'suspend'

# Показать восстановленные настройки
echo ""
echo "✅ Обычные настройки восстановлены!"
echo ""
echo "📋 Текущие настройки:"
echo "• Сон при питании от сети: $(gsettings get org.gnome.settings-daemon.plugins.power sleep-inactive-ac-timeout) сек (20 мин)"
echo "• Сон на батарее: $(gsettings get org.gnome.settings-daemon.plugins.power sleep-inactive-battery-timeout) сек (15 мин)"
echo "• Блокировка экрана: $(gsettings get org.gnome.desktop.screensaver lock-enabled)"
echo ""
echo "✨ ПК вернулся к обычному режиму энергосбережения"