import pytest
from django.urls import reverse
from django.core.files.uploadedfile import SimpleUploadedFile
from storage.models import File

FILES_URL = reverse('file-list')


def file_detail_url(pk):
    return reverse('file-detail', args=[pk])


def file_download_url(pk):
    return reverse('file-download', args=[pk])


def file_link_url(pk):
    return reverse('file-public-link', args=[pk])


def public_download_url(token):
    return reverse('file-public-download', args=[token])


def _upload(client, name='doc.txt', content=b'hello', comment='c'):
    f = SimpleUploadedFile(name, content, content_type='text/plain')
    return client.post(FILES_URL, {'file': f, 'comment': comment}, format='multipart')


class TestFileUpload:
    def test_upload_success(self, user_client, regular_user):
        resp = _upload(user_client, 'test.txt', b'content', 'comment')
        assert resp.status_code == 201
        assert resp.data['original_name'] == 'test.txt'
        assert resp.data['comment'] == 'comment'
        assert File.objects.filter(owner=regular_user).count() == 1

    def test_upload_unique_stored_name(self, user_client, regular_user):
        _upload(user_client, 'same.txt', b'a')
        _upload(user_client, 'same.txt', b'b')
        files = File.objects.filter(owner=regular_user)
        assert files.count() == 2
        names = list(files.values_list('stored_name', flat=True))
        assert names[0] != names[1]

    def test_two_users_same_filename_no_conflict(self, user_client, admin_client):
        _upload(user_client, 'doc.txt', b'user-content')
        _upload(admin_client, 'doc.txt', b'admin-content')
        assert File.objects.filter(original_name='doc.txt').count() == 2

    def test_anonymous_cannot_upload(self, api_client):
        f = SimpleUploadedFile('x.txt', b'x', content_type='text/plain')
        resp = api_client.post(FILES_URL, {'file': f}, format='multipart')
        assert resp.status_code in (401, 403)


class TestFileList:
    def test_user_sees_own_files(self, user_client, admin_client):
        _upload(user_client, 'mine.txt', b'1')
        _upload(admin_client, 'admins.txt', b'2')
        resp = user_client.get(FILES_URL)
        assert resp.status_code == 200
        names = [f['original_name'] for f in resp.data]
        assert 'mine.txt' in names
        assert 'admins.txt' not in names

    def test_admin_sees_any_owner(self, admin_client, user_client, regular_user):
        _upload(user_client, 'user_file.txt', b'x')
        resp = admin_client.get(FILES_URL + f'?owner={regular_user.id}')
        assert resp.status_code == 200
        assert any(f['original_name'] == 'user_file.txt' for f in resp.data)

    def test_user_cannot_see_other_owner(self, user_client, admin_client, admin_user):
        """Обычный пользователь игнорирует ?owner= и видит только свои файлы."""
        _upload(admin_client, 'admin_only.txt', b'x')
        _upload(user_client, 'my_file.txt', b'y')
        resp = user_client.get(FILES_URL + f'?owner={admin_user.id}')
        assert resp.status_code == 200
        names = [f['original_name'] for f in resp.data]
        assert 'my_file.txt' in names
        assert 'admin_only.txt' not in names


class TestFileDownload:
    def test_owner_downloads(self, user_client):
        up = _upload(user_client, 'dl.txt', b'payload')
        resp = user_client.get(file_download_url(up.data['id']))
        assert resp.status_code == 200
        assert b''.join(resp.streaming_content) == b'payload'

    def test_download_updates_last_downloaded(self, user_client):
        up = _upload(user_client, 'dl.txt', b'x')
        file = File.objects.get(id=up.data['id'])
        assert file.last_downloaded_at is None
        user_client.get(file_download_url(file.id))
        file.refresh_from_db()
        assert file.last_downloaded_at is not None

    def test_other_user_forbidden(self, second_client, admin_client):
        up = _upload(admin_client, 'admin.txt', b'x')
        resp = second_client.get(file_download_url(up.data['id']))
        assert resp.status_code == 403


class TestFileRenameAndComment:
    def test_rename(self, user_client):
        up = _upload(user_client, 'old.txt', b'x')
        resp = user_client.patch(
            file_detail_url(up.data['id']),
            {'original_name': 'new.txt'}, format='json'
        )
        assert resp.status_code == 200
        assert resp.data['original_name'] == 'new.txt'

    def test_comment_update(self, user_client):
        up = _upload(user_client, 'f.txt', b'x', 'old comment')
        resp = user_client.patch(
            file_detail_url(up.data['id']),
            {'comment': 'new comment'}, format='json'
        )
        assert resp.status_code == 200
        assert resp.data['comment'] == 'new comment'

    def test_other_user_cannot_rename(self, second_client, admin_client):
        up = _upload(admin_client, 'x.txt', b'x')
        resp = second_client.patch(
            file_detail_url(up.data['id']),
            {'original_name': 'hack.txt'}, format='json'
        )
        assert resp.status_code == 403


class TestFileDelete:
    def test_owner_deletes(self, user_client):
        up = _upload(user_client, 'del.txt', b'x')
        fid = up.data['id']
        resp = user_client.delete(file_detail_url(fid))
        assert resp.status_code == 204
        assert not File.objects.filter(id=fid).exists()

    def test_other_user_cannot_delete(self, second_client, admin_client):
        up = _upload(admin_client, 'x.txt', b'x')
        resp = second_client.delete(file_detail_url(up.data['id']))
        assert resp.status_code == 403


class TestSpecialLink:
    def test_get_link(self, user_client):
        up = _upload(user_client, 'link.txt', b'x')
        resp = user_client.get(file_link_url(up.data['id']))
        assert resp.status_code == 200
        assert 'token' in resp.data
        assert 'user_test' not in resp.data['special_link']
        assert 'link.txt' not in resp.data['special_link']

    def test_public_download_no_auth(self, api_client, user_client):
        up = _upload(user_client, 'public.txt', b'public-data')
        link = user_client.get(file_link_url(up.data['id'])).data
        resp = api_client.get(public_download_url(link['token']))
        assert resp.status_code == 200
        assert b''.join(resp.streaming_content) == b'public-data'

    def test_public_download_disposition(self, api_client, user_client):
        up = _upload(user_client, 'original_name.txt', b'x')
        link = user_client.get(file_link_url(up.data['id'])).data
        resp = api_client.get(public_download_url(link['token']))
        assert 'original_name.txt' in resp['Content-Disposition']

    def test_invalid_token_404(self, api_client):
        resp = api_client.get(public_download_url(
            '00000000-0000-0000-0000-000000000000'
        ))
        assert resp.status_code == 404