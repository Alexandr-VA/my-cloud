import os
import logging
from django.conf import settings
from django.http import FileResponse
from django.utils import timezone
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from users.models import User
from .models import File
from .serializers import (
    FileSerializer, FileUploadSerializer,
    FileRenameSerializer, FileCommentSerializer
)
from .utils import generate_unique_filename, get_file_path

logger = logging.getLogger(__name__)


def _check_storage_access(request, owner_id=None):
    """
    Проверяет права доступа к хранилищу.
    Возвращает (owner, error_response).
    """
    if owner_id is not None:
        # Если запрошено чужое хранилище
        if not request.user.is_admin:
            return None, Response(
                {'detail': 'Доступ запрещён. Требуются права администратора.'},
                status=status.HTTP_403_FORBIDDEN
            )
        try:
            owner = User.objects.get(pk=owner_id)
        except User.DoesNotExist:
            return None, Response(
                {'detail': 'Пользователь не найден.'},
                status=status.HTTP_404_NOT_FOUND
            )
        # Запрет админам смотреть хранилище суперпользователя
        if owner.is_superuser and owner != request.user:
            return None, Response(
                {'detail': 'Доступ к хранилищу главного администратора запрещён.'},
                status=status.HTTP_403_FORBIDDEN
            )
    else:
        # Своё хранилище
        owner = request.user

    return owner, None


class FileListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        owner_id = request.query_params.get('owner')
        owner, error = _check_storage_access(request, owner_id)
        if error:
            return error

        files = File.objects.filter(owner=owner)
        serializer = FileSerializer(files, many=True)
        return Response(serializer.data)

    def post(self, request):
        owner_id = request.query_params.get('owner')
        owner, error = _check_storage_access(request, owner_id)
        if error:
            return error

        serializer = FileUploadSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        uploaded = serializer.validated_data['file']
        comment = serializer.validated_data.get('comment', '')

        stored_name = generate_unique_filename(uploaded.name)
        file_path = get_file_path(owner, stored_name)

        with open(file_path, 'wb+') as dest:
            for chunk in uploaded.chunks():
                dest.write(chunk)

        file_record = File.objects.create(
            owner=owner,
            original_name=uploaded.name,
            stored_name=stored_name,
            size=uploaded.size,
            comment=comment,
        )

        logger.info(f'File uploaded: {uploaded.name} by {request.user.username}')
        return Response(FileSerializer(file_record).data, status=status.HTTP_201_CREATED)


class FileDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _get_file_and_check(self, request, pk):
        try:
            file_record = File.objects.get(pk=pk)
        except File.DoesNotExist:
            return None, Response({'detail': 'Файл не найден.'}, status=status.HTTP_404_NOT_FOUND)

        # Запрет любых манипуляций с файлами суперпользователя чужими руками
        if file_record.owner.is_superuser and file_record.owner != request.user:
            return None, Response(
                {'detail': 'Доступ к файлам главного администратора запрещён.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if not request.user.is_admin and file_record.owner != request.user:
            return None, Response({'detail': 'Доступ запрещён.'}, status=status.HTTP_403_FORBIDDEN)

        return file_record, None

    def delete(self, request, pk):
        file_record, error = self._get_file_and_check(request, pk)
        if error:
            return error

        try:
            os.remove(get_file_path(file_record.owner, file_record.stored_name))
        except FileNotFoundError:
            logger.warning(f'File not found on disk: {file_record.stored_name}')

        original = file_record.original_name
        file_record.delete()
        logger.info(f'File deleted: {original} by {request.user.username}')
        return Response(status=status.HTTP_204_NO_CONTENT)

    def patch(self, request, pk):
        file_record, error = self._get_file_and_check(request, pk)
        if error:
            return error

        if 'original_name' in request.data:
            ser = FileRenameSerializer(data=request.data)
            if not ser.is_valid():
                return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
            file_record.original_name = ser.validated_data['original_name']
            logger.info(f'File renamed: {file_record.id} -> {file_record.original_name}')

        if 'comment' in request.data:
            ser = FileCommentSerializer(data=request.data)
            if not ser.is_valid():
                return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
            file_record.comment = ser.validated_data['comment']

        file_record.save()
        return Response(FileSerializer(file_record).data)


class FileDownloadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            file_record = File.objects.get(pk=pk)
        except File.DoesNotExist:
            return Response({'detail': 'Файл не найден.'}, status=status.HTTP_404_NOT_FOUND)

        # Запрет скачивания файлов суперюзера чужими руками
        if file_record.owner.is_superuser and file_record.owner != request.user:
            return Response(
                {'detail': 'Доступ к файлам главного администратора запрещён.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if not request.user.is_admin and file_record.owner != request.user:
            return Response({'detail': 'Доступ запрещён.'}, status=status.HTTP_403_FORBIDDEN)

        file_path = get_file_path(file_record.owner, file_record.stored_name)
        if not os.path.exists(file_path):
            logger.error(f'File missing on disk: {file_path}')
            return Response({'detail': 'Файл отсутствует на сервере.'}, status=status.HTTP_404_NOT_FOUND)

        file_record.last_downloaded_at = timezone.now()
        file_record.save(update_fields=['last_downloaded_at'])

        logger.info(f'File downloaded: {file_record.original_name} by {request.user.username}')
        return FileResponse(open(file_path, 'rb'), as_attachment=True, filename=file_record.original_name)


class FilePublicLinkView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            file_record = File.objects.get(pk=pk)
        except File.DoesNotExist:
            return Response({'detail': 'Файл не найден.'}, status=status.HTTP_404_NOT_FOUND)

        # Запрет получения ссылки на файлы суперюзера
        if file_record.owner.is_superuser and file_record.owner != request.user:
            return Response(
                {'detail': 'Доступ к файлам главного администратора запрещён.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if not request.user.is_admin and file_record.owner != request.user:
            return Response({'detail': 'Доступ запрещён.'}, status=status.HTTP_403_FORBIDDEN)

        token = str(file_record.special_token)
        link = f'/api/files/public/{token}/'
        return Response({'special_link': link, 'token': token})


class PublicDownloadView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        try:
            file_record = File.objects.get(special_token=token)
        except File.DoesNotExist:
            return Response({'detail': 'Файл не найден.'}, status=status.HTTP_404_NOT_FOUND)

        file_path = get_file_path(file_record.owner, file_record.stored_name)
        if not os.path.exists(file_path):
            return Response({'detail': 'Файл отсутствует на сервере.'}, status=status.HTTP_404_NOT_FOUND)

        file_record.last_downloaded_at = timezone.now()
        file_record.save(update_fields=['last_downloaded_at'])

        return FileResponse(open(file_path, 'rb'), as_attachment=True, filename=file_record.original_name)