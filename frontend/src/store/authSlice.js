import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as authApi from '../api/auth';

export const loginThunk = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await authApi.login(credentials);
      return data.user;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка входа' });
    }
  }
);

export const logoutThunk = createAsyncThunk('auth/logout', async () => {
  try {
    await authApi.logout();
  } catch (e) {
    // Если сервер вернул ошибку (например, 403 — сессии уже нет),
    // всё равно завершаем thunk успешно, чтобы сбросить состояние на клиенте.
  }
});

const stored = localStorage.getItem('auth_user');

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: stored ? JSON.parse(stored) : null,
    status: 'idle',
    error: null,
  },
  reducers: {
    clearError(state) {
      state.error = null;
    },
    forceLogout(state) {
      state.user = null;
      state.status = 'idle';
      state.error = null;
      localStorage.removeItem('auth_user');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload;
        localStorage.setItem('auth_user', JSON.stringify(action.payload));
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null;
        state.status = 'idle';
        state.error = null;
        localStorage.removeItem('auth_user');
      })
      .addCase(logoutThunk.rejected, (state) => {
        // На всякий случай: даже при ошибке сбрасываем состояние
        state.user = null;
        state.status = 'idle';
        state.error = null;
        localStorage.removeItem('auth_user');
      });
  },
});

export const { clearError, forceLogout } = authSlice.actions;
export default authSlice.reducer;