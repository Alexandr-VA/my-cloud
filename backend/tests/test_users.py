import pytest
from django.urls import reverse
from django.contrib.auth import get_user_model

User = get_user_model()

REGISTER_URL = reverse('register')
LOGIN_URL = reverse('login')
LOGOUT_URL = reverse('logout')
USERS_URL = reverse('user-list')


def user_detail_url(pk):
    return reverse('user-detail', args=[pk])


class TestRegistration:
    def test_register_success(self, db, api_client):
        resp = api_client.post(REGISTER_URL, {
            'username': 'newuser',
            'full_name': 'New User',
            'email': 'new@test.com',
            'password': 'New1234!',
        }, format='json')
        assert resp.status_code == 201
        assert User.objects.filter(username='newuser').exists()
        user = User.objects.get(username='newuser')
        assert user.storage_path.startswith('user_')

    def test_register_duplicate_username(self, db, api_client, regular_user):
        resp = api_client.post(REGISTER_URL, {
            'username': regular_user.username,
            'full_name': 'X',
            'email': 'unique@test.com',
            'password': 'New1234!',
        }, format='json')
        assert resp.status_code == 400
        assert 'username' in resp.data

    def test_register_duplicate_email(self, db, api_client, regular_user):
        resp = api_client.post(REGISTER_URL, {
            'username': 'uniqueuser',
            'full_name': 'X',
            'email': regular_user.email,
            'password': 'New1234!',
        }, format='json')
        assert resp.status_code == 400
        assert 'email' in resp.data


class TestLogin:
    def test_login_success(self, db, api_client, regular_user):
        resp = api_client.post(LOGIN_URL, {
            'username': regular_user.username,
            'password': 'User1234!',
        }, format='json')
        assert resp.status_code == 200
        assert resp.data['user']['username'] == regular_user.username
        assert resp.data['user']['is_admin'] is False

    def test_login_wrong_password(self, db, api_client, regular_user):
        resp = api_client.post(LOGIN_URL, {
            'username': regular_user.username,
            'password': 'WrongPass1!',
        }, format='json')
        assert resp.status_code == 400

    def test_login_nonexistent_user(self, db, api_client):
        resp = api_client.post(LOGIN_URL, {
            'username': 'ghost',
            'password': 'Whatever1!',
        }, format='json')
        assert resp.status_code == 400


class TestLogout:
    def test_logout(self, db, api_client, regular_user):
        api_client.force_authenticate(user=regular_user)
        resp = api_client.post(LOGOUT_URL)
        assert resp.status_code == 200


class TestUserList:
    def test_admin_sees_list(self, admin_client, admin_user, regular_user):
        resp = admin_client.get(USERS_URL)
        assert resp.status_code == 200
        usernames = [u['username'] for u in resp.data]
        assert admin_user.username in usernames
        assert regular_user.username in usernames

    def test_regular_user_forbidden(self, user_client):
        resp = user_client.get(USERS_URL)
        assert resp.status_code == 403

    def test_anonymous_forbidden(self, api_client):
        resp = api_client.get(USERS_URL)
        assert resp.status_code in (401, 403)

    def test_list_contains_storage_info(self, admin_client, regular_user):
        resp = admin_client.get(USERS_URL)
        row = next(u for u in resp.data if u['username'] == regular_user.username)
        assert 'file_count' in row
        assert 'total_size' in row


class TestUserManagement:
    def test_admin_can_delete_user(self, admin_client, second_user):
        resp = admin_client.delete(user_detail_url(second_user.id))
        assert resp.status_code == 204
        assert not User.objects.filter(id=second_user.id).exists()

    def test_admin_cannot_delete_self(self, admin_client, admin_user):
        resp = admin_client.delete(user_detail_url(admin_user.id))
        assert resp.status_code == 400

    def test_admin_cannot_delete_superuser(self, admin_client, db):
        """Администратор не может удалить главного суперпользователя."""
        superuser = User.objects.create_superuser(
            username='root', email='root@test.com', password='Root123!'
        )
        resp = admin_client.delete(user_detail_url(superuser.id))
        assert resp.status_code == 403
        assert User.objects.filter(id=superuser.id).exists()

    def test_regular_user_cannot_delete(self, user_client, second_user):
        resp = user_client.delete(user_detail_url(second_user.id))
        assert resp.status_code == 403

    def test_admin_can_change_admin_flag(self, admin_client, regular_user):
        resp = admin_client.patch(
            user_detail_url(regular_user.id),
            {'is_admin': True}, format='json'
        )
        assert resp.status_code == 200
        regular_user.refresh_from_db()
        assert regular_user.is_admin is True

    def test_admin_cannot_strip_superuser(self, admin_client, db):
        """Нельзя снять права администратора с суперпользователя.
        Для обычного админа суперпользователь скрыт — сервер отвечает 404."""
        superuser = User.objects.create_superuser(
            username='root2', email='root2@test.com', password='Root123!'
        )
        resp = admin_client.patch(
            user_detail_url(superuser.id),
            {'is_admin': False}, format='json'
        )
        assert resp.status_code == 404
        superuser.refresh_from_db()
        assert superuser.is_admin is True

    def test_regular_user_cannot_change_flag(self, user_client, second_user):
        resp = user_client.patch(
            user_detail_url(second_user.id),
            {'is_admin': True}, format='json'
        )
        assert resp.status_code == 403