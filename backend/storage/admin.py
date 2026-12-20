from django.contrib import admin
from .models import File


@admin.register(File)
class FileAdmin(admin.ModelAdmin):
    list_display = ('original_name', 'owner', 'size', 'uploaded_at', 'last_downloaded_at')
    list_filter = ('owner',)
    search_fields = ('original_name', 'comment')