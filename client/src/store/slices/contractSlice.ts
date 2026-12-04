import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { contractService } from '../../services/contractService';
import type { PaginationMeta } from '../../types/api';
import type {
  Contract,
  ContractListQuery,
  CreateContractPayload,
  EndContractPayload,
} from '../../types/contract';
import { getApiErrorMessage } from '../../utils/format';

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface ContractState {
  items: Contract[];
  meta: PaginationMeta;
  selectedContract: Contract | null;
  listStatus: AsyncStatus;
  detailStatus: AsyncStatus;
  mutationStatus: AsyncStatus;
  error: string | null;
}

const initialState: ContractState = {
  items: [],
  meta: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
  selectedContract: null,
  listStatus: 'idle',
  detailStatus: 'idle',
  mutationStatus: 'idle',
  error: null,
};

export const fetchContracts = createAsyncThunk(
  'contracts/fetchList',
  async (query: ContractListQuery, { rejectWithValue }) => {
    try {
      return await contractService.getContracts(query);
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err, 'Không thể tải danh sách hợp đồng.'));
    }
  }
);

export const fetchContractById = createAsyncThunk(
  'contracts/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      return await contractService.getContractById(id);
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err, 'Không thể tải chi tiết hợp đồng.'));
    }
  }
);

export const createContractThunk = createAsyncThunk(
  'contracts/create',
  async (payload: CreateContractPayload, { rejectWithValue }) => {
    try {
      return await contractService.createContract(payload);
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err, 'Không thể tạo hợp đồng mới.'));
    }
  }
);

export const endContractThunk = createAsyncThunk(
  'contracts/end',
  async (
    { id, payload }: { id: string; payload?: EndContractPayload },
    { rejectWithValue }
  ) => {
    try {
      return await contractService.endContract(id, payload);
    } catch (err) {
      return rejectWithValue(getApiErrorMessage(err, 'Không thể kết thúc hợp đồng.'));
    }
  }
);

const contractSlice = createSlice({
  name: 'contracts',
  initialState,
  reducers: {
    clearSelectedContract(state) {
      state.selectedContract = null;
      state.detailStatus = 'idle';
    },
    clearContractError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // List
    builder
      .addCase(fetchContracts.pending, (state) => {
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchContracts.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.items = action.payload.items;
        state.meta = action.payload.meta;
      })
      .addCase(fetchContracts.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.error = (action.payload as string) || 'Không thể tải danh sách hợp đồng.';
      });

    // Detail
    builder
      .addCase(fetchContractById.pending, (state) => {
        state.detailStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchContractById.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded';
        state.selectedContract = action.payload;
      })
      .addCase(fetchContractById.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.error = (action.payload as string) || 'Không thể tải chi tiết hợp đồng.';
      });

    // Create
    builder
      .addCase(createContractThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(createContractThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        // Không tự chèn thẳng vào state.items để tránh lệch pagination/bộ lọc status hiện tại
        state.selectedContract = action.payload;
      })
      .addCase(createContractThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = (action.payload as string) || 'Không thể tạo hợp đồng mới.';
      });

    // End
    builder
      .addCase(endContractThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(endContractThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item.id === updated.id ? updated : item
        );
        if (state.selectedContract?.id === updated.id) {
          state.selectedContract = updated;
        }
      })
      .addCase(endContractThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = (action.payload as string) || 'Không thể kết thúc hợp đồng.';
      });
  },
});

export const { clearSelectedContract, clearContractError } = contractSlice.actions;
export default contractSlice.reducer;
