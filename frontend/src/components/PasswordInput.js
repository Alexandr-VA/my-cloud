import React, { useState } from 'react';

export default function PasswordInput({ name, value, onChange, ...props }) {
  const [show, setShow] = useState(false);

  return (
    <div style={{ position: 'relative', display: 'block', width: '100%' }}>
      <input
        type={show ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        {...props}
        style={{
          display: 'block',
          width: '100%',
          height: '40px',
          padding: '0 40px 0 12px', // 40px справа — место для иконки
          border: '1px solid #dfe6e9',
          borderRadius: '4px',
          fontSize: '14px',
          fontFamily: 'inherit',
          boxSizing: 'border-box',
          backgroundColor: '#fff',
        }}
      />
      {/* Используем span вместо button, чтобы глобальный CSS формы не растягивал его */}
      <span
        onClick={() => setShow(!show)}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '40px',
          height: '40px',
          background: 'transparent',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '18px',
          zIndex: 5,
        }}
        title={show ? 'Скрыть пароль' : 'Показать пароль'}
      >
        {show ? '🙈' : '👁️'}
      </span>
    </div>
  );
}