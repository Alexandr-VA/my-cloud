from rest_framework import serializers
from .models import File


class FileSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source='owner.username', read_only=True)

    class Meta:
        model = File
        fields = (
            'id', 'original_name', 'size', 'comment',
            'uploaded_at', 'last_downloaded_at',
            'special_token', 'owner_username'
        )
        read_only_fields = ('id', 'size', 'uploaded_at', 'last_downloaded_at', 'special_token')


class FileUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
    comment = serializers.CharField(required=False, default='', allow_blank=True)


class FileRenameSerializer(serializers.Serializer):
    original_name = serializers.CharField(max_length=255)


class FileCommentSerializer(serializers.Serializer):
    comment = serializers.CharField(allow_blank=True)