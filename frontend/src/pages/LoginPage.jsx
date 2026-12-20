import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginThunk, clearError } from '../store/authSlice';
import ErrorMessage from '../components/ErrorMessage';
import PasswordInput from '../components/PasswordInput';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const registered = params.get('registered');
  const error = useSelector((s) => s.auth.error);
  const status = useSelector((s) => s.auth.status);
  const [form, setForm] = useState({ username: '', password: '' });

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    dispatch(clearError());
    const result = await dispatch(loginThunk(form));
    if (loginThunk.fulfilled.match(result)) {
      navigate(result.payload.is_admin ? '/admin/users' : '/storage');
    }
  };

  return (
    <div className="page-bg bg-auth">
      <div className="container-narrow">
        <div className="glass-card" style={{ marginTop: '10vh' }}>
          <h1>Вход</h1>
          {registered && <div className="success">Регистрация успешна. Войдите</div>}
          <ErrorMessage error={error} />
          <form onSubmit={onSubmit}>
            <div className="form-group">
              <label>Логин</label>
              <input name="username" value={form.username} onChange={onChange} />
            </div>
            <div className="form-group">
              <label>Пароль</label>
              <PasswordInput
                name="password"
                value={form.password}
                onChange={onChange}
              />
            </div>
            <button className="btn" disabled={status === 'loading'}>
              {status === 'loading' ? 'Вход...' : 'Войти'}
            </button>
          </form>
          <p style={{ marginTop: 12 }} className="hint">
            Нет аккаунта? <Link to="/register">Регистрация</Link>
          </p>
        </div>
      </div>
    </div>
  );
}