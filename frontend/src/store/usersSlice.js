import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as usersApi from '../api/users';

export const fetchUsersThunk = createAsyncThunk(
  'users/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await usersApi.fetchUsers();
      return data;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка загрузки' });
    }
  }
);

export const deleteUserThunk = createAsyncThunk(
  'users/delete',
  async (id, { rejectWithValue }) => {
    try {
      await usersApi.deleteUser(id);
      return id;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка удаления' });
    }
  }
);

export const toggleAdminThunk = createAsyncThunk(
  'users/toggleAdmin',
  async ({ id, is_admin }, { rejectWithValue }) => {
    try {
      const { data } = await usersApi.updateUser(id, { is_admin });
      return data;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка обновления' });
    }
  }
);

const usersSlice = createSlice({
  name: 'users',
  initialState: { list: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsersThunk.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchUsersThunk.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.list = action.payload;
      })
      .addCase(fetchUsersThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(deleteUserThunk.fulfilled, (state, action) => {
        state.list = state.list.filter((u) => u.id !== action.payload);
      })
      .addCase(toggleAdminThunk.fulfilled, (state, action) => {
        const idx = state.list.findIndex((u) => u.id === action.payload.id);
        if (idx !== -1) state.list[idx] = action.payload;
      });
  },
});

export default usersSlice.reducer;