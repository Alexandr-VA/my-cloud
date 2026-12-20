from .base import *

DEBUG = False
ALLOWED_HOSTS = ['*']

# Отключаем проверку SSL для локальной проверки
SECURE_SSL_REDIRECT = False
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False

# WhiteNoise для раздачи статики
MIDDLEWARE.insert(1, 'whitenoise.middleware.WhiteNoiseMiddleware')
STATICFILES_STORAGE = 'whitenoise.storage.CompressedStaticFilesStorage'

# Разрешенные источники для CSRF (для локальной проверки)
CSRF_TRUSTED_ORIGINS = ['http://localhost:8000', 'http://127.0.0.1:8000']
CORS_ALLOWED_ORIGINS = CSRF_TRUSTED_ORIGINS