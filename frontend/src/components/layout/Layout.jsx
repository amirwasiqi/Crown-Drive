import { Box } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import useLenis from '../../hooks/useLenis';
import { useSettings } from '../../context/SettingsContext';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function Layout() {
  useLenis(true);
  const { settings } = useSettings();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      {settings.paymentsMode === 'test' && (
        <Box role="status" sx={{ bgcolor: '#251f11', color: 'primary.light', fontSize: 13, textAlign: 'center', px: 2, py: 1 }}>
          Test checkout only. Use test details. No real payments or bookings will be processed.
        </Box>
      )}
      <Box component="main" sx={{ flex: 1 }}>
        <Outlet />
      </Box>
      <Footer />
      <CartDrawer />
    </Box>
  );
}
