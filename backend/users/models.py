import uuid
from django.contrib.auth.models import AbstractUser, UserManager
from django.db import models


class CustomUserManager(UserManager):
    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault('is_admin', True)
        return super().create_superuser(username, email, password, **extra_fields)


class User(AbstractUser):
    """
    Кастомная модель пользователя с полным именем, email и признаком администратора.
    """
    full_name = models.CharField('Полное имя', max_length=255, blank=True)
    email = models.EmailField('Email', unique=True)
    is_admin = models.BooleanField('Администратор', default=False)

    # Путь к хранилищу пользователя относительно STORAGE_ROOT
    storage_path = models.CharField(
        'Путь к хранилищу',
        max_length=255,
        blank=True,
        default=''
    )

    REQUIRED_FIELDS = ['email', 'full_name']

    objects = CustomUserManager()

    def save(self, *args, **kwargs):
        if not self.storage_path:
            self.storage_path = f'user_{uuid.uuid4().hex}'
        super().save(*args, **kwargs)

    @property
    def last_upload_date(self):
        """Возвращает дату последней загрузки файла пользователем."""
        if hasattr(self, 'files'):
            last_file = self.files.order_by('-uploaded_at').first()
            return last_file.uploaded_at if last_file else None
        return None

    def __str__(self):
        return self.username