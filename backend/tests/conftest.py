import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()


@pytest.fixture
def api_client(db):
    """Анонимный клиент с доступом к тестовой БД."""
    return APIClient()


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        username='admin_test',
        email='admin@test.com',
        password='Admin123!',
        full_name='Admin Test',
        is_admin=True,
    )


@pytest.fixture
def regular_user(db):
    return User.objects.create_user(
        username='user_test',
        email='user@test.com',
        password='User1234!',
        full_name='User Test',
        is_admin=False,
    )


@pytest.fixture
def second_user(db):
    return User.objects.create_user(
        username='other_user',
        email='other@test.com',
        password='Other123!',
        full_name='Other User',
        is_admin=False,
    )


@pytest.fixture
def admin_client(admin_user):
    """Отдельный клиент, аутентифицированный как администратор."""
    client = APIClient()
    client.force_authenticate(user=admin_user)
    return client


@pytest.fixture
def user_client(regular_user):
    """Отдельный клиент, аутентифицированный как обычный пользователь."""
    client = APIClient()
    client.force_authenticate(user=regular_user)
    return client


@pytest.fixture
def second_client(second_user):
    """Клиент второго обычного пользователя — для проверки прав."""
    client = APIClient()
    client.force_authenticate(user=second_user)
    return client