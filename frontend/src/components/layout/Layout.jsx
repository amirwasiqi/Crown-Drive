import { Box } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import useLenis from '../../hooks/useLenis';
import { FadeIn } from '../reactbits';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function Layout() {
  useLenis(true);
  const location = useLocation();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <Box component="main" sx={{ flex: 1 }}>
        <FadeIn key={location.pathname} y={0} sx={{ minHeight: '40vh' }}>
          <Outlet />
        </FadeIn>
      </Box>
      <Footer />
      <CartDrawer />
    </Box>
  );
}
