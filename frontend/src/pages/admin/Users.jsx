import { useEffect, useRef, useState } from 'react';
import {
  Avatar, Box, Button, Chip, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Link, useNavigate } from 'react-router-dom';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { ROLE_OPTIONS, USER_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, initials, titleize } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const EMPTY_FORM = {
  fullName: '', email: '', password: '', role: 'customer', branchId: '', phone: '', status: 'active',
};

export default function AdminUsers() {
  useDocumentTitle('Users');
  const { can } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const list = useAdminList('/admin/users', { initialParams: { search: '', role: '', status: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [roles, setRoles] = useState(ROLE_OPTIONS);
  const [branches, setBranches] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    api.get('/admin/roles')
      .then((res) => {
        const rows = res.data.data?.roles || [];
        if (rows.length) setRoles(rows.map((r) => ({ value: r.key, label: r.name })));
      })
      .catch(() => { /* fall back to the static role list */ });
    api.get('/admin/branches')
      .then((res) => setBranches(res.data.data || []))
      .catch(() => { /* branch filter stays empty */ });
  }, []);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const submit = async () => {
    if (!form.fullName.trim() || !form.email.trim()) {
      toast.error('A full name and email address are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
        phone: form.phone.trim(),
        status: form.status,
        branchId: form.branchId || null,
      };
      if (form.password.trim()) payload.password = form.password.trim();
      const res = await api.post('/admin/users', payload);
      setOpen(false);
      setCreated(res.data.data);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not create this account.'));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Member',
      render: (row) => (
        <Stack direction="row" spacing={1.4} alignItems="center">
          <Avatar src={row.avatar_url || undefined} sx={{ width: 34, height: 34, bgcolor: 'rgba(200,162,74,0.16)', color: '#E6CD8A', fontSize: 12, fontWeight: 700 }}>
            {initials(row.full_name)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 13.2, fontWeight: 600 }}>{row.full_name}</Typography>
            <Typography sx={{ fontSize: 11.2, color: 'text.secondary' }}>{row.email}</Typography>
          </Box>
        </Stack>
      ),
    },
    {
      key: 'role_key',
      label: 'Role',
      render: (row) => (
        <Chip
          size="small"
          label={titleize(row.role_key)}
          sx={{
            height: 22, fontSize: 10.5, letterSpacing: '0.04em',
            bgcolor: row.role_key === 'super_admin' ? 'rgba(200,162,74,0.18)' : 'rgba(255,255,255,0.04)',
            color: row.role_key === 'super_admin' ? '#E6CD8A' : 'text.secondary',
            border: '1px solid rgba(200,162,74,0.18)',
          }}
        />
      ),
    },
    { key: 'branch_name', label: 'Branch', render: (row) => row.branch_name || '—' },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    {
      key: 'last_login_at',
      label: 'Last sign-in',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12 }}>{row.last_login_at ? dateShort(row.last_login_at) : 'Never'}</Typography>
          {row.first_signin_at && (
            <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>First {dateShort(row.first_signin_at)}</Typography>
          )}
        </Box>
      ),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Button
          size="small"
          endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
          onClick={(event) => { event.stopPropagation(); navigate(`/admin/users/${row.id}`); }}
          sx={{ fontSize: 11.5 }}
        >
          Open
        </Button>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="People & access"
      title="Users"
      text="Every customer and staff account, with role, branch assignment and sign-in history."
      actions={can('users:write') && (
        <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />} onClick={openCreate}>
          New account
        </Button>
      )}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search name, email or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Role" value={list.params.role} onChange={(event) => list.update({ role: event.target.value })} sx={{ minWidth: 170 }}>
          <MenuItem value="">All roles</MenuItem>
          {roles.map((role) => <MenuItem key={role.value} value={role.value}>{role.label}</MenuItem>)}
        </TextField>
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 150 }}>
          <MenuItem value="">All statuses</MenuItem>
          {USER_STATUSES.map((status) => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
        </TextField>
      </Stack>

      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        page={list.meta.page}
        pages={list.meta.pages}
        total={list.meta.total}
        onPageChange={list.setPage}
        onRowClick={(row) => navigate(`/admin/users/${row.id}`)}
        emptyTitle="No accounts match"
        emptyText="Try clearing the filters or create a new staff account."
        minWidth={900}
      />

      <AdminDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Create an account"
        subtitle="A temporary password can be generated automatically. The new member receives a welcome email."
        actions={(
          <>
            <Button onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Creating…' : 'Create account'}</Button>
          </>
        )}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <TextField label="Full name" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
          <TextField label="Email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <TextField label="Phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          <TextField select label="Role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
            {roles.map((role) => <MenuItem key={role.value} value={role.value}>{role.label}</MenuItem>)}
          </TextField>
          <TextField select label="Branch" value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })}>
            <MenuItem value="">No branch</MenuItem>
            {branches.map((branch) => <MenuItem key={branch.id} value={branch.id}>{branch.name}</MenuItem>)}
          </TextField>
          <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            {USER_STATUSES.map((status) => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
          </TextField>
          <TextField
            label="Temporary password" type="text" value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            helperText="Leave blank to generate a secure password automatically."
            sx={{ gridColumn: { sm: 'span 2' } }}
          />
        </Box>
      </AdminDialog>

      <AdminDialog
        open={Boolean(created)}
        onClose={() => setCreated(null)}
        title="Account created"
        subtitle={created ? `${created.user?.email} · ${created.emailStatus === 'sent' ? 'welcome email sent' : 'welcome email not sent'}` : ''}
        actions={<Button variant="contained" onClick={() => setCreated(null)}>Done</Button>}
      >
        {created && (
          <Stack spacing={1.4}>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              Share this temporary password securely. The member is prompted to change it after signing in.
            </Typography>
            <Box sx={{ p: 2, borderRadius: '10px', bgcolor: 'rgba(200,162,74,0.08)', border: '1px solid rgba(200,162,74,0.24)' }}>
              <Typography sx={{ fontSize: 10.5, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
                Temporary password
              </Typography>
              <Typography sx={{ fontFamily: 'monospace', fontSize: 17, color: '#E6CD8A', mt: 0.4, wordBreak: 'break-all' }}>
                {created.temporaryPassword}
              </Typography>
            </Box>
            <Button component={Link} to={`/admin/users/${created.user?.id}`} size="small" variant="outlined" onClick={() => setCreated(null)}>
              Open the account
            </Button>
          </Stack>
        )}
      </AdminDialog>
    </AdminPage>
  );
}
