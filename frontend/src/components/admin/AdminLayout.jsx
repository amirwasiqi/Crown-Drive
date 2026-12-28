import { useMemo, useState } from 'react';
import {
  AppBar, Avatar, Box, Button, Chip, Divider, Drawer, IconButton, List, ListItemButton,
  ListItemIcon, ListItemText, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography,
  useMediaQuery, useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import MarkunreadMailboxOutlinedIcon from '@mui/icons-material/MarkunreadMailboxOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import ContactMailOutlinedIcon from '@mui/icons-material/ContactMailOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../ui/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { initials } from '../../lib/format';

const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { to: '/admin', label: 'Overview', icon: <DashboardOutlinedIcon />, exact: true, permission: 'reports:read' },
      { to: '/admin/reservations', label: 'Reservations', icon: <EventAvailableOutlinedIcon />, permission: 'reservations:read' },
      { to: '/admin/drivers', label: 'Driver verification', icon: <BadgeOutlinedIcon />, permission: 'drivers:verify' },
    ],
  },
  {
    label: 'Fleet',
    items: [
      { to: '/admin/vehicles', label: 'Vehicles', icon: <DirectionsCarOutlinedIcon />, permission: 'vehicles:read' },
      { to: '/admin/transfers', label: 'Transfers & yard', icon: <SwapHorizOutlinedIcon />, permission: 'fleet:manage' },
      { to: '/admin/branches', label: 'Branches', icon: <StorefrontOutlinedIcon />, permission: 'branches:read' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/admin/sales/listings', label: 'Listings', icon: <SellOutlinedIcon />, permission: 'sales:read' },
      { to: '/admin/sales/enquiries', label: 'Enquiries', icon: <MarkunreadMailboxOutlinedIcon />, permission: 'sales:read' },
      { to: '/admin/sales/orders', label: 'Vehicle orders', icon: <DirectionsCarOutlinedIcon />, permission: 'sales:read' },
    ],
  },
  {
    label: 'Commerce',
    items: [
      { to: '/admin/products', label: 'Products', icon: <Inventory2OutlinedIcon />, permission: 'products:read' },
      { to: '/admin/categories', label: 'Categories', icon: <CategoryOutlinedIcon />, permission: 'products:read' },
      { to: '/admin/coupons', label: 'Coupons', icon: <LocalOfferOutlinedIcon />, permission: 'coupons:manage' },
      { to: '/admin/orders', label: 'Shop orders', icon: <ShoppingBagOutlinedIcon />, permission: 'orders:read' },
      { to: '/admin/payments', label: 'Payments', icon: <PaymentsOutlinedIcon />, permission: 'payments:read' },
    ],
  },
  {
    label: 'People & access',
    items: [
      { to: '/admin/users', label: 'Users', icon: <PeopleAltOutlinedIcon />, permission: 'users:read' },
      { to: '/admin/roles', label: 'Roles & permissions', icon: <AdminPanelSettingsOutlinedIcon />, permission: 'roles:manage' },
      { to: '/admin/contact', label: 'Contact inbox', icon: <ContactMailOutlinedIcon />, permission: 'contact:read' },
      { to: '/admin/broadcast', label: 'Broadcast', icon: <CampaignOutlinedIcon />, permission: 'notifications:manage' },
    ],
  },
  {
    label: 'Platform',
    items: [
      { to: '/admin/reports', label: 'Reports', icon: <AssessmentOutlinedIcon />, permission: 'finance:read' },
      { to: '/admin/audit', label: 'Audit log', icon: <HistoryOutlinedIcon />, permission: 'audit:read' },
      { to: '/admin/settings', label: 'Settings', icon: <SettingsOutlinedIcon />, permission: 'settings:manage' },
      { to: '/admin/system', label: 'System health', icon: <MonitorHeartOutlinedIcon />, permission: 'system:read' },
    ],
  },
];

function LogoBlock() {
  return (
    <Box sx={{ px: 2.4, py: 2.2 }}>
      <Logo size="sm" />
      <Chip
        size="small" label="Management" sx={{
          mt: 1.2, height: 20, fontSize: 9.5, letterSpacing: '0.16em', textTransform: 'uppercase',
          bgcolor: 'rgba(200,162,74,0.12)', color: '#E6CD8A', border: '1px solid rgba(200,162,74,0.25)',
        }}
      />
    </Box>
  );
}

export default function AdminLayout() {
  const { user, logout, can, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('xl'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchor, setAnchor] = useState(null);

  const groups = useMemo(
    () => NAV_GROUPS
      .map((g) => ({ ...g, items: g.items.filter((i) => can(i.permission)) }))
      .filter((g) => g.items.length),
    [can, user],
  );

  const allItems = groups.flatMap((g) => g.items);
  const current = useMemo(() => {
    const exact = allItems.find((i) => i.to === location.pathname);
    if (exact) return exact.label;
    const partial = allItems
      .filter((i) => i.to !== '/admin' && location.pathname.startsWith(i.to))
      .sort((a, b) => b.to.length - a.to.length)[0];
    return partial?.label || 'Management';
  }, [allItems, location.pathname]);

  const signOut = async () => {
    setAnchor(null);
    await logout();
    toast.success('Signed out');
    navigate('/');
  };

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#0a0a0a' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <LogoBlock />
        {!desktop && (
          <IconButton size="small" onClick={() => setMobileOpen(false)} sx={{ mr: 1.4, color: 'text.secondary' }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>
      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)' }} />
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        {groups.map((group) => (
          <Box key={group.label} sx={{ mb: 1.2 }}>
            <Typography sx={{ px: 3, pt: 1.4, pb: 0.6, fontSize: 9.5, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'text.secondary' }}>
              {group.label}
            </Typography>
            <List sx={{ px: 1.2, py: 0 }}>
              {group.items.map((item) => (
                <ListItemButton
                  key={item.to}
                  component={NavLink}
                  to={item.to}
                  end={item.exact}
                  onClick={() => setMobileOpen(false)}
                  sx={{
                    borderRadius: '8px', mb: 0.2, py: 0.85, color: 'text.secondary',
                    '& .MuiListItemIcon-root': { minWidth: 34, color: 'inherit' },
                    '& .MuiListItemText-primary': { fontSize: 13, fontWeight: 500 },
                    '&.active': {
                      color: 'gold',
                      background: 'linear-gradient(90deg, rgba(200,162,74,0.15), rgba(200,162,74,0.02))',
                      borderLeft: '2px solid #C8A24A',
                    },
                    '&:hover': { background: 'rgba(200,162,74,0.07)', color: 'cream' },
                  }}
                >
                  <ListItemIcon>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.label} />
                </ListItemButton>
              ))}
            </List>
          </Box>
        ))}
      </Box>
      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)' }} />
      <Stack spacing={0.6} sx={{ p: 1.4 }}>
        <Button
          component={NavLink} to="/dashboard" size="small" variant="text"
          startIcon={<OpenInNewIcon sx={{ fontSize: 15 }} />} onClick={() => setMobileOpen(false)}
          sx={{ justifyContent: 'flex-start', fontSize: 12, color: 'text.secondary' }}
        >
          My member dashboard
        </Button>
        <Button
          component={NavLink} to="/" size="small" variant="text"
          startIcon={<StorefrontOutlinedIcon sx={{ fontSize: 15 }} />} onClick={() => setMobileOpen(false)}
          sx={{ justifyContent: 'flex-start', fontSize: 12, color: 'text.secondary' }}
        >
          Return to website
        </Button>
      </Stack>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: '#070707' }}>
      {desktop ? (
        <Box sx={{ width: 274, flexShrink: 0, borderRight: '1px solid rgba(200,162,74,0.12)', position: 'sticky', top: 0, height: '100vh' }}>
          {drawer}
        </Box>
      ) : (
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          PaperProps={{ sx: { width: 282, bgcolor: '#0a0a0a' } }}
        >
          {drawer}
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky" elevation={0}
          sx={{
            bgcolor: 'rgba(10,10,10,0.94)', backdropFilter: 'blur(14px)',
            borderBottom: '1px solid rgba(200,162,74,0.12)', color: 'cream',
          }}
        >
          <Toolbar sx={{ minHeight: { xs: 60, md: 68 }, gap: 1.4 }}>
            {!desktop && (
              <IconButton edge="start" size="small" onClick={() => setMobileOpen(true)} sx={{ color: 'gold' }}>
                <MenuIcon />
              </IconButton>
            )}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 9.5, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'text.secondary' }}>
                Crown Drive management
              </Typography>
              <Typography noWrap sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 21, lineHeight: 1.2 }}>
                {current}
              </Typography>
            </Box>

            <Tooltip title="View public site">
              <IconButton component={NavLink} to="/" size="small" sx={{ color: 'text.secondary', '&:hover': { color: 'gold' } }}>
                <OpenInNewIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Button
              onClick={(e) => setAnchor(e.currentTarget)}
              sx={{
                textTransform: 'none', color: 'inherit', px: 1, py: 0.5, borderRadius: '10px',
                '&:hover': { bgcolor: 'rgba(200,162,74,0.08)' },
              }}
            >
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'rgba(200,162,74,0.18)', color: '#E6CD8A', fontSize: 12, fontWeight: 700 }}>
                {initials(user?.full_name)}
              </Avatar>
              <Box sx={{ ml: 1.2, textAlign: 'left', display: { xs: 'none', sm: 'block' } }}>
                <Typography sx={{ fontSize: 12.5, lineHeight: 1.2 }}>{user?.full_name}</Typography>
                <Typography sx={{ fontSize: 10, color: 'text.secondary', textTransform: 'capitalize' }}>
                  {(user?.role_key || '').replace(/_/g, ' ')}
                </Typography>
              </Box>
            </Button>

            <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
              <MenuItem component={NavLink} to="/dashboard/profile" onClick={() => setAnchor(null)}>My profile</MenuItem>
              <MenuItem component={NavLink} to="/dashboard" onClick={() => setAnchor(null)}>Member dashboard</MenuItem>
              {isAdmin && <MenuItem component={NavLink} to="/admin/system" onClick={() => setAnchor(null)}>System health</MenuItem>}
              <Divider />
              <MenuItem onClick={signOut} sx={{ color: 'error.main' }}>
                <LogoutIcon sx={{ fontSize: 17, mr: 1 }} /> Sign out
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{ flex: 1, px: { xs: 1.8, sm: 2.6, md: 3.4, xl: 4.4 }, py: { xs: 2.4, md: 3.4 }, width: '100%', maxWidth: 1560, mx: 'auto' }}
        >
          <Outlet />
        </Box>

        <Box sx={{ px: { xs: 2, md: 4 }, py: 2, borderTop: '1px solid rgba(200,162,74,0.1)' }}>
          <Typography sx={{ fontSize: 10.5, color: 'text.secondary', textAlign: 'center' }}>
            Crown Drive management workspace · All administrative actions are audited.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
