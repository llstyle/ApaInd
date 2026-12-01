#!/usr/bin/env bash
# Обновление на сервере: забрать код, поставить зависимости, собрать фронтенд, перезапустить.
# Запуск: sudo -u rating /opt/rating/deploy/update.sh && sudo systemctl restart rating
set -euo pipefail

cd /opt/rating
git pull --ff-only

echo "→ Бэкенд: зависимости"
(cd backend && npm ci --omit=dev)

echo "→ Фронтенд: сборка"
(cd frontend && yarn install --frozen-lockfile && yarn build)

echo "Готово. Перезапустите сервис: sudo systemctl restart rating"
