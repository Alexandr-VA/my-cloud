# My Cloud — облачное хранилище

Дипломный проект по профессии «Fullstack-разработчик на Python».

Веб-приложение для хранения файлов: регистрация и аутентификация пользователей, загрузка, скачивание, переименование, удаление файлов, публичные ссылки, административная панель.

**Стек:** Python 3.10+, Django 4.2, Django REST Framework, PostgreSQL, React 18, Redux Toolkit, React Router, Webpack 5, WhiteNoise, Gunicorn, Nginx.

---

## 1. Структура проекта

```text
my-cloud/
├── backend/                     # Бэкенд (Django + DRF)
│   ├── config/
│   │   ├── settings/
│   │   │   ├── base.py          # Общие настройки
│   │   │   ├── dev.py           # Настройки разработки
│   │   │   └── prod.py          # Настройки production
│   │   ├── urls.py              # Маршруты (API + React)
│   │   └── wsgi.py              # Точка входа WSGI
│   ├── users/                   # Приложение пользователей
│   │   ├── models.py            # User (AbstractUser + is_admin, storage_path)
│   │   ├── serializers.py       # Валидация регистрации/логина
│   │   ├── views.py             # API: регистрация, вход, выход, список/удаление
│   │   └── urls.py
│   ├── storage/                 # Приложение файлового хранилища
│   │   ├── models.py            # File
│   │   ├── serializers.py
│   │   ├── views.py             # API: загрузка, скачивание, спец-ссылки
│   │   ├── utils.py             # Генерация уникальных имён, пути
│   │   └── urls.py
│   ├── tests/                   # Автотесты (pytest)
│   ├── manage.py
│   ├── requirements.txt         # Production-зависимости
│   ├── requirements-dev.txt     # Dev-зависимости (pytest)
│   ├── pytest.ini
│   └── .env.example             # Шаблон переменных окружения
├── frontend/                    # Фронтенд (React + Redux + Webpack)
│   ├── public/
│   │   ├── index.html
│   │   └── images/              # Фоновые изображения
│   ├── src/
│   │   ├── api/                 # axios-обёртки
│   │   ├── components/          # Navbar, PasswordInput, Toast, ...
│   │   ├── pages/               # Home, Login, Register, Storage, AdminUsers
│   │   ├── store/               # Redux slices
│   │   ├── App.jsx
│   │   ├── index.jsx
│   │   └── styles.css
│   ├── package.json
│   └── webpack.config.js
└── README.md
```

---

## 2. Локальный запуск (разработка)

### 2.1. Требования

- Python ≥ 3.10
- PostgreSQL ≥ 14
- Node.js ≥ 18, npm ≥ 9
- Git

### 2.2. Клонирование

```
bash
git clone <URL_РЕПОЗИТОРИЯ>
cd my-cloud
```

### 2.3. Бэкенд

```
bash
cd backend
python -m venv venv
```

**Linux/macOS:**

```
bash
source venv/bin/activate
pip install -r requirements.txt
pip install -r requirements-dev.txt
```

**Windows (PowerShell):**

```
powershell
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install -r requirements-dev.txt
```

Создайте `.env` в папке `backend/` на основе `.env.example`:

```env
SECRET_KEY=<сгенерируйте_секретный_ключ>
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=mycloud
DB_USER=mycloud_user
DB_PASSWORD=<ваш_пароль_от_postgresql>
DB_HOST=127.0.0.1
DB_PORT=5432
STORAGE_ROOT=/abs/path/to/my-cloud/backend/storage_data
```

Создайте БД и пользователя PostgreSQL:

```
sql
CREATE DATABASE mycloud;
CREATE USER mycloud_user WITH PASSWORD '<ваш_пароль>';
ALTER USER mycloud_user CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE mycloud TO mycloud_user;
ALTER DATABASE mycloud OWNER TO mycloud_user;
```

Примените миграции и создайте администратора:

```
bash
python manage.py migrate
python manage.py createsuperuser
```

Примечание: суперпользователь автоматически получает `is_admin=True` (см. `CustomUserManager`).

Запустите сервер:

```
bash
python manage.py runserver 0.0.0.0:8000
```

### 2.4. Фронтенд (dev-режим)

```
bash
cd ../frontend
npm install
npm start
```

Откройте http://localhost:3000. Запросы `/api/*` проксируются на `http://127.0.0.1:8000`.

### 2.5. Тесты

```
bash
cd backend
pytest
```

Ожидаемо: все тесты проходят (~60 passed).

## 3. Production-сборка (проверка локально)

Соберите фронтенд:

```
bash
cd frontend
npm run build
```

Соберите статику Django:

```
bash
cd ../backend
python manage.py collectstatic --noinput
```

Запустите Django с production-настройками:

```
bash
python manage.py runserver 0.0.0.0:8000 --settings=config.settings.prod
```

Откройте http://localhost:8000 — Django отдаёт React-интерфейс и API на одном домене.

## 4. Развёртывание на сервере (reg.ru)

Описана схема для VPS с Ubuntu 26.04.

### 4.1. Подготовка сервера

```
bash
sudo apt update
sudo apt install -y python3-venv python3-pip postgresql nginx git nodejs npm
```

Создайте БД и пользователя PostgreSQL (аналогично п. 2.3).

### 4.2. Код проекта

```
bash
sudo mkdir -p /var/www/my-cloud
sudo chown $USER:$USER /var/www/my-cloud
git clone <URL_РЕПОЗИТОРИЯ> /var/www/my-cloud
cd /var/www/my-cloud
```

### 4.3. Бэкенд

```
bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Создайте `.env`:

```env
SECRET_KEY=<сгенерируйте: python -c "import secrets; print(secrets.token_urlsafe(50))">
DEBUG=False
ALLOWED_HOSTS=your-domain.ru,www.your-domain.ru

DB_NAME=mycloud
DB_USER=mycloud_user
DB_PASSWORD=<пароль>
DB_HOST=127.0.0.1
DB_PORT=5432

STORAGE_ROOT=/var/www/my-cloud/backend/storage_data
```

Создайте папку хранилища:

```
bash
mkdir -p /var/www/my-cloud/backend/storage_data
```

Миграции и суперпользователь:

```
bash
python manage.py migrate
python manage.py createsuperuser
```

### 4.4. Фронтенд

```
bash
cd /var/www/my-cloud/frontend
npm install
npm run build
cd ../backend
python manage.py collectstatic --noinput
```

### 4.5. Настройки prod.py

В `backend/config/settings/prod.py` замените заглушку домена:

```
python
CSRF_TRUSTED_ORIGINS = [
    'https://your-domain.ru',
    'https://www.your-domain.ru',
]
CORS_ALLOWED_ORIGINS = CSRF_TRUSTED_ORIGINS
ALLOWED_HOSTS = ['your-domain.ru', 'www.your-domain.ru']
```

Включите HTTPS-защиту:

```
python
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
```

### 4.6. Gunicorn + systemd

Создайте файл `/etc/systemd/system/mycloud.service`:

```
ini
[Unit]
Description=My Cloud Django
After=network.target postgresql.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/my-cloud/backend
Environment="DJANGO_SETTINGS_MODULE=config.settings.prod"
RuntimeDirectory=mycloud
ExecStart=/var/www/my-cloud/backend/venv/bin/gunicorn \
    --workers 2 \
    --bind unix:/run/mycloud/mycloud.sock \
    config.wsgi:application
Restart=always

[Install]
WantedBy=multi-user.target
```

`RuntimeDirectory=mycloud` заставляет systemd создавать каталог для сокета при каждом старте сервиса — `/run` очищается при перезагрузке, поэтому ручной `mkdir` там не нужен.

Запустите сервис:

```
bash
sudo systemctl daemon-reload
sudo systemctl enable --now mycloud
```

Примечание: если вы работаете под своим пользователем, а не под `www-data`, не выполняйте `chown -R www-data:www-data` на весь проект — иначе потеряете право записи (`git pull`, правка файлов). Достаточно отдать группе `www-data` права на `storage_data` и сокет.

### 4.7. Nginx

Создайте `/etc/nginx/sites-available/mycloud`:

```
nginx
server {
    listen 80;
    server_name your-domain.ru www.your-domain.ru;

    client_max_body_size 200M;

    location /static/ {
        alias /var/www/my-cloud/backend/staticfiles/;
    }

    location /media/ {
        alias /var/www/my-cloud/backend/storage_data/;
    }

    location / {
        include proxy_params;
        proxy_pass http://unix:/run/mycloud/mycloud.sock;
    }
}
```

Активируйте конфиг и перезапустите Nginx:

```
bash
sudo ln -s /etc/nginx/sites-available/mycloud /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 4.8. HTTPS

Установите certbot и получите сертификат Let's Encrypt:

```
bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.ru -d www.your-domain.ru
```

После получения сертификата убедитесь, что в `prod.py` включены `SECURE_SSL_REDIRECT` и `*_COOKIE_SECURE`.

### 4.9. Проверка

- Откройте `https://your-domain.ru` — должен открыться React-интерфейс.
- Войдите под суперпользователем, проверьте `/admin/`.
- Загрузите/скачайте файл.
- Проверьте публичную ссылку (откройте в инкогнито).

## 5. API (краткая справка)

| Метод | URL | Назначение | Доступ |
|:---:|:---:|:---:|:---:|
| POST | /api/users/register/ | Регистрация | Все |
| POST | /api/users/login/ | Вход (сессия) | Все |
| POST | /api/users/logout/ | Выход | Аутентиф. |
| GET | /api/users/ | Список пользователей | Админ |
| PATCH/DELETE | /api/users/{id}/ | Изменение роли / удаление | Админ |
| GET | /api/files/?owner={id} | Список файлов | Владелец / Админ |
| POST | /api/files/ | Загрузка файла | Владелец / Админ |
| DELETE | /api/files/{id}/ | Удаление | Владелец / Админ |
| PATCH | /api/files/{id}/ | Переименование / комментарий | Владелец / Админ |
| GET | /api/files/{id}/download/ | Скачивание | Владелец / Админ |
| GET | /api/files/{id}/link/ | Получение спец-ссылки | Владелец / Админ |
| GET | /api/files/public/{token}/ | Публичное скачивание | Все |

Примечание: обычные администраторы не видят в списке пользователей суперпользователя.

## 6. Переменные окружения (.env)

| Переменная | Описание |
|---|---|
| SECRET_KEY | Секретный ключ Django |
| DEBUG | True/False |
| ALLOWED_HOSTS | Список хостов через запятую |
| DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT | Параметры PostgreSQL |
| STORAGE_ROOT | Абсолютный путь к папке хранения файлов |

## 7. Полезные команды

Запуск тестов:

```
bash
cd backend && pytest
```

Сборка фронтенда:

```
bash
cd frontend && npm run build
```

Сборка статики Django:

```
bash
cd backend && python manage.py collectstatic --noinput
```

Проверка Django:

```
bash
python manage.py check
```

Применение миграций:

```
bash
python manage.py migrate
```

## 8. Примечания для администратора

- **Защита суперпользователя:** удалить или снять права администратора с суперпользователя нельзя. Обычные администраторы не видят суперпользователя в списке и не имеют доступа к его файлам.
- **Специальные ссылки:** формируются по UUID-токену, не содержат имени пользователя, пути хранилища и оригинального имени файла. При скачивании подставляется оригинальное имя.
- **Уникальность файлов:** на диске файлы сохраняются под UUID-именами, поэтому разные пользователи могут загружать файлы с одинаковыми именами без конфликтов.
- **Сессии:** аутентификация основана на сессиях Django (cookie `sessionid` + CSRF-защита).
- **Логирование:** все значимые события пишутся в консоль с датой/временем и уровнем (info, warning, error).
