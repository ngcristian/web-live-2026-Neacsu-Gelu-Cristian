import {
  createAsyncThunk,
  createEntityAdapter,
  createSlice,
} from "@reduxjs/toolkit";

const REFRESH_ERROR_MESSAGE = "Notificările nu au putut fi reîmprospătate";
const MARK_ERROR_MESSAGE = "Notificarea nu a putut fi marcată drept citită";
const DEFAULT_MARK_STATUS = Object.freeze({ status: "idle", error: null });

export const notificationsAdapter = createEntityAdapter({
  selectId: (notification) => String(notification.id),
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt),
});

function createInitialState() {
  return notificationsAdapter.getInitialState({
    refreshStatus: "idle",
    refreshError: null,
    refreshRequestId: null,
    markById: {},
  });
}

export const refreshNotifications = createAsyncThunk(
  "notifications/refresh",
  async (_arg, { extra, rejectWithValue }) => {
    try {
      return await extra.notificationsApi.list();
    } catch {
      return rejectWithValue(REFRESH_ERROR_MESSAGE);
    }
  }
);

export const markNotificationRead = createAsyncThunk(
  "notifications/markRead",
  async (id, { extra, rejectWithValue }) => {
    try {
      return await extra.notificationsApi.markRead(id);
    } catch {
      return rejectWithValue(MARK_ERROR_MESSAGE);
    }
  }
);

const notificationsSlice = createSlice({
  name: "notifications",
  initialState: createInitialState(),
  reducers: {
    resetNotifications: () => createInitialState(),
  },
  extraReducers: (builder) => {
    builder
      .addCase(refreshNotifications.pending, (state, action) => {
        state.refreshStatus = "loading";
        state.refreshError = null;
        state.refreshRequestId = action.meta.requestId;
      })
      .addCase(refreshNotifications.fulfilled, (state, action) => {
        if (state.refreshRequestId !== action.meta.requestId) {
          return;
        }
        notificationsAdapter.setAll(state, action.payload);
        state.refreshStatus = "succeeded";
        state.refreshError = null;
      })
      .addCase(refreshNotifications.rejected, (state, action) => {
        if (state.refreshRequestId !== action.meta.requestId) {
          return;
        }
        state.refreshStatus = "failed";
        state.refreshError = action.payload ?? REFRESH_ERROR_MESSAGE;
      })
      .addCase(markNotificationRead.pending, (state, action) => {
        const id = String(action.meta.arg);
        state.markById[id] = { status: "loading", error: null };
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const id = String(action.meta.arg);
        notificationsAdapter.upsertOne(state, action.payload);
        state.markById[id] = { status: "succeeded", error: null };
      })
      .addCase(markNotificationRead.rejected, (state, action) => {
        const id = String(action.meta.arg);
        state.markById[id] = {
          status: "failed",
          error: action.payload ?? MARK_ERROR_MESSAGE,
        };
      });
  },
});

export const { resetNotifications } = notificationsSlice.actions;
export const notificationsReducer = notificationsSlice.reducer;

const adapterSelectors = notificationsAdapter.getSelectors(
  (state) => state.notifications
);

export const selectNotifications = (state) => adapterSelectors.selectAll(state);
export const selectNotificationById = (state, id) =>
  adapterSelectors.selectById(state, String(id));
export const selectUnreadCount = (state) =>
  selectNotifications(state).filter((item) => !item.read).length;
export const selectRefreshStatus = (state) => state.notifications.refreshStatus;
export const selectRefreshError = (state) => state.notifications.refreshError;
export const selectMarkStatus = (state, id) =>
  state.notifications.markById[String(id)] ?? DEFAULT_MARK_STATUS;