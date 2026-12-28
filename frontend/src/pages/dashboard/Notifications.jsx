import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Divider, IconButton, Skeleton, Stack, Tooltip, Typography,
} from '@mui/material';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { useNavigate } from 'react-router-dom';
import DashPage from '../../components/dashboard/DashPage';
import { EmptyState, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const TYPE_META = {
  reservation: { icon: <EventAvailableOutlinedIcon fontSize="small" />, to: '/dashboard/reservations', label: 'Reservation' },
  order: { icon: <ShoppingBagOutlinedIcon fontSize="small" />, to: '/dashboard/orders', label: 'Shop order' },
  sales: { icon: <DirectionsCarOutlinedIcon fontSize="small" />, to: '/dashboard/sales-orders', label: 'Vehicle order' },
  announcement: { icon: <CampaignOutlinedIcon fontSize="small" />, to: '/dashboard/notifications', label: 'Announcement' },
  account: { icon: <PersonOutlineIcon fontSize="small" />, to: '/dashboard/profile', label: 'Account' },
};

export default function DashboardNotifications() {
  useDocumentTitle('Notifications');
  const toast = useToast();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/account/notifications')
      .then((res) => setRows(res.data.data || []))
      .catch((err) => toast.error(apiError(err, 'We could not load your notifications.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const visible = useMemo(
    () => (filter === 'unread' ? rows.filter((n) => !n.read_at) : rows),
    [rows, filter],
  );
  const unread = rows.filter((n) => !n.read_at).length;

  const markRead = async (n, open = false) => {
    if (!n.read_at) {
      try {
        await api.patch(`/account/notifications/${n.id}/read`);
        setRows((list) => list.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
      } catch {
        /* non-blocking */
      }
    }
    const meta = TYPE_META[n.type];
    if (open && meta && meta.to !== '/dashboard/notifications') navigate(meta.to);
  };

  const markAll = async () => {
    setBusy(true);
    try {
      await api.post('/account/notifications/read-all');
      setRows((list) => list.map((x) => ({ ...x, read_at: x.read_at || new Date().toISOString() })));
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(apiError(err, 'We could not update your notifications.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (n) => {
    try {
      await api.delete(`/account/notifications/${n.id}`);
      setRows((list) => list.filter((x) => x.id !== n.id));
      toast.success('Notification dismissed');
    } catch (err) {
      toast.error(apiError(err, 'We could not remove that notification.'));
    }
  };

  return (
    <DashPage
      eyebrow="Inbox"
      title="Notifications"
      text="Booking updates, order progress, verification news and the occasional note from the Crown Drive team."
      action={(
        <Stack direction="row" spacing={1.2} alignItems="center">
          <Button
            size="small" variant={filter === 'all' ? 'contained' : 'outlined'}
            onClick={() => setFilter('all')}
          >
            All
          </Button>
          <Button
            size="small" variant={filter === 'unread' ? 'contained' : 'outlined'}
            onClick={() => setFilter('unread')}
          >
            Unread{unread > 0 ? ` · ${unread}` : ''}
          </Button>
          <Button
            size="small" variant="text" startIcon={<DoneAllIcon sx={{ fontSize: 16 }} />}
            onClick={markAll} disabled={busy || unread === 0}
          >
            Mark all read
          </Button>
        </Stack>
      )}
    >
      {loading ? (
        <Stack spacing={1.2}>{[...Array(4)].map((_, i) => <Skeleton key={i} variant="rounded" height={88} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />)}</Stack>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<NotificationsNoneIcon sx={{ fontSize: 44 }} />}
          title={filter === 'unread' ? 'You are all caught up' : 'No notifications yet'}
          text={filter === 'unread' ? 'Every notification has been read.' : 'We will let you know the moment something needs your attention.'}
        />
      ) : (
        <Stack spacing={1.1}>
          {visible.map((n) => {
            const meta = TYPE_META[n.type] || { icon: <NotificationsNoneIcon fontSize="small" />, label: 'Update' };
            const isUnread = !n.read_at;
            return (
              <Box
                key={n.id}
                sx={{
                  p: 2,
                  borderRadius: '12px',
                  border: isUnread ? '1px solid rgba(200,162,74,0.3)' : '1px solid rgba(200,162,74,0.1)',
                  bgcolor: isUnread ? 'rgba(200,162,74,0.045)' : '#0e0e0e',
                  transition: 'border-color .2s ease, background .2s ease',
                  '&:hover': { borderColor: 'rgba(200,162,74,0.4)' },
                }}
              >
                <Stack direction="row" spacing={1.8} alignItems="flex-start">
                  <Box
                    sx={{
                      width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
                      display: 'grid', placeItems: 'center',
                      bgcolor: isUnread ? 'rgba(200,162,74,0.16)' : 'rgba(255,255,255,0.04)',
                      color: isUnread ? 'gold' : 'text.secondary',
                    }}
                  >
                    {meta.icon}
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => markRead(n, true)}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                      <Typography sx={{ fontSize: 14, fontWeight: isUnread ? 700 : 500 }}>{n.title}</Typography>
                      {isUnread && <Chip size="small" label="New" sx={{ height: 17, fontSize: 9.5, bgcolor: 'rgba(200,162,74,0.2)', color: '#E6CD8A' }} />}
                    </Stack>
                    {n.body && (
                      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.6, lineHeight: 1.65 }}>{n.body}</Typography>
                    )}
                    <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mt: 0.9 }}>
                      <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{dateTime(n.created_at)}</Typography>
                      <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>·</Typography>
                      <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{meta.label}</Typography>
                    </Stack>
                  </Box>

                  <Stack direction="row" spacing={0.4}>
                    {isUnread && (
                      <Tooltip title="Mark as read">
                        <IconButton size="small" onClick={() => markRead(n)} sx={{ color: 'text.secondary', '&:hover': { color: 'gold' } }}>
                          <DoneAllIcon sx={{ fontSize: 17 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Dismiss">
                      <IconButton size="small" onClick={() => remove(n)} sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}>
                        <DeleteOutlineIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </Stack>
              </Box>
            );
          })}
        </Stack>
      )}

      {filter === 'all' && rows.length > 0 && (
        <>
          <Divider sx={{ my: 3, borderColor: 'rgba(200,162,74,0.1)' }} />
          <Typography sx={{ fontSize: 11.5, color: 'text.secondary', textAlign: 'center' }}>
            Showing your latest {rows.length} notifications. Older entries are archived automatically.
          </Typography>
        </>
      )}
    </DashPage>
  );
}
