import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import contractReducer from './slices/contractSlice';
import invoiceReducer from './slices/invoiceSlice';
import paymentReducer from './slices/paymentSlice';
import tenantPortalReducer from './slices/tenantPortalSlice';

export const store = configureStore({
  reducer: {
    contracts: contractReducer,
    invoices: invoiceReducer,
    payments: paymentReducer,
    tenantPortal: tenantPortalReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

