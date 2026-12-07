import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import contractReducer from './slices/contractSlice';
<<<<<<< HEAD
import invoiceReducer from './slices/invoiceSlice';
=======
import paymentReducer from './slices/paymentSlice';
import tenantPortalReducer from './slices/tenantPortalSlice';
>>>>>>> f4efdc5 (feat: wire tenant portal & payment routes, reducers and align invoice model)

export const store = configureStore({
  reducer: {
    contracts: contractReducer,
<<<<<<< HEAD
    invoices: invoiceReducer,
=======
    payments: paymentReducer,
    tenantPortal: tenantPortalReducer,
>>>>>>> f4efdc5 (feat: wire tenant portal & payment routes, reducers and align invoice model)
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

