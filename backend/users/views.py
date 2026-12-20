import logging
from django.contrib.auth import login, logout
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import RegisterSerializer, LoginSerializer, UserSerializer

logger = logging.getLogger(__name__)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            logger.info(f'User registered: {user.username}')
            return Response(
                {'message': 'Пользователь успешно зарегистрирован.', 'user_id': user.id},
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            login(request, user)
            logger.info(f'User logged in: {user.username}')
            return Response({
                'message': 'Вход выполнен успешно.',
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'is_admin': user.is_admin,
                    'is_superuser': user.is_superuser,
                }
            })
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LogoutView(APIView):
    def post(self, request):
        logger.info(f'User logged out: {request.user.username}')
        logout(request)
        return Response({'message': 'Выход выполнен.'}, status=status.HTTP_200_OK)


class UserListView(APIView):
    """Список пользователей — только для администраторов."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not request.user.is_admin:
            return Response(
                {'detail': 'Доступ запрещён. Требуются права администратора.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        users = User.objects.all().order_by('id')

        # Если текущий пользователь не суперпользователь, скрываем суперпользователей из списка
        if not request.user.is_superuser:
            users = users.filter(is_superuser=False)

        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)


class UserDetailView(APIView):
    """Удаление пользователя и изменение признака администратора."""
    permission_classes = [permissions.IsAuthenticated]

    def _check_admin(self, request):
        return request.user.is_admin

    def patch(self, request, pk):
        if not self._check_admin(request):
            return Response({'detail': 'Доступ запрещён.'}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'detail': 'Пользователь не найден.'}, status=status.HTTP_404_NOT_FOUND)

        # Дополнительная защита, если обычный админ как-то передаст ID суперюзера
        if user.is_superuser and not request.user.is_superuser:
            return Response({'detail': 'Действие недоступно.'}, status=status.HTTP_404_NOT_FOUND)

        if user.is_superuser and 'is_admin' in request.data and not request.data['is_admin']:
            return Response(
                {'detail': 'Нельзя снять права администратора с суперпользователя.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if 'is_admin' in request.data:
            user.is_admin = request.data['is_admin']
            user.save()
            logger.info(f'Admin flag changed for {user.username} to {user.is_admin}')
        return Response(UserSerializer(user).data)

    def delete(self, request, pk):
        if not self._check_admin(request):
            return Response({'detail': 'Доступ запрещён.'}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'detail': 'Пользователь не найден.'}, status=status.HTTP_404_NOT_FOUND)

        if user == request.user:
            return Response({'detail': 'Нельзя удалить самого себя.'}, status=status.HTTP_400_BAD_REQUEST)

        # Дополнительная защита
        if user.is_superuser:
            return Response(
                {'detail': 'Нельзя удалить главного администратора (суперпользователя).'},
                status=status.HTTP_403_FORBIDDEN
            )

        username = user.username
        user.delete()
        logger.info(f'User deleted: {username}')
        return Response({'message': 'Пользователь удалён.'}, status=status.HTTP_204_NO_CONTENT)