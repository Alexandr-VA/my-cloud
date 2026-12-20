from .base import *

DEBUG = False

ALLOWED_HOSTS = ['212.193.191.129']

# Отключаем проверку SSL для работы по HTTP (пока нет HTTPS)
SECURE_SSL_REDIRECT = False
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False

# WhiteNoise для раздачи статики
MIDDLEWARE.insert(1, 'whitenoise.middleware.WhiteNoiseMiddleware')
STATICFILES_STORAGE = 'whitenoise.storage.CompressedStaticFilesStorage'

# Папка с собранным фронтендом (React)
FRONTEND_DIST = BASE_DIR / 'frontend' / 'dist'

# Явно указываем DIRS для шаблонов (чтобы найти index.html)
TEMPLATES[0]['DIRS'] = [FRONTEND_DIST]

# Разрешённые источники для CSRF/CORS (пока по IP, без HTTPS)
CSRF_TRUSTED_ORIGINS = ['http://212.193.191.129']
CORS_ALLOWED_ORIGINS = CSRF_TRUSTED_ORIGINS