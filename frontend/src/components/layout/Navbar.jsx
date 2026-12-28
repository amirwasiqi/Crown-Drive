import { useEffect, useMemo, useState } from 'react';
import {
  AppBar, Avatar, Badge, Box, Button, Divider, Drawer, IconButton, List, ListItemButton,
  ListItemText, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LogoutIcon from '@mui/icons-material/Logout';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LanguageIcon from '@mui/icons-material/Language';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Logo from '../ui/Logo';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { LANGUAGES, applyDirection } from '../../i18n';
import { initials } from '../../lib/format';

const LINKS = [
  { to: '/', key: 'home' },
  { to: '/rentals', key: 'rentals' },
  { to: '/sales', key: 'sales' },
  { to: '/products', key: 'products' },
  { to: '/branches', key: 'branches' },
  { to: '/about', key: 'about' },
  { to: '/contact', key: 'contact' },
];

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const { user, logout, isStaff } = useAuth();
  const { count, openDrawer } = useCart();
  const { brand } = useSettings();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState(null);
  const [langAnchor, setLangAnchor] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const transparent = location.pathname === '/' && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const changeLanguage = (code) => {
    i18n.changeLanguage(code);
    localStorage.setItem('autolux_lang', code);
    applyDirection(code);
    document.documentElement.setAttribute('translate', 'no');
    setLangAnchor(null);
  };

  const currentLang = useMemo(() => LANGUAGES.find((l) => l.code === i18n.language) || LANGUAGES[0], [i18n.language]);

  const handleLogout = async () => {
    setAccountAnchor(null);
    await logout();
    navigate('/');
  };

  return (
    <>
      <Box sx={{ display: { xs: 'none', sm: 'block' }, bgcolor: '#0a0a0a', borderBottom: '1px solid rgba(200,162,74,0.14)' }}>
        <Box className="container-lux" sx={{ py: 0.25, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Typography sx={{ fontSize: 10, letterSpacing: '0.12em', color: 'text.secondary', display: { xs: 'none', sm: 'block' } }}>
            COMPLIMENTARY DELIVERY WITHIN 25 MILES · {brand?.phone || '+1 (800) 555-0199'}
          </Typography>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button component={Link} to="/faq" size="small" sx={{ fontSize: 10.5, letterSpacing: '0.16em', minWidth: 0, px: 0.5, color: 'text.secondary' }}>FAQ</Button>
            <Box sx={{ width: '1px', height: 12, bgcolor: 'rgba(200,162,74,0.3)' }} />
            <Button component={Link} to="/contact" size="small" sx={{ fontSize: 10.5, letterSpacing: '0.16em', minWidth: 0, px: 0.5, color: 'text.secondary' }}>SUPPORT</Button>
          </Stack>
        </Box>
      </Box>

      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: transparent ? 'transparent' : 'rgba(7,7,7,0.92)',
          backdropFilter: transparent ? 'none' : 'blur(18px)',
          borderBottom: transparent ? '1px solid transparent' : '1px solid rgba(200,162,74,0.16)',
          transition: 'all .35s ease',
          boxShadow: 'none',
        }}
      >
        <Toolbar disableGutters className="container-lux" sx={{ minHeight: { xs: 66, md: 76 }, gap: { xs: 0.5, sm: 1.5 } }}>
          <Logo />

          <Stack component="nav" aria-label="Main" direction="row" sx={{ flex: 1, justifyContent: 'center', display: { xs: 'none', lg: 'flex' } }}>
            {LINKS.map((link) => (
              <Button
                key={link.to}
                component={NavLink}
                to={link.to}
                end={link.to === '/'}
                sx={{
                  color: 'text.primary',
                  fontSize: 13,
                  fontWeight: 500,
                  px: 'clamp(8px, 0.9vw, 14px)', py: 1.4, minWidth: 0, whiteSpace: 'nowrap',
                  '&:hover': { color: 'primary.light', bgcolor: 'transparent' },
                  position: 'relative',
                  '&.active': { color: 'primary.main' },
                  '&.active::after': {
                    content: '""', position: 'absolute', bottom: 3, left: 11, right: 11, height: '2px', borderRadius: '2px', bgcolor: 'currentColor', pointerEvents: 'none',
                  },
                }}
              >
                {t(`nav.${link.key}`)}
              </Button>
            ))}
          </Stack>

          <Stack direction="row" alignItems="center" sx={{ marginInlineStart: 'auto', gap: { xs: 0, sm: 0.65 }, whiteSpace: 'nowrap' }}>
            <Tooltip title="Change language">
              <IconButton aria-label="Change language" onClick={(e) => setLangAnchor(e.currentTarget)} sx={{ color: 'text.primary', gap: 0.6 }}>
                <LanguageIcon fontSize="small" />
                <Typography component="span" sx={{ fontSize: 11, textTransform: 'uppercase', display: { xs: 'none', sm: 'block' } }}>
                  {currentLang.code}
                </Typography>
              </IconButton>
            </Tooltip>

            <Tooltip title="Your cart">
              <IconButton aria-label="Your cart" onClick={openDrawer} sx={{ color: 'text.primary' }}>
                <Badge badgeContent={count} color="primary" sx={{ '& .MuiBadge-badge': { fontSize: 9, height: 16, minWidth: 16 } }}>
                  <ShoppingBagOutlinedIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            {user ? (
              <>
                <Button
                  onClick={(e) => setAccountAnchor(e.currentTarget)}
                  size="small"
                  sx={{ display: { xs: 'none', sm: 'inline-flex' }, gap: 1, color: 'text.primary', px: 1 }}
                  endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
                >
                  <Avatar src={user.avatar_url || undefined} sx={{ width: 26, height: 26, fontSize: 12, bgcolor: 'rgba(200,162,74,0.25)', color: 'gold' }}>
                    {initials(user.full_name)}
                  </Avatar>
                  <Box sx={{ textAlign: 'start', maxWidth: 96, display: { xs: 'none', xl: 'block' }, '& p': { overflow: 'hidden', textOverflow: 'ellipsis' } }}>
                    <Typography sx={{ fontSize: 12, lineHeight: 1.1 }}>{user.full_name?.split(' ')[0]}</Typography>
                    <Typography sx={{ fontSize: 9.5, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{user.role_key?.replace('_', ' ')}</Typography>
                  </Box>
                </Button>
                <Button
                  component={Link}
                  to={isStaff ? '/admin' : '/dashboard'}
                  variant="contained"
                  size="small"
                  sx={{ display: { xs: 'none', md: 'inline-flex' }, ml: 0.5 }}
                >
                  {isStaff ? t('nav.admin') : t('nav.dashboard')}
                </Button>
              </>
            ) : (
              <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', sm: 'flex' } }}>
                <Button component={Link} to="/login" size="small" sx={{ color: 'text.primary' }}>{t('nav.login')}</Button>
                <Button component={Link} to="/rentals" variant="contained" size="small" sx={{ display: { sm: 'none', md: 'inline-flex' } }}>{t('nav.bookNow')}</Button>
              </Stack>
            )}

            <IconButton aria-label="Open menu" aria-expanded={mobileOpen} sx={{ display: { lg: 'none' }, color: 'text.primary' }} onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* account menu */}
      <Menu
        anchorEl={accountAnchor}
        open={Boolean(accountAnchor)}
        onClose={() => setAccountAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: 220, bgcolor: '#111', border: '1px solid rgba(200,162,74,0.18)' } } }}
      >
        <Box sx={{ px: 2, py: 1.4 }}>
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{user?.full_name}</Typography>
          <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{user?.email}</Typography>
        </Box>
        <Divider sx={{ borderColor: 'rgba(200,162,74,0.14)' }} />
        <MenuItem component={Link} to="/dashboard" onClick={() => setAccountAnchor(null)}>
          <DashboardIcon sx={{ fontSize: 18, mr: 1.4 }} /> Dashboard
        </MenuItem>
        {isStaff && (
          <MenuItem component={Link} to="/admin" onClick={() => setAccountAnchor(null)}>
            <AdminPanelSettingsIcon sx={{ fontSize: 18, mr: 1.4 }} /> Admin workspace
          </MenuItem>
        )}
        <MenuItem onClick={handleLogout}>
          <LogoutIcon sx={{ fontSize: 18, mr: 1.4 }} /> Sign out
        </MenuItem>
      </Menu>

      {/* language menu */}
      <Menu
        anchorEl={langAnchor}
        open={Boolean(langAnchor)}
        onClose={() => setLangAnchor(null)}
        slotProps={{ paper: { sx: { mt: 1, bgcolor: '#111', border: '1px solid rgba(200,162,74,0.18)' } } }}
      >
        {LANGUAGES.map((lang) => (
          <MenuItem key={lang.code} selected={lang.code === i18n.language} onClick={() => changeLanguage(lang.code)}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 3, width: '100%' }}>
              <span>{lang.native}</span>
              <Typography component="span" sx={{ fontSize: 11, color: 'text.secondary', textTransform: 'uppercase' }}>{lang.code}</Typography>
            </Box>
          </MenuItem>
        ))}
      </Menu>

      {/* mobile drawer */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        PaperProps={{ sx: { width: 'min(88vw, 360px)', bgcolor: '#0a0a0a', borderLeft: '1px solid rgba(200,162,74,0.2)' } }}
      >
        <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Logo size="sm" />
          <IconButton aria-label="Close menu" onClick={() => setMobileOpen(false)}><CloseIcon /></IconButton>
        </Box>
        <Divider sx={{ borderColor: 'rgba(200,162,74,0.14)' }} />
        <List component="nav" aria-label="Mobile" sx={{
          px: 1.5, py: 1.5,
          '& .MuiListItemButton-root': { minHeight: 46, borderRadius: '6px' },
          '& .active': { color: 'primary.light', bgcolor: 'rgba(200,162,74,0.10)', boxShadow: 'inset 3px 0 #C8A24A' },
        }}>
          {LINKS.map((link) => (
            <ListItemButton key={link.to} component={NavLink} to={link.to} end={link.to === '/'} onClick={() => setMobileOpen(false)}>
              <ListItemText primaryTypographyProps={{ fontSize: 15, fontWeight: 500 }} primary={t(`nav.${link.key}`)} />
            </ListItemButton>
          ))}
          <ListItemButton component={NavLink} to="/faq" onClick={() => setMobileOpen(false)}>
            <ListItemText primaryTypographyProps={{ fontSize: 15, fontWeight: 500 }} primary={t('nav.faq')} />
          </ListItemButton>
        </List>
        <Divider sx={{ borderColor: 'rgba(200,162,74,0.14)' }} />
        <Stack spacing={1.5} sx={{ p: 2.5 }}>
          {user ? (
            <>
              <Button component={Link} to={isStaff ? '/admin' : '/dashboard'} variant="contained" fullWidth startIcon={<DashboardIcon />}>
                {isStaff ? 'Admin workspace' : 'My dashboard'}
              </Button>
              <Button onClick={handleLogout} variant="outlined" fullWidth startIcon={<LogoutIcon />}>Sign out</Button>
            </>
          ) : (
            <>
              <Button component={Link} to="/login" variant="contained" fullWidth startIcon={<PersonOutlineIcon />}>Sign in</Button>
              <Button component={Link} to="/register" variant="outlined" fullWidth>Create account</Button>
            </>
          )}
          <Button component={Link} to="/rentals" variant="text" fullWidth>Book a vehicle</Button>
        </Stack>
      </Drawer>
    </>
  );
}
