// src/components/ReduxProvider.js
'use client';

import { Provider } from 'react-redux';
import { store } from '@/store/store';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function ReduxProvider({ children }) {
  return <Provider store={store}><ToastContainer/>{children}</Provider>;
}