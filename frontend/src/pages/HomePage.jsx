import React from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function HomePage() {
  const user = useSelector((s) => s.auth.user);

  return (
    <div className="page-bg bg-home">
      <div className="container-narrow">
        <div className="glass-card" style={{ textAlign: 'center', marginTop: '10vh' }}>
          <h1 style={{ fontSize: 36, color: '#0984e3', marginBottom: 20 }}>
            My Cloud
          </h1>
          <p style={{ marginBottom: 24, fontSize: 18 }}>
            Надежное облачное хранилище для ваших файлов. Загружайте, скачивайте,
            переименовывайте и делитесь ссылками в один клик.
          </p>
          {!user && (
            <div className="actions" style={{ justifyContent: 'center' }}>
              <Link
                to="/register"
                className="btn"
                style={{ padding: '12px 24px', fontSize: 16 }}
              >
                Регистрация
              </Link>
              <Link
                to="/login"
                className="btn btn-secondary"
                style={{ padding: '12px 24px', fontSize: 16 }}
              >
                Вход
              </Link>
            </div>
          )}
          {user && (
            <Link
              to="/storage"
              className="btn"
              style={{ padding: '12px 24px', fontSize: 16 }}
            >
              Перейти в хранилище
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}