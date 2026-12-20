from .base import *

DEBUG = True

# Только для разработки: Basic Auth как альтернатива сессии,
# чтобы можно было тестировать API из PowerShell/Postman.
# В production используется только SessionAuthentication.
REST_FRAMEWORK = {
    **REST_FRAMEWORK,
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.SessionAuthentication',
        'rest_framework.authentication.BasicAuthentication',
    ],
}