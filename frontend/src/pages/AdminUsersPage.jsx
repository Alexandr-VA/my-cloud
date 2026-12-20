import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  fetchUsersThunk, deleteUserThunk, toggleAdminThunk,
} from '../store/usersSlice';
import ErrorMessage from '../components/ErrorMessage';
import Toast from '../components/Toast';

export default function AdminUsersPage() {
  const dispatch = useDispatch();
  const { list, status, error } = useSelector((s) => s.users);
  const currentUser = useSelector((s) => s.auth.user);
  
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    dispatch(fetchUsersThunk());
  }, [dispatch]);

  const onDelete = async (id) => {
    if (!window.confirm('Удалить пользователя?')) return;
    const result = await dispatch(deleteUserThunk(id));
    if (deleteUserThunk.rejected.match(result)) {
      showToast(result.payload?.detail || 'Ошибка удаления', 'error');
    } else {
      showToast('Пользователь удалён');
    }
  };

  const onToggleAdmin = async (user) => {
    const result = await dispatch(toggleAdminThunk({ id: user.id, is_admin: !user.is_admin }));
    if (toggleAdminThunk.rejected.match(result)) {
      showToast(result.payload?.detail || 'Ошибка изменения прав', 'error');
    } else {
      showToast('Права успешно изменены');
    }
  };

  return (
    <div className="page-bg bg-storage">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="container-wide">
        <div className="glass-card">
          <h1>Пользователи</h1>
          <ErrorMessage error={error} />
          {status === 'loading' && <p>Загрузка...</p>}
          
          {status === 'succeeded' && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Логин / Имя</th>
                    <th>Email</th>
                    <th>Регистрация</th>
                    <th>Последний визит</th>
                    <th>Файлы (шт / объём)</th>
                    <th>Последняя загрузка</th>
                    <th>Роль</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.username}</strong>
                        <div style={{ fontSize: '12px', color: '#636e72' }}>
                          {u.full_name || 'Без имени'}
                        </div>
                      </td>
                      <td>{u.email}</td>
                      <td>{formatDate(u.date_joined)}</td>
                      <td>{u.last_login ? formatDate(u.last_login) : '—'}</td>
                      <td>
                        {u.file_count} шт.
                        <div style={{ fontSize: '12px', color: '#636e72' }}>
                          {formatSize(u.total_size)}
                        </div>
                      </td>
                      <td>{u.last_upload_date ? formatDate(u.last_upload_date) : '—'}</td>
                      <td>
                        <span className={`badge ${u.is_admin ? 'badge-admin' : ''}`}>
                          {u.is_admin ? 'админ' : 'пользователь'}
                        </span>
                      </td>
                      <td>
                        <div className="actions">
                          {/* Защита кнопки "Файлы": если это суперюзер и смотрит не он сам — блокируем */}
                          {u.is_superuser && currentUser.id !== u.id ? (
                            <button 
                              className="btn btn-small btn-secondary" 
                              disabled 
                              title="Доступ к файлам суперпользователя запрещён"
                            >
                              Файлы 🔒
                            </button>
                          ) : (
                            <Link to={`/storage/${u.id}`} className="btn btn-small">
                              Файлы
                            </Link>
                          )}

                          {/* Кнопка "Снять/Сделать админом" */}
                          <button
                            className="btn btn-small btn-secondary"
                            onClick={() => onToggleAdmin(u)}
                            disabled={u.is_superuser && currentUser.id !== u.id} 
                            title={u.is_superuser && currentUser.id !== u.id ? "Нельзя изменить права суперпользователя" : ""}
                          >
                            {u.is_admin ? 'Снять админа' : 'Сделать админом'}
                          </button>

                          {/* Кнопка "Удалить" */}
                          {currentUser.id !== u.id && (
                            <button
                              className="btn btn-small btn-danger"
                              onClick={() => onDelete(u.id)}
                              disabled={u.is_superuser}
                              title={u.is_superuser ? "Нельзя удалить суперпользователя" : ""}
                            >
                              Удалить
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatSize(bytes) {
  const b = Number(bytes) || 0;
  if (b === 0) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  let i = 0;
  let v = b;
  while (v >= 1024 && i < units.length - 1) {
    v = v / 1024;
    i = i + 1;
  }
  return v.toFixed(1) + ' ' + units[i];
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}