import pytest
from users.serializers import RegisterSerializer


def _make_data(**overrides):
    base = {
        'username': 'validuser',
        'full_name': 'Valid User',
        'email': 'valid@test.com',
        'password': 'Valid123!',
    }
    base.update(overrides)
    return base


class TestUsernameValidation:
    @pytest.mark.parametrize('username', [
        'user1', 'User123', 'a123', 'a' * 20,
    ])
    def test_valid_usernames(self, db, username):
        s = RegisterSerializer(data=_make_data(username=username))
        assert s.is_valid(), s.errors

    @pytest.mark.parametrize('username', [
        '1user',          # начинается с цифры
        'ab',             # короче 4
        'a' * 21,         # длиннее 20
        'user_name',      # подчёркивание
        'user-name',      # дефис
        'юзер',           # кириллица
        'user name',      # пробел
    ])
    def test_invalid_usernames(self, db, username):
        s = RegisterSerializer(data=_make_data(username=username))
        assert not s.is_valid()
        assert 'username' in s.errors


class TestEmailValidation:
    @pytest.mark.parametrize('email', [
        'a@b.com', 'user.name@mail.ru', 'test+tag@example.org',
    ])
    def test_valid_emails(self, db, email):
        s = RegisterSerializer(data=_make_data(email=email))
        assert s.is_valid(), s.errors

    @pytest.mark.parametrize('email', [
        'not-an-email', 'a@b', '@mail.ru', 'user@', 'user @mail.ru',
    ])
    def test_invalid_emails(self, db, email):
        s = RegisterSerializer(data=_make_data(email=email))
        assert not s.is_valid()
        assert 'email' in s.errors


class TestPasswordValidation:
    @pytest.mark.parametrize('password', [
        'Valid123!', 'Aaaaaa1!', 'Zz0#zzz', 'P@ssw0rd',
    ])
    def test_valid_passwords(self, db, password):
        s = RegisterSerializer(data=_make_data(password=password))
        assert s.is_valid(), s.errors

    @pytest.mark.parametrize('password, reason', [
        ('short1!', 'слишком короткий'),
        ('alllower1!', 'нет заглавной'),
        ('ALLUPPER1!', 'нет строчной (не обязательно, но проверим)'),
        ('NoDigits!', 'нет цифры'),
        ('NoSpecial1', 'нет спецсимвола'),
    ])
    def test_invalid_passwords(self, db, password, reason):
        s = RegisterSerializer(data=_make_data(password=password))
        # 'ALLUPPER1!' — на самом деле валиден по нашим правилам, исключим
        if password == 'ALLUPPER1!':
            pytest.skip('Правилами не запрещено')
        assert not s.is_valid(), f'Должен быть невалиден: {reason}'
        assert 'password' in s.errors