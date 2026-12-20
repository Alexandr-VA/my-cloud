import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as filesApi from '../api/files';

export const fetchFilesThunk = createAsyncThunk(
  'files/fetch',
  async (ownerId, { rejectWithValue }) => {
    try {
      const { data } = await filesApi.fetchFiles(ownerId);
      return data;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка загрузки' });
    }
  }
);

export const uploadFileThunk = createAsyncThunk(
  'files/upload',
  async ({ file, comment, ownerId }, { rejectWithValue }) => {
    try {
      const { data } = await filesApi.uploadFile(file, comment, ownerId);
      return data;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка загрузки файла' });
    }
  }
);

export const deleteFileThunk = createAsyncThunk(
  'files/delete',
  async (id, { rejectWithValue }) => {
    try {
      await filesApi.deleteFile(id);
      return id;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка удаления' });
    }
  }
);

export const updateFileThunk = createAsyncThunk(
  'files/update',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const { data: updated } = await filesApi.updateFile(id, data);
      return updated;
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка обновления' });
    }
  }
);

export const getPublicLinkThunk = createAsyncThunk(
  'files/getLink',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await filesApi.getPublicLink(id);
      return { id, ...data };
    } catch (e) {
      return rejectWithValue(e.response?.data || { detail: 'Ошибка' });
    }
  }
);

const filesSlice = createSlice({
  name: 'files',
  initialState: { list: [], status: 'idle', error: null, ownerId: null },
  reducers: {
    setOwnerId(state, action) {
      state.ownerId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFilesThunk.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchFilesThunk.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.list = action.payload;
      })
      .addCase(fetchFilesThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(uploadFileThunk.fulfilled, (state, action) => {
        state.list.unshift(action.payload);
      })
      .addCase(deleteFileThunk.fulfilled, (state, action) => {
        state.list = state.list.filter((f) => f.id !== action.payload);
      })
      .addCase(updateFileThunk.fulfilled, (state, action) => {
        const idx = state.list.findIndex((f) => f.id === action.payload.id);
        if (idx !== -1) state.list[idx] = action.payload;
      });
  },
});

export const { setOwnerId } = filesSlice.actions;
export default filesSlice.reducer;