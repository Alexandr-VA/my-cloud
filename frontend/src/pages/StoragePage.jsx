import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchFilesThunk, uploadFileThunk, deleteFileThunk,
  updateFileThunk, getPublicLinkThunk, setOwnerId,
} from '../store/filesSlice';
import ErrorMessage from '../components/ErrorMessage';
import Toast from '../components/Toast';

export default function StoragePage() {
  const { userId } = useParams();
  const ownerId = userId ? parseInt(userId, 10) : null;
  const currentUser = useSelector((s) => s.auth.user);
  const { list, status, error } = useSelector((s) => s.files);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]); // Файлы для загрузки
  const [selectedIds, setSelectedIds] = useState([]);     // ID файлов в таблице для массовых действий
  const [toast, setToast] = useState(null);

  const [sortConfig, setSortConfig] = useState({ key: 'uploaded_at', direction: 'desc' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    dispatch(setOwnerId(ownerId));
    dispatch(fetchFilesThunk(ownerId));
    setSelectedIds([]); // Сбрасываем выбор при смене хранилища
  }, [dispatch, ownerId]);

  const onFileChange = (e) => {
    setSelectedFiles(Array.from(e.target.files));
  };

  const onUpload = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      showToast('Выберите хотя бы один файл', 'error');
      return;
    }
    setBusy(true);
    let successCount = 0;
    for (const file of selectedFiles) {
      const result = await dispatch(uploadFileThunk({ file, comment, ownerId }));
      if (uploadFileThunk.fulfilled.match(result)) successCount++;
    }
    setBusy(false);
    fileInputRef.current.value = '';
    setComment('');
    setSelectedFiles([]);
    if (successCount === selectedFiles.length) {
      showToast(`Успешно загружено файлов: ${successCount}`);
    } else {
      showToast(`Загружено ${successCount} из ${selectedFiles.length}`, 'error');
    }
  };

  // --- ЛОГИКА ВЫДЕЛЕНИЯ ---
  const toggleSelect = (id) => {
    setSelectedIds((prev) => 
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === sortedList.length) {
      setSelectedIds([]); // Снять выделение со всех
    } else {
      setSelectedIds(sortedList.map((f) => f.id)); // Выбрать все
    }
  };

  // --- МАССОВЫЕ ДЕЙСТВИЯ ---
  const handleBulkDownload = () => {
    if (selectedIds.length === 0) return;
    
    // По очереди скачиваем каждый выбранный файл
    selectedIds.forEach((id, index) => {
      setTimeout(() => {
        const file = list.find((f) => f.id === id);
        const url = `/api/files/${id}/download/`;
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', file ? file.original_name : 'file');
        document.body.appendChild(link);
        link.click();
        link.remove();
      }, index * 500); // Задержка в 500мс, чтобы браузер не заблокировал множественные скачивания
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Удалить выбранные файлы (${selectedIds.length} шт.)?`)) return;
    
    setBusy(true);
    for (const id of selectedIds) {
      await dispatch(deleteFileThunk(id));
    }
    setBusy(false);
    setSelectedIds([]);
    showToast(`Удалено файлов: ${selectedIds.length}`);
  };

  // --- ОСТАЛЬНЫЕ ДЕЙСТВИЯ ---
  const onDelete = (id) => {
    if (window.confirm('Удалить файл?')) {
      dispatch(deleteFileThunk(id));
      showToast('Файл удалён');
    }
  };

  const onRename = (file) => {
    const newName = window.prompt('Новое имя файла:', file.original_name);
    if (newName && newName !== file.original_name) {
      dispatch(updateFileThunk({ id: file.id, data: { original_name: newName } }));
      showToast('Файл переименован');
    }
  };

  const onEditComment = (file) => {
    const newComment = window.prompt('Комментарий:', file.comment);
    if (newComment !== null) {
      dispatch(updateFileThunk({ id: file.id, data: { comment: newComment } }));
      showToast('Комментарий обновлён');
    }
  };

  const onDownload = (file) => {
    const url = `/api/files/${file.id}/download/`;
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', file.original_name); 
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const onCopyLink = async (file) => {
    const result = await dispatch(getPublicLinkThunk(file.id));
    if (getPublicLinkThunk.fulfilled.match(result)) {
      const fullUrl = `${window.location.origin}${result.payload.special_link}`;
      try {
        await navigator.clipboard.writeText(fullUrl);
        showToast('Ссылка скопирована в буфер обмена');
      } catch (err) {
        const textArea = document.createElement('textarea');
        textArea.value = fullUrl;
        document.body.appendChild(textArea);
        textArea.select();
        try { document.execCommand('copy'); showToast('Ссылка скопирована'); } 
        catch (e) { showToast('Не удалось скопировать ссылку', 'error'); }
        document.body.removeChild(textArea);
      }
    }
  };

  // --- СОРТИРОВКА ---
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
  };

  const sortedList = useMemo(() => {
    const sortableItems = [...list];
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];
        if (sortConfig.key === 'type') {
          valA = getFileType(a.original_name);
          valB = getFileType(b.original_name);
        }
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [list, sortConfig]);

  const getSortIndicator = (key) => {
    if (sortConfig.key !== key) return '';
    return sortConfig.direction === 'asc' ? ' ▲' : ' ▼';
  };

  const isAdminViewingOther = currentUser.is_admin && ownerId && ownerId !== currentUser.id;

  return (
    <div className="page-bg bg-storage">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="container-wide">
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h1>
              {isAdminViewingOther ? 'Хранилище пользователя' : 'Моё хранилище'}
              {isAdminViewingOther && (
                <button className="btn btn-small btn-secondary" style={{ marginLeft: 12 }} onClick={() => navigate('/admin/users')}>
                  ← Назад
                </button>
              )}
            </h1>
          </div>

          <form onSubmit={onUpload} style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: 1, minWidth: 240, marginBottom: 0 }}>
              <label style={{ color: '#636e72', marginBottom: 8 }}>Файлы (можно несколько)</label>
              <div className="file-upload-wrapper">
                <input ref={fileInputRef} type="file" multiple onChange={onFileChange} />
                <div className="file-upload-label" title={selectedFiles.length > 0 ? selectedFiles.map(f => f.name).join(', ') : 'Выберите файлы'}>
                  {selectedFiles.length > 0 ? `Выбрано файлов: ${selectedFiles.length}` : 'Выберите файлы'}
                </div>
              </div>
            </div>
            <div className="form-group" style={{ flex: 2, minWidth: 240, marginBottom: 0 }}>
              <label style={{ color: '#636e72', marginBottom: 8 }}>Комментарий (ко всем)</label>
              <input value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
            <button className="btn" disabled={busy} style={{ height: 52 }}>
              {busy ? 'Загрузка...' : 'Загрузить'}
            </button>
          </form>

          <ErrorMessage error={error} />

          {status === 'loading' && <p>Загрузка...</p>}
          {status === 'succeeded' && list.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#636e72' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📁</div>
              <p>Файлов пока нет. Загрузите первый файл выше</p>
            </div>
          )}
          
          {list.length > 0 && (
            <>
              {/* Панель массовых действий появляется при выборе */}
              {selectedIds.length > 0 && (
                <div className="bulk-actions">
                  <span>Выбрано: {selectedIds.length}</span>
                  <button className="btn btn-small" onClick={handleBulkDownload}>
                    Скачать выбранные
                  </button>
                  <button className="btn btn-small btn-danger" onClick={handleBulkDelete}>
                    Удалить выбранные
                  </button>
                  <button className="btn btn-small btn-secondary" onClick={() => setSelectedIds([])}>
                    Отменить выбор
                  </button>
                </div>
              )}

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '40px', textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          className="custom-checkbox"
                          checked={selectedIds.length === sortedList.length && sortedList.length > 0}
                          onChange={toggleSelectAll}
                          title="Выбрать все"
                        />
                      </th>
                      <th className="sortable" onClick={() => requestSort('original_name')}>
                        Имя{getSortIndicator('original_name')}
                      </th>
                      <th>Комментарий</th>
                      <th className="sortable" onClick={() => requestSort('size')}>
                        Размер{getSortIndicator('size')}
                      </th>
                      <th className="sortable" onClick={() => requestSort('uploaded_at')}>
                        Загружен{getSortIndicator('uploaded_at')}
                      </th>
                      <th>Скачан</th>
                      <th className="sortable" onClick={() => requestSort('type')}>
                        Тип{getSortIndicator('type')}
                      </th>
                      <th>Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedList.map((f) => (
                      <tr key={f.id}>
                        <td style={{ textAlign: 'center' }}>
                          <input 
                            type="checkbox" 
                            className="custom-checkbox"
                            checked={selectedIds.includes(f.id)}
                            onChange={() => toggleSelect(f.id)}
                          />
                        </td>
                        <td>{fileIcon(f.original_name)} {f.original_name}</td>
                        <td>{f.comment || '—'}</td>
                        <td>{formatSize(f.size)}</td>
                        <td>{formatDate(f.uploaded_at)}</td>
                        <td>{f.last_downloaded_at ? formatDate(f.last_downloaded_at) : '—'}</td>
                        <td>{getFileType(f.original_name).toUpperCase()}</td>
                        <td>
                          <div className="actions">
                            <button className="btn btn-small btn-secondary" onClick={() => onDownload(f)}>Скачать</button>
                            <button className="btn btn-small btn-secondary" onClick={() => onRename(f)}>Переименовать</button>
                            <button className="btn btn-small btn-secondary" onClick={() => onEditComment(f)}>Комментарий</button>
                            <button className="btn btn-small btn-secondary" onClick={() => onCopyLink(f)}>Ссылка</button>
                            <button className="btn btn-small btn-danger" onClick={() => onDelete(f.id)}>Удалить</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function getFileType(name) {
  return (name.split('.').pop() || '').toLowerCase();
}

function fileIcon(name) {
  const ext = getFileType(name);
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return '🖼';
  if (['pdf'].includes(ext)) return '📄';
  if (['doc', 'docx'].includes(ext)) return '📝';
  if (['xls', 'xlsx'].includes(ext)) return '📊';
  if (['zip', 'rar', '7z'].includes(ext)) return '🗜';
  if (['mp3', 'wav'].includes(ext)) return '🎵';
  if (['mp4', 'avi', 'mkv'].includes(ext)) return '🎬';
  return '📎';
}

function formatSize(bytes) {
  const b = Number(bytes) || 0;
  if (b === 0) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  let i = 0; let v = b;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return v.toFixed(1) + ' ' + units[i];
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function truncateFileName(name, maxLength = 30) {
  if (name.length <= maxLength) return name;
  const extIndex = name.lastIndexOf('.');
  if (extIndex === -1) return name.slice(0, maxLength - 3) + '...';
  const ext = name.slice(extIndex);
  const base = name.slice(0, extIndex);
  const keepLength = maxLength - ext.length - 3;
  if (keepLength < 5) return name.slice(0, maxLength - 3) + '...';
  return base.slice(0, keepLength) + '...' + ext;
}