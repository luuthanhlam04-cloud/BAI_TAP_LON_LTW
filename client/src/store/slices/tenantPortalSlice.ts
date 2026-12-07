import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { tenantInvoiceService } from '../../services/tenantInvoiceService';
import type { PaginationMeta } from '../../types/api';
import type { Contract, ContractStatus } from '../../types/contract';
import type { Invoice, TenantInvoiceListQuery } from '../../types/invoice';
import { getApiErrorMessage } from '../../utils/format';

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface TenantPortalState {
  contracts: Contract[];
  contractsMeta: PaginationMeta;
  contractsStatus: AsyncStatus;
  invoices: Invoice[];
  invoicesMeta: PaginationMeta;
  invoicesStatus: AsyncStatus;
  selectedInvoice: Invoice | null;
  invoiceDetailStatus: AsyncStatus;
  error: string | null;
}

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

const initialState: TenantPortalState = {
  contracts: [],
  contractsMeta: DEFAULT_META,
  contractsStatus: 'idle',
  invoices: [],
  invoicesMeta: DEFAULT_META,
  invoicesStatus: 'idle',
  selectedInvoice: null,
  invoiceDetailStatus: 'idle',
  error: null,
};

export const fetchTenantContracts = createAsyncThunk(
  'tenantPortal/fetchContracts',
  async (
    query: { page?: number; limit?: number; status?: ContractStatus } = {},
    { rejectWithValue }
  ) => {
    try {
      return await tenantInvoiceService.getTenantContracts(query);
    } catch (err) {
      return rejectWithValue(
        getApiErrorMessage(err, 'Không thể tải danh sách hợp đồng của bạn.')
      );
    }
  }
);

export const fetchTenantInvoices = createAsyncThunk(
  'tenantPortal/fetchInvoices',
  async (query: TenantInvoiceListQuery = {}, { rejectWithValue }) => {
    try {
      return await tenantInvoiceService.getTenantInvoices(query);
    } catch (err) {
      return rejectWithValue(
        getApiErrorMessage(err, 'Không thể tải danh sách hóa đơn của bạn.')
      );
    }
  }
);

export const fetchTenantInvoiceById = createAsyncThunk(
  'tenantPortal/fetchInvoiceById',
  async (id: string, { rejectWithValue }) => {
    try {
      return await tenantInvoiceService.getTenantInvoiceById(id);
    } catch (err) {
      return rejectWithValue(
        getApiErrorMessage(err, 'Không thể tải chi tiết hóa đơn.')
      );
    }
  }
);

const tenantPortalSlice = createSlice({
  name: 'tenantPortal',
  initialState,
  reducers: {
    clearTenantPortalError(state) {
      state.error = null;
    },
    clearSelectedTenantInvoice(state) {
      state.selectedInvoice = null;
      state.invoiceDetailStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTenantContracts.pending, (state) => {
        state.contractsStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchTenantContracts.fulfilled, (state, action) => {
        state.contractsStatus = 'succeeded';
        state.contracts = action.payload.items;
        state.contractsMeta = action.payload.meta;
      })
      .addCase(fetchTenantContracts.rejected, (state, action) => {
        state.contractsStatus = 'failed';
        state.error = (action.payload as string) ?? 'Lỗi tải hợp đồng';
      })
      .addCase(fetchTenantInvoices.pending, (state) => {
        state.invoicesStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchTenantInvoices.fulfilled, (state, action) => {
        state.invoicesStatus = 'succeeded';
        state.invoices = action.payload.items;
        state.invoicesMeta = action.payload.meta;
      })
      .addCase(fetchTenantInvoices.rejected, (state, action) => {
        state.invoicesStatus = 'failed';
        state.error = (action.payload as string) ?? 'Lỗi tải hóa đơn';
      })
      .addCase(fetchTenantInvoiceById.pending, (state) => {
        state.invoiceDetailStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchTenantInvoiceById.fulfilled, (state, action) => {
        state.invoiceDetailStatus = 'succeeded';
        state.selectedInvoice = action.payload;
      })
      .addCase(fetchTenantInvoiceById.rejected, (state, action) => {
        state.invoiceDetailStatus = 'failed';
        state.error = (action.payload as string) ?? 'Lỗi tải chi tiết hóa đơn';
      });
  },
});

export const { clearTenantPortalError, clearSelectedTenantInvoice } =
  tenantPortalSlice.actions;
export default tenantPortalSlice.reducer;
