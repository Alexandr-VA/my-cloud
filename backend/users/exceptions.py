from rest_framework.views import exception_handler
import logging

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        # Логируем ошибку
        logger.warning(f'API error: {response.status_code} - {response.data}')

        # Приводим ответ к единому формату
        if isinstance(response.data, dict) and 'detail' not in response.data:
            response.data = {
                'detail': 'Ошибка валидации.',
                'errors': response.data
            }

    return response