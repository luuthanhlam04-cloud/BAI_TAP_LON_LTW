import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { paymentService } from '../../services/paymentService';
import type { PaginationMeta } from '../../types/api';
import type {
  CreatePaymentPayload,
  Payment,
  PaymentListQuery,
} from '../../types/payment';
import { getApiErrorMessage } from '../../utils/format';

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface PaymentState {
  items: Payment[];
  meta: PaginationMeta;
  selectedPayment: Payment | null;
  listStatus: AsyncStatus;
  detailStatus: AsyncStatus;
  mutationStatus: AsyncStatus;
  error: string | null;
}

const initialState: PaymentState = {
  items: [],
  meta: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
  selectedPayment: null,
  listStatus: 'idle',
  detailStatus: 'idle',
  mutationStatus: 'idle',
  error: null,
};

export const fetchPayments = createAsyncThunk(
  'payments/fetchList',
  async (query: PaymentListQuery = {}, { rejectWithValue }) => {
    try {
      return await paymentService.getPayments(query);
    } catch (err) {
      return rejectWithValue(
        getApiErrorMessage(err, 'Không thể tải lịch sử thanh toán.')
      );
    }
  }
);

export const fetchPaymentById = createAsyncThunk(
  'payments/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      return await paymentService.getPaymentById(id);
    } catch (err) {
      return rejectWithValue(
        getApiErrorMessage(err, 'Không thể tải chi tiết thanh toán.')
      );
    }
  }
);

export const recordPaymentThunk = createAsyncThunk(
  'payments/record',
  async (
    { invoiceId, payload }: { invoiceId: string; payload: CreatePaymentPayload },
    { rejectWithValue }
  ) => {
    try {
      return await paymentService.recordPayment(invoiceId, payload);
    } catch (err) {
      return rejectWithValue(
        getApiErrorMessage(err, 'Không thể ghi nhận thanh toán.')
      );
    }
  }
);

const paymentSlice = createSlice({
  name: 'payments',
  initialState,
  reducers: {
    clearPaymentError(state) {
      state.error = null;
    },
    clearSelectedPayment(state) {
      state.selectedPayment = null;
      state.detailStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPayments.pending, (state) => {
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchPayments.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.items = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(fetchPayments.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = (action.payload as string) ?? 'Lỗi tải thanh toán';
      })
      .addCase(fetchPaymentById.pending, (state) => {
        state.detailStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchPaymentById.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded';
        state.selectedPayment = action.payload;
      })
      .addCase(fetchPaymentById.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.error = (action.payload as string) ?? 'Lỗi tải chi tiết thanh toán';
      })
      .addCase(recordPaymentThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(recordPaymentThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.items = [action.payload, ...state.items];
      })
      .addCase(recordPaymentThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = (action.payload as string) ?? 'Lỗi ghi nhận thanh toán';
      });
  },
});

export const { clearPaymentError, clearSelectedPayment } = paymentSlice.actions;
export default paymentSlice.reducer;
