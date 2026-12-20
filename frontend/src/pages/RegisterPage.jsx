import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import ErrorMessage from '../components/ErrorMessage';
import PasswordInput from '../components/PasswordInput';

const validate = ({ username, email, password }) => {
  const errors = {};
  if (!/^[A-Za-z][A-Za-z0-9]{3,19}$/.test(username)) {
    errors.username = 'Логин: только латиница и цифры, начинается с буквы, 4–20 символов';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Некорректный email';
  }
  if (password.length < 6) errors.password = 'Пароль не короче 6 символов';
  else if (!/[A-Z]/.test(password)) errors.password = 'Пароль должен содержать заглавную букву';
  else if (!/[0-9]/.test(password)) errors.password = 'Пароль должен содержать цифру';
  else if (!/[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\/;`~]/.test(password)) {
    errors.password = 'Пароль должен содержать спецсимвол';
  }
  return errors;
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    full_name: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    const localErrors = validate(form);
    setErrors(localErrors);
    if (Object.keys(localErrors).length) return;

    setSubmitting(true);
    setServerError(null);
    try {
      await api.post('/users/register/', form);
      navigate('/login?registered=1');
    } catch (err) {
      setServerError(err.response?.data || { detail: 'Ошибка регистрации' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-bg bg-auth">
      <div className="container-narrow">
        <div className="glass-card" style={{ marginTop: '10vh' }}>
          <h1>Регистрация</h1>
          <ErrorMessage error={serverError} />
          <form onSubmit={onSubmit} noValidate>
            <div className="form-group">
              <label>Логин *</label>
              <input name="username" value={form.username} onChange={onChange} />
              {errors.username && (
                <div className="error" style={{ marginTop: 6 }}>{errors.username}</div>
              )}
            </div>
            <div className="form-group">
              <label>Полное имя</label>
              <input name="full_name" value={form.full_name} onChange={onChange} />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input name="email" type="email" value={form.email} onChange={onChange} />
              {errors.email && (
                <div className="error" style={{ marginTop: 6 }}>{errors.email}</div>
              )}
            </div>
            <div className="form-group">
              <label>Пароль *</label>
              <PasswordInput
                name="password"
                value={form.password}
                onChange={onChange}
              />
              {errors.password && (
                <div className="error" style={{ marginTop: 6 }}>{errors.password}</div>
              )}
            </div>
            <button className="btn" disabled={submitting}>
              {submitting ? 'Отправка...' : 'Зарегистрироваться'}
            </button>
          </form>
          <p style={{ marginTop: 12 }} className="hint">
            Уже есть аккаунт? <Link to="/login">Войти</Link>
          </p>
        </div>
      </div>
    </div>
  );
}