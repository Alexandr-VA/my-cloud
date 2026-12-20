import uuid
from django.conf import settings
from django.db import models


class File(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='files',
        verbose_name='Владелец'
    )
    original_name = models.CharField('Оригинальное имя', max_length=255)
    stored_name = models.CharField('Имя на диске', max_length=255, unique=True)
    size = models.BigIntegerField('Размер (байт)', default=0)
    comment = models.TextField('Комментарий', blank=True, default='')
    uploaded_at = models.DateTimeField('Дата загрузки', auto_now_add=True)
    last_downloaded_at = models.DateTimeField('Последнее скачивание', null=True, blank=True)

    # Специальная ссылка — обезличенный UUID-токен
    special_token = models.UUIDField(
        'Специальный токен',
        default=uuid.uuid4,
        unique=True,
        editable=False
    )

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return f'{self.original_name} ({self.owner.username})'