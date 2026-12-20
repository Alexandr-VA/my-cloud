import re
from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ('username', 'full_name', 'email', 'password')
        extra_kwargs = {
            'username': {
                'error_messages': {
                    'unique': 'Пользователь с таким логином уже существует',
                    'required': 'Логин обязателен',
                    'blank': 'Логин не может быть пустым',
                },
            },
            'email': {
                'error_messages': {
                    'unique': 'Пользователь с таким email уже существует',
                    'required': 'Email обязателен',
                    'blank': 'Email не может быть пустым',
                    'invalid': 'Введите корректный email',
                },
            },
        }

    def validate_username(self, value):
        if not re.match(r'^[A-Za-z][A-Za-z0-9]{3,19}$', value):
            raise serializers.ValidationError(
                'Логин должен содержать только латинские буквы и цифры, '
                'начинаться с буквы, длина от 4 до 20 символов'
            )
        return value

    def validate_password(self, value):
        if not re.search(r'[A-Z]', value):
            raise serializers.ValidationError('Пароль должен содержать хотя бы одну заглавную букву')
        if not re.search(r'[0-9]', value):
            raise serializers.ValidationError('Пароль должен содержать хотя бы одну цифру')
        if not re.search(r'[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\/;`~]', value):
            raise serializers.ValidationError('Пароль должен содержать хотя бы один специальный символ')
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=validated_data.get('full_name', ''),
        )
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        user = authenticate(username=data['username'], password=data['password'])
        if user is None:
            raise serializers.ValidationError('Неверный логин или пароль')
        if not user.is_active:
            raise serializers.ValidationError('Пользователь деактивирован')
        data['user'] = user
        return data


class UserSerializer(serializers.ModelSerializer):
    file_count = serializers.SerializerMethodField()
    total_size = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'full_name', 'email', 'is_admin',
                  'storage_path', 'file_count', 'total_size')

    def get_file_count(self, obj):
        return obj.files.count() if hasattr(obj, 'files') else 0

    def get_total_size(self, obj):
        from django.db.models import Sum
        result = obj.files.aggregate(total=Sum('size')) if hasattr(obj, 'files') else {}
        return result.get('total') or 0

class UserSerializer(serializers.ModelSerializer):
    file_count = serializers.SerializerMethodField()
    total_size = serializers.SerializerMethodField()
    last_upload_date = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'username', 'full_name', 'email', 'is_admin',
            'storage_path', 'file_count', 'total_size',
            'date_joined', 'last_login', 'last_upload_date'
        )

    def get_file_count(self, obj):
        return obj.files.count() if hasattr(obj, 'files') else 0

    def get_total_size(self, obj):
        from django.db.models import Sum
        result = obj.files.aggregate(total=Sum('size')) if hasattr(obj, 'files') else {}
        return result.get('total') or 0

    def get_last_upload_date(self, obj):
        last_file = obj.files.order_by('-uploaded_at').first() if hasattr(obj, 'files') else None
        return last_file.uploaded_at if last_file else None    