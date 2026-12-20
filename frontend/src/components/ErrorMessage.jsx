import React from 'react';

const FIELD_LABELS = {
  username: 'Логин',
  email: 'Email',
  password: 'Пароль',
  full_name: 'Полное имя',
  non_field_errors: '',
};

function stripTrailingDot(text) {
  return text.replace(/\.\s*$/, '');
}

function formatError(err) {
  if (!err) return null;
  if (typeof err === 'string') return stripTrailingDot(err);

  if (err.detail) return stripTrailingDot(err.detail);
  if (err.errors) return formatError(err.errors);

  if (typeof err === 'object' && !Array.isArray(err)) {
    const parts = Object.entries(err).map(([field, msgs]) => {
      const raw = Array.isArray(msgs) ? msgs.join(', ') : String(msgs);
      const text = stripTrailingDot(raw);
      const label = FIELD_LABELS[field] ?? field;
      return label ? `${label}: ${text}` : text;
    });
    if (parts.length) return parts.join('; ');
  }

  if (Array.isArray(err)) {
    return err.map(stripTrailingDot).join('; ');
  }

  return 'Произошла ошибка';
}

export default function ErrorMessage({ error }) {
  const text = formatError(error);
  if (!text) return null;
  return <div className="error">{text}</div>;
}