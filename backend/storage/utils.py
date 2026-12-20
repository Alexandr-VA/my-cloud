import os
import uuid
from django.conf import settings


def generate_unique_filename(original_name: str) -> str:
    """
    Генерирует уникальное имя файла на диске, сохраняя расширение.
    Например: 'document.pdf' -> 'a1b2c3d4e5f6.pdf'
    """
    ext = os.path.splitext(original_name)[1].lower()
    return f'{uuid.uuid4().hex}{ext}'


def get_user_storage_dir(user) -> str:
    """
    Возвращает абсолютный путь к папке хранилища пользователя.
    Создаёт папку, если её нет.
    """
    base = settings.MEDIA_ROOT
    path = os.path.join(base, user.storage_path)
    os.makedirs(path, exist_ok=True)
    return path


def get_file_path(user, stored_name: str) -> str:
    """Полный путь к файлу на диске."""
    return os.path.join(get_user_storage_dir(user), stored_name)