import { useMemo, useState } from 'react';
import {
  AppBar, Avatar, Box, Button, Divider, Drawer, IconButton, List, ListItemButton,
  ListItemIcon, ListItemText, Stack, Toolbar, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LogoutIcon from '@mui/icons-material/Logout';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../ui/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { initials } from '../../lib/format';

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: <DashboardOutlinedIcon />, end: true },
  { to: '/dashboard/reservations', label: 'Reservations', icon: <EventAvailableOutlinedIcon /> },
  { to: '/dashboard/orders', label: 'Shop orders', icon: <ShoppingBagOutlinedIcon /> },
  { to: '/dashboard/sales-orders', label: 'Vehicle orders', icon: <DirectionsCarOutlinedIcon /> },
  { to: '/dashboard/favorites', label: 'Favorites', icon: <FavoriteBorderIcon /> },
  { to: '/dashboard/driver', label: 'Driver profile', icon: <BadgeOutlinedIcon /> },
  { to: '/dashboard/notifications', label: 'Notifications', icon: <NotificationsNoneIcon /> },
  { to: '/dashboard/profile', label: 'Profile', icon: <PersonOutlineIcon /> },
  { to: '/dashboard/security', label: 'Security', icon: <ShieldOutlinedIcon /> },
];

function NavItems({ onNavigate }) {
  const { isStaff } = useAuth();
  return (
    <>
      <List sx={{ px: 1.2, py: 1 }}>
        {NAV.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            sx={{
              borderRadius: '8px', mb: 0.4, color: 'text.secondary',
              '& .MuiListItemIcon-root': { minWidth: 38, color: 'inherit' },
              '&.active': {
                color: 'gold',
                background: 'linear-gradient(90deg, rgba(200,162,74,0.15), rgba(200,162,74,0.02))',
                borderLeft: '2px solid #C8A24A',
              },
              '&:hover': { background: 'rgba(200,162,74,0.07)', color: 'cream' },
            }}
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13.5, fontWeight: 500 }} />
          </ListItemButton>
        ))}
      </List>
      {isStaff && (
        <>
          <Divider sx={{ mx: 2, my: 1, borderColor: 'rgba(200,162,74,0.12)' }} />
          <List sx={{ px: 1.2 }}>
            <ListItemButton
              component={NavLink}
              to="/admin"
              onClick={onNavigate}
              sx={{
                borderRadius: '8px', color: '#E6CD8A',
                '& .MuiListItemIcon-root': { minWidth: 38, color: 'inherit' },
                '&:hover': { background: 'rgba(200,162,74,0.12)' },
              }}
            >
              <ListItemIcon><AdminPanelSettingsIcon /></ListItemIcon>
              <ListItemText primary="Management" primaryTypographyProps={{ fontSize: 13.5, fontWeight: 600 }} />
            </ListItemButton>
          </List>
        </>
      )}
    </>
  );
}

function SidebarFooter() {
  return (
    <Box sx={{ p: 2, mt: 'auto' }}>
      <Box sx={{ p: 2, borderRadius: '10px', border: '1px solid rgba(200,162,74,0.14)', background: 'rgba(200,162,74,0.04)' }}>
        <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Concierge</Typography>
        <Typography sx={{ fontSize: 12.5, color: 'cream', mt: 0.6, lineHeight: 1.6 }}>
          Need a hand? Our team replies within one business day.
        </Typography>
        <Button component={NavLink} to="/contact" size="small" variant="outlined" fullWidth sx={{ mt: 1.4, fontSize: 11.5 }}>
          Contact support
        </Button>
      </Box>
    </Box>
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('lg'));
  const [open, setOpen] = useState(false);

  const current = useMemo(() => {
    const exact = NAV.find((n) => n.to === location.pathname);
    if (exact) return exact.label;
    const partial = NAV.find((n) => n.to !== '/dashboard' && location.pathname.startsWith(n.to));
    return partial?.label || 'Dashboard';
  }, [location.pathname]);

  const signOut = async () => {
    await logout();
    toast.success('Signed out — see you soon');
    navigate('/');
  };

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#0a0a0a' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2.4, py: 2.2 }}>
        <Logo size="sm" />
        {!desktop && <IconButton onClick={() => setOpen(false)} size="small"><CloseIcon fontSize="small" /></IconButton>}
      </Stack>
      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)' }} />
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        <Box sx={{ px: 2.4, pt: 2.4, pb: 1 }}>
          <Stack direction="row" spacing={1.4} alignItems="center">
            <Avatar sx={{ width: 36, height: 36, bgcolor: 'rgba(200,162,74,0.18)', color: '#E6CD8A', fontSize: 13, fontWeight: 700 }}>
              {initials(user?.full_name)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }}>{user?.full_name}</Typography>
              <Typography noWrap sx={{ fontSize: 10.5, color: 'text.secondary' }}>{user?.email}</Typography>
            </Box>
          </Stack>
        </Box>
        <NavItems onNavigate={() => setOpen(false)} />
      </Box>
      <SidebarFooter />
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: '#070707' }}>
      {desktop ? (
        <Box sx={{ width: 272, flexShrink: 0, borderRight: '1px solid rgba(200,162,74,0.12)', position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' }}>
          {drawer}
        </Box>
      ) : (
        <Drawer open={open} onClose={() => setOpen(false)} PaperProps={{ sx: { width: 280, bgcolor: '#0a0a0a' } }}>
          {drawer}
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(14px)', borderBottom: '1px solid rgba(200,162,74,0.12)', color: 'cream' }}>
          <Toolbar sx={{ minHeight: { xs: 60, md: 66 }, gap: 1.4 }}>
            {!desktop && (
              <IconButton edge="start" onClick={() => setOpen(true)} size="small" sx={{ color: 'gold' }}>
                <MenuIcon />
              </IconButton>
            )}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 10, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'text.secondary' }}>My Crown Drive</Typography>
              <Typography noWrap sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 21, lineHeight: 1.2 }}>{current}</Typography>
            </Box>
            <Tooltip title="Back to website">
              <IconButton component={NavLink} to="/" size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'gold' } }}>
                <ArrowBackIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Sign out">
              <IconButton onClick={signOut} size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'gold' } }}>
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title={user?.full_name || 'Profile'}>
              <Avatar
                component={NavLink}
                to="/dashboard/profile"
                sx={{ width: 32, height: 32, bgcolor: 'rgba(200,162,74,0.18)', color: '#E6CD8A', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
              >
                {initials(user?.full_name)}
              </Avatar>
            </Tooltip>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1, px: { xs: 2, sm: 3, md: 4, xl: 5 }, py: { xs: 3, md: 4 }, maxWidth: 1440, width: '100%', mx: 'auto' }}>
          <Outlet />
        </Box>

        <Box sx={{ px: { xs: 2, sm: 3, md: 4 }, py: 2.4, borderTop: '1px solid rgba(200,162,74,0.1)' }}>
          <Typography sx={{ fontSize: 11, color: 'text.secondary', textAlign: 'center' }}>
            Crown Drive member workspace · Need help? <Box component={NavLink} to="/contact" sx={{ color: 'gold' }}>Contact concierge</Box>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
