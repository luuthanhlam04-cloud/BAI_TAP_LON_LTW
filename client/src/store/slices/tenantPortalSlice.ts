import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { tenantInvoiceService } from '../../services/tenantInvoiceService';
import type { PaginationMeta } from '../../types/api';
import type { Contract, ContractStatus } from '../../types/contract';
import type { Invoice, TenantInvoiceListQuery } from '../../types/invoice';
import { getApiErrorMessage } from '../../utils/format';
import { computeIsOverdue } from '../../utils/invoice';

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface TenantUnpaidSummary {
  unpaidCount: number;
  overdueCount: number;
  totalUnpaidAmount: number;
}

export interface TenantPortalState {
  contracts: Contract[];
  contractsMeta: PaginationMeta;
  contractsStatus: AsyncStatus;
  contractsError: string | null;
  invoices: Invoice[];
  invoicesMeta: PaginationMeta;
  invoicesStatus: AsyncStatus;
  invoicesError: string | null;
  unpaidSummary: TenantUnpaidSummary;
  unpaidSummaryStatus: AsyncStatus;
  unpaidSummaryError: string | null;
  selectedInvoice: Invoice | null;
  invoiceDetailStatus: AsyncStatus;
  invoiceDetailError: string | null;
}

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

const DEFAULT_UNPAID_SUMMARY: TenantUnpaidSummary = {
  unpaidCount: 0,
  overdueCount: 0,
  totalUnpaidAmount: 0,
};

const initialState: TenantPortalState = {
  contracts: [],
  contractsMeta: DEFAULT_META,
  contractsStatus: 'idle',
  contractsError: null,
  invoices: [],
  invoicesMeta: DEFAULT_META,
  invoicesStatus: 'idle',
  invoicesError: null,
  unpaidSummary: DEFAULT_UNPAID_SUMMARY,
  unpaidSummaryStatus: 'idle',
  unpaidSummaryError: null,
  selectedInvoice: null,
  invoiceDetailStatus: 'idle',
  invoiceDetailError: null,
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

export const fetchTenantUnpaidSummary = createAsyncThunk(
  'tenantPortal/fetchUnpaidSummary',
  async (_, { rejectWithValue }): Promise<TenantUnpaidSummary | ReturnType<typeof rejectWithValue>> => {
    try {
      const unpaidInvoices = await tenantInvoiceService.getTenantAllUnpaidInvoices();
      const overdueCount = unpaidInvoices.filter((inv) =>
        computeIsOverdue(inv.status, inv.dueDate, inv.isOverdue)
      ).length;
      const totalUnpaidAmount = unpaidInvoices.reduce(
        (sum, inv) => sum + inv.totalAmount,
        0
      );

      return {
        unpaidCount: unpaidInvoices.length,
        overdueCount,
        totalUnpaidAmount,
      };
    } catch (err) {
      return rejectWithValue(
        getApiErrorMessage(err, 'Không thể tải thống kê hóa đơn chưa thanh toán.')
      );
    }
  }
);

const tenantPortalSlice = createSlice({
  name: 'tenantPortal',
  initialState,
  reducers: {
    clearTenantPortalError(state) {
      state.contractsError = null;
      state.invoicesError = null;
      state.unpaidSummaryError = null;
      state.invoiceDetailError = null;
    },
    clearSelectedTenantInvoice(state) {
      state.selectedInvoice = null;
      state.invoiceDetailStatus = 'idle';
      state.invoiceDetailError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTenantContracts.pending, (state) => {
        state.contractsStatus = 'loading';
        state.contractsError = null;
      })
      .addCase(fetchTenantContracts.fulfilled, (state, action) => {
        state.contractsStatus = 'succeeded';
        state.contracts = action.payload.items;
        state.contractsMeta = action.payload.meta;
      })
      .addCase(fetchTenantContracts.rejected, (state, action) => {
        state.contractsStatus = 'failed';
        state.contractsError = (action.payload as string) ?? 'Lỗi tải hợp đồng';
      })
      .addCase(fetchTenantInvoices.pending, (state) => {
        state.invoicesStatus = 'loading';
        state.invoicesError = null;
      })
      .addCase(fetchTenantInvoices.fulfilled, (state, action) => {
        state.invoicesStatus = 'succeeded';
        state.invoices = action.payload.items;
        state.invoicesMeta = action.payload.meta;
      })
      .addCase(fetchTenantInvoices.rejected, (state, action) => {
        state.invoicesStatus = 'failed';
        state.invoicesError = (action.payload as string) ?? 'Lỗi tải hóa đơn';
      })
      .addCase(fetchTenantUnpaidSummary.pending, (state) => {
        state.unpaidSummaryStatus = 'loading';
        state.unpaidSummaryError = null;
      })
      .addCase(fetchTenantUnpaidSummary.fulfilled, (state, action) => {
        state.unpaidSummaryStatus = 'succeeded';
        state.unpaidSummary = action.payload as TenantUnpaidSummary;
      })
      .addCase(fetchTenantUnpaidSummary.rejected, (state, action) => {
        state.unpaidSummaryStatus = 'failed';
        state.unpaidSummaryError =
          (action.payload as string) ?? 'Lỗi tải thống kê hóa đơn chưa thanh toán';
      })
      .addCase(fetchTenantInvoiceById.pending, (state) => {
        state.invoiceDetailStatus = 'loading';
        state.invoiceDetailError = null;
      })
      .addCase(fetchTenantInvoiceById.fulfilled, (state, action) => {
        state.invoiceDetailStatus = 'succeeded';
        state.selectedInvoice = action.payload;
      })
      .addCase(fetchTenantInvoiceById.rejected, (state, action) => {
        state.invoiceDetailStatus = 'failed';
        state.invoiceDetailError =
          (action.payload as string) ?? 'Lỗi tải chi tiết hóa đơn';
      });
  },
});

export const { clearTenantPortalError, clearSelectedTenantInvoice } =
  tenantPortalSlice.actions;
export default tenantPortalSlice.reducer;
