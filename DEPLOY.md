# Развёртывание на VPS

Схема:

```
браузер ──HTTPS──▶ nginx (:443) ──▶ Node/Express (127.0.0.1:3001) ──▶ SQLite (/var/lib/rating)
                   сертификат        API + собранный фронтенд
                   Let's Encrypt     запускает systemd
```

Express отдаёт и API, и сайт, поэтому всё работает с одного домена: CORS и
cookie настраивать не нужно. nginx отвечает за HTTPS, сжатие и ограничение
частоты голосов.

Во всех командах ниже замените:

- `rating.example.com` — на ваш домен;
- `SERVER_IP` — на IP-адрес сервера;
- `https://github.com/USER/REPO.git` — на адрес вашего репозитория.

Инструкция написана для Ubuntu 22.04/24.04. Хватит самого дешёвого VPS
(1 CPU, 1 ГБ RAM).

---

## 1. Домен

В панели регистратора домена создайте **A-запись**: `rating.example.com` →
`SERVER_IP` (и **AAAA**, если у сервера есть IPv6). Обновление DNS может
занять от нескольких минут до часа. Проверка с вашего компьютера:

```bash
dig +short rating.example.com   # должен вывести SERVER_IP
```

## 2. Подготовка сервера

```bash
ssh root@SERVER_IP

apt update && apt upgrade -y
apt install -y nginx git build-essential python3 ufw

# Файрвол: открыты только SSH, HTTP и HTTPS. Порт 3001 снаружи закрыт.
ufw allow OpenSSH
ufw allow "Nginx Full"
ufw enable
```

`build-essential` и `python3` нужны на случай, если для `better-sqlite3` не
найдётся готовой сборки и его придётся компилировать.

## 3. Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
npm install -g yarn
node -v   # v24.x
```

## 4. Пользователь и код

Сервер работает от отдельного пользователя без прав администратора.

```bash
useradd --system --create-home --home-dir /home/rating --shell /usr/sbin/nologin rating
install -d -o rating -g rating /opt/rating /var/lib/rating

sudo -u rating git clone https://github.com/USER/REPO.git /opt/rating
```

> Если репозиторий приватный, проще всего сделать его публичным на время
> или добавить на сервер deploy key (GitHub → Settings → Deploy keys).
> Без git можно скопировать проект с компьютера:
> `rsync -av --exclude node_modules --exclude dist --exclude '*.sqlite*' ./ root@SERVER_IP:/opt/rating/`
> и затем `chown -R rating:rating /opt/rating`.

## 5. Настройки

```bash
cp /opt/rating/deploy/env.production /opt/rating/backend/.env
nano /opt/rating/backend/.env          # впишите свой домен в FRONTEND_ORIGIN
chown rating:rating /opt/rating/backend/.env
chmod 600 /opt/rating/backend/.env
```

## 6. Зависимости и сборка

```bash
cd /opt/rating
sudo -u rating bash -c 'cd backend && npm ci --omit=dev'
sudo -u rating bash -c 'cd frontend && yarn install --frozen-lockfile && yarn build'
```

## 7. База данных

**Новая база** с предметами из `backend/data/subjects.json`:

```bash
sudo -u rating bash -c 'cd /opt/rating/backend && npm run seed'
```

**Или перенести базу с голосами с вашего компьютера.** Локально:

```bash
cd backend
npm run backup                                   # создаст backups/database-….sqlite
scp backups/database-*.sqlite root@SERVER_IP:/tmp/database.sqlite
```

На сервере (до запуска сервиса):

```bash
install -o rating -g rating -m 640 /tmp/database.sqlite /var/lib/rating/database.sqlite
rm /tmp/database.sqlite
```

## 8. Запуск через systemd

```bash
cp /opt/rating/deploy/rating.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now rating

systemctl status rating                  # active (running)
curl http://127.0.0.1:3001/api/health    # {"status":"ok"}
```

systemd сам запустит сервер после перезагрузки VPS и перезапустит его при
падении.

## 9. nginx

```bash
cp /opt/rating/deploy/nginx.conf /etc/nginx/sites-available/rating
sed -i 's/rating.example.com/ВАШ_ДОМЕН/' /etc/nginx/sites-available/rating
ln -s /etc/nginx/sites-available/rating /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

nginx -t && systemctl reload nginx
```

Сайт уже должен открываться по `http://rating.example.com`.

## 10. HTTPS

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d rating.example.com --redirect
```

Certbot получит сертификат, допишет HTTPS в конфиг nginx и включит
перенаправление с http на https. Продление сертификата настроится
автоматически, проверить можно так: `certbot renew --dry-run`.

## 11. Проверка

- `https://rating.example.com` — открывается голосование;
- проголосуйте и откройте `https://rating.example.com/elo` во второй
  вкладке: после следующего голоса таблица должна обновиться сама;
- адреса `/elo`, `/compare` открываются напрямую и после обновления страницы.

---

## Обновление

После `git push` с компьютера:

```bash
ssh root@SERVER_IP
sudo -u rating /opt/rating/deploy/update.sh
systemctl restart rating
```

`update.sh` забирает код, ставит зависимости и собирает фронтенд. База лежит
в `/var/lib/rating`, поэтому обновление её не трогает.

Если поменяли список предметов в `subjects.json`:

```bash
sudo -u rating bash -c 'cd /opt/rating/backend && npm run seed'
```

## Копия базы (по желанию)

Для учебного проекта регулярные бэкапы не обязательны. Но если на защите
нужен рейтинг с накопленными голосами, перед ней стоит сделать копию и
скачать её к себе:

```bash
sudo -u rating bash -c 'cd /opt/rating/backend && npm run backup'
scp "root@SERVER_IP:/var/lib/rating/backups/database-*.sqlite" ./
```

Восстановление из копии:

```bash
systemctl stop rating
install -o rating -g rating -m 640 /var/lib/rating/backups/database-ДАТА.sqlite /var/lib/rating/database.sqlite
rm -f /var/lib/rating/database.sqlite-wal /var/lib/rating/database.sqlite-shm
systemctl start rating
```

## Логи и неполадки

```bash
journalctl -u rating -f                  # логи сервера
tail -f /var/log/nginx/error.log         # ошибки nginx
```

| Симптом | Причина и решение |
| --- | --- |
| `502 Bad Gateway` | Сервер Node не запущен: `systemctl status rating`, затем `journalctl -u rating -n 50`. |
| Сайт открывается, но таблицы не обновляются сами | Не применился блок `location = /api/subjects/stream` в nginx: проверьте конфиг, `nginx -t`, `systemctl reload nginx`. |
| `Внимание: нет …/index.html` в логах | Не собран фронтенд: шаг 6. |
| `npm ci` падает на `better-sqlite3` | Не установлены `build-essential` и `python3` (шаг 2). |
| Голосование отвечает `429` | Слишком частые голоса: срабатывает пауза сервера или лимит nginx (`limit_req_zone` в `nginx.conf`). |
| `SQLITE_READONLY` или `unable to open database` | Неверный владелец базы: `chown -R rating:rating /var/lib/rating`. |
