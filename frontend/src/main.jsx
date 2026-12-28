import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import App from './App';
import theme from './theme';
import './i18n';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <SettingsProvider>
          <AuthProvider>
            <CartProvider>
              <ToastProvider>
                <MotionConfig reducedMotion="user"><App /></MotionConfig>
              </ToastProvider>
            </CartProvider>
          </AuthProvider>
        </SettingsProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>,
);
