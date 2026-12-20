import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logoutThunk } from '../store/authSlice';

export default function Navbar() {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logoutThunk());
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">My Cloud</Link>
      <div className="links">
        {user ? (
          <>
            <Link to="/storage">Хранилище</Link>
            {user.is_admin && <Link to="/admin/users">Пользователи</Link>}
            <span className="hint" style={{ color: '#dfe6e9' }}>{user.username}</span>
            <button onClick={handleLogout}>Выход</button>
          </>
        ) : (
          <>
            <Link to="/login">Вход</Link>
            <Link to="/register">Регистрация</Link>
          </>
        )}
      </div>
    </nav>
  );
}