import { useEffect, useState } from 'react';
import {
  Avatar, Box, Button, Chip, Divider, FormControlLabel, MenuItem, Skeleton, Stack, Switch,
  TextField, Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import LockResetIcon from '@mui/icons-material/LockReset';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import AdminDialog from '../../components/admin/AdminDialog';
import { ROLE_OPTIONS, USER_STATUSES } from '../../components/admin/options';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, dateTime, initials, money2, titleize } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
  { value: 'ar', label: 'العربية' },
];

function Fact({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ py: 0.9 }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{label}</Typography>
      <Typography sx={{ fontSize: 12.2, textAlign: 'right', wordBreak: 'break-word' }}>{value || '—'}</Typography>
    </Stack>
  );
}

function ActivityList({ items, empty, render }) {
  if (!items?.length) return <Typography sx={{ fontSize: 12.2, color: 'text.secondary' }}>{empty}</Typography>;
  return <Stack divider={<Divider sx={{ borderColor: 'rgba(200,162,74,0.08)' }} />}>{items.map(render)}</Stack>;
}

export default function AdminUserDetail() {
  useDocumentTitle('User profile');
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState(ROLE_OPTIONS);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const load = () => {
    setLoading(true);
    api.get(`/admin/users/${id}`)
      .then((res) => {
        const payload = res.data.data;
        setData(payload);
        const user = payload.user || {};
        setForm({
          fullName: user.full_name || '',
          phone: user.phone || '',
          role: user.role_key || 'customer',
          branchId: user.branch_id || '',
          status: user.status || 'active',
          language: user.language || 'en',
          emailVerified: Boolean(user.email_verified_at),
        });
      })
      .catch((err) => toast.error(apiError(err, 'We could not load this account.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    api.get('/admin/roles')
      .then((res) => {
        const rows = res.data.data?.roles || [];
        if (rows.length) setRoles(rows.map((r) => ({ value: r.key, label: r.name })));
      })
      .catch(() => { /* keep static roles */ });
    api.get('/admin/branches')
      .then((res) => setBranches(res.data.data || []))
      .catch(() => { /* branch list optional */ });
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.patch(`/admin/users/${id}`, {
        fullName: form.fullName,
        phone: form.phone || null,
        role: form.role,
        branchId: form.branchId || null,
        status: form.status,
        language: form.language,
        emailVerified: form.emailVerified,
      });
      const user = res.data.data.user;
      setData((prev) => ({ ...prev, user: { ...prev.user, ...user } }));
      toast.success('Account updated.');
    } catch (err) {
      toast.error(apiError(err, 'We could not update this account.'));
    } finally {
      setSaving(false);
    }
  };

  const generatePassword = () => setPassword(`CrownDrive-${Math.random().toString(36).slice(2, 10)}A1`);

  const resetPassword = async () => {
    if (password.trim().length < 10) {
      toast.error('Use at least 10 characters for the new password.');
      return;
    }
    setResetting(true);
    try {
      await api.post(`/admin/users/${id}/reset-password`, { password: password.trim() });
      toast.success('Password reset. All active sessions were signed out.');
      setResetOpen(false);
      setPassword('');
      load();
    } catch (err) {
      toast.error(apiError(err, 'We could not reset this password.'));
    } finally {
      setResetting(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success('Account deleted.');
      navigate('/admin/users');
    } catch (err) {
      toast.error(apiError(err, 'We could not delete this account.'));
    }
  };

  if (loading) {
    return (
      <AdminPage eyebrow="People & access" title="Account" actions={<Button component={Link} to="/admin/users" startIcon={<ArrowBackIcon />}>Back</Button>}>
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={160} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
          <Skeleton variant="rounded" height={340} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
        </Stack>
      </AdminPage>
    );
  }

  if (!data) {
    return (
      <AdminPage eyebrow="People & access" title="Account">
        <EmptyState title="Account not found" text="This member may have been removed." action={<Button component={Link} to="/admin/users" variant="contained">Back to users</Button>} />
      </AdminPage>
    );
  }

  const user = data.user || {};

  return (
    <AdminPage
      eyebrow="People & access"
      title={user.full_name}
      text={`${user.email} · ${titleize(user.role_key)}${user.branch_name ? ` · ${user.branch_name}` : ''}`}
      actions={(
        <>
          <Button component={Link} to="/admin/users" startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />} variant="text" size="small">Users</Button>
          {can('users:write') && (
            <Button size="small" variant="outlined" startIcon={<LockResetIcon sx={{ fontSize: 16 }} />} onClick={() => { setPassword(''); setResetOpen(true); }}>
              Reset password
            </Button>
          )}
          {can('users:write') && (
            <Button size="small" variant="text" color="error" startIcon={<DeleteOutlineIcon sx={{ fontSize: 16 }} />} onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
          )}
        </>
      )}
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.6fr 1fr' }, gap: { xs: 2, md: 2.4 } }}>
        <AdminCard
          title="Account details"
          subtitle="Update identity, access role and branch assignment."
          action={can('users:write') && (
            <Button size="small" variant="contained" startIcon={<SaveIcon sx={{ fontSize: 16 }} />} onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          )}
        >
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField label="Full name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} disabled={!can('users:write')} />
            <TextField label="Email" value={user.email} disabled />
            <TextField label="Phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} disabled={!can('users:write')} />
            <TextField select label="Role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} disabled={!can('users:write')}>
              {roles.map((role) => <MenuItem key={role.value} value={role.value}>{role.label}</MenuItem>)}
            </TextField>
            <TextField select label="Branch" value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })} disabled={!can('users:write')}>
              <MenuItem value="">No branch</MenuItem>
              {branches.map((branch) => <MenuItem key={branch.id} value={branch.id}>{branch.name} · {branch.city}</MenuItem>)}
            </TextField>
            <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} disabled={!can('users:write')}>
              {USER_STATUSES.map((status) => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
            </TextField>
            <TextField select label="Language" value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })} disabled={!can('users:write')}>
              {LANGUAGES.map((language) => <MenuItem key={language.value} value={language.value}>{language.label}</MenuItem>)}
            </TextField>
            <FormControlLabel
              control={<Switch checked={form.emailVerified} onChange={(event) => setForm({ ...form, emailVerified: event.target.checked })} disabled={!can('users:write')} />}
              label={<Typography sx={{ fontSize: 12.5 }}>Email verified</Typography>}
            />
          </Box>
        </AdminCard>

        <AdminCard title="Snapshot">
          <Stack alignItems="center" spacing={1.2} sx={{ mb: 1.6, textAlign: 'center' }}>
            <Avatar src={user.avatar_url || undefined} sx={{ width: 64, height: 64, bgcolor: 'rgba(200,162,74,0.18)', color: '#E6CD8A', fontSize: 22, fontWeight: 700 }}>
              {initials(user.full_name)}
            </Avatar>
            <Box>
              <Typography sx={{ fontSize: 16, fontWeight: 600 }}>{user.full_name}</Typography>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{user.email}</Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <StatusChip status={user.status} />
              <Chip size="small" label={titleize(user.role_key)} sx={{ height: 22, fontSize: 10.5, bgcolor: 'rgba(200,162,74,0.1)', color: '#E6CD8A' }} />
            </Stack>
          </Stack>
          <Divider sx={{ borderColor: 'rgba(200,162,74,0.1)', mb: 0.6 }} />
          <Fact label="Branch" value={user.branch_name} />
          <Fact label="Customer since" value={dateShort(user.created_at)} />
          <Fact label="First sign-in" value={user.first_signin_at ? dateTime(user.first_signin_at) : 'Not yet'} />
          <Fact label="Last sign-in" value={user.last_login_at ? dateTime(user.last_login_at) : 'Never'} />
          <Fact label="Two-factor" value={user.mfa_enabled ? 'Enabled' : 'Off'} />
          <Fact label="Email verified" value={user.email_verified_at ? dateShort(user.email_verified_at) : 'Pending'} />
        </AdminCard>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: { xs: 2, md: 2.4 }, mt: { xs: 2, md: 2.4 } }}>
        <AdminCard title="Reservations">
          <ActivityList
            items={data.reservations}
            empty="No reservations yet."
            render={(row) => (
              <Stack key={row.reference} direction="row" justifyContent="space-between" alignItems="center" spacing={1.4} sx={{ py: 1 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>{row.reference}</Typography>
                  <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{dateShort(row.pickup_at)} → {dateShort(row.return_at)}</Typography>
                </Box>
                <Stack alignItems="flex-end" spacing={0.3}>
                  <StatusChip status={row.status} />
                  <Typography sx={{ fontSize: 11.5, color: '#E6CD8A' }}>{money2(row.total)}</Typography>
                </Stack>
              </Stack>
            )}
          />
        </AdminCard>

        <AdminCard title="Shop orders">
          <ActivityList
            items={data.orders}
            empty="No shop orders yet."
            render={(row) => (
              <Stack key={row.reference} direction="row" justifyContent="space-between" alignItems="center" spacing={1.4} sx={{ py: 1 }}>
                <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>{row.reference}</Typography>
                <Stack alignItems="flex-end" spacing={0.3}>
                  <StatusChip status={row.status} />
                  <Typography sx={{ fontSize: 11.5, color: '#E6CD8A' }}>{money2(row.total)}</Typography>
                </Stack>
              </Stack>
            )}
          />
        </AdminCard>

        <AdminCard title="Payments">
          <ActivityList
            items={data.payments}
            empty="No payments recorded."
            render={(row) => (
              <Stack key={row.reference} direction="row" justifyContent="space-between" alignItems="center" spacing={1.4} sx={{ py: 1 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>{row.reference}</Typography>
                  <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{titleize(row.purpose)} · {dateShort(row.created_at)}</Typography>
                </Box>
                <Stack alignItems="flex-end" spacing={0.3}>
                  <StatusChip status={row.status} />
                  <Typography sx={{ fontSize: 11.5, color: '#E6CD8A' }}>{money2(row.amount)}</Typography>
                </Stack>
              </Stack>
            )}
          />
        </AdminCard>

        <AdminCard title="Active sessions">
          <ActivityList
            items={data.sessions}
            empty="No active sessions."
            render={(row) => (
              <Box key={row.id} sx={{ py: 1 }}>
                <Typography noWrap sx={{ fontSize: 12, color: 'text.primary' }}>{row.user_agent || 'Unknown device'}</Typography>
                <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>
                  {row.ip || 'Unknown IP'} · last used {dateTime(row.last_used_at)}
                </Typography>
              </Box>
            )}
          />
        </AdminCard>
      </Box>

      <AdminDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset password"
        subtitle="The member will be signed out of every device and must use the new password."
        actions={(
          <>
            <Button onClick={generatePassword} size="small">Generate</Button>
            <Button onClick={() => setResetOpen(false)} disabled={resetting}>Cancel</Button>
            <Button variant="contained" onClick={resetPassword} disabled={resetting}>{resetting ? 'Resetting…' : 'Reset password'}</Button>
          </>
        )}
      >
        <TextField autoFocus fullWidth label="New password" value={password} onChange={(event) => setPassword(event.target.value)} helperText="At least 10 characters with upper case, lower case and a number." />
      </AdminDialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={remove}
        title="Delete this account?"
        text="The account will be deactivated immediately and cannot sign in again. Historic records stay intact for your audit trail."
        confirmLabel="Delete account"
        destructive
      />
    </AdminPage>
  );
}
