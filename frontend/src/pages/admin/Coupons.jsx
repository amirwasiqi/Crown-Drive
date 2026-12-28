import { useState } from 'react';
import {
  Box, Button, Chip, MenuItem, Stack, Switch, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import DataTable from '../../components/ui/DataTable';
import { useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, money2, toInputDateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const emptyForm = () => ({ code: '', type: 'percent', value: '', minSubtotal: 0, expiresAt: '', usageLimit: '', active: true });

export default function AdminCoupons() {
  useDocumentTitle('Coupons');
  const toast = useToast();
  const list = useAdminList('/admin/coupons');

  const [target, setTarget] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setTarget('new');
    setForm(emptyForm());
  };

  const openEdit = (row) => {
    setTarget(row);
    setForm({
      code: row.code,
      type: row.type,
      value: row.value ?? '',
      minSubtotal: row.min_subtotal ?? 0,
      expiresAt: toInputDateTime(row.expires_at),
      usageLimit: row.usage_limit ?? '',
      active: Boolean(row.active),
    });
  };

  const submit = async () => {
    if (!form.value || Number(form.value) <= 0) {
      toast.error('Enter a positive discount value.');
      return;
    }
    if (target === 'new' && form.code.trim().length < 3) {
      toast.error('A coupon code needs at least 3 characters.');
      return;
    }
    if (target === 'new' && form.type === 'percent' && Number(form.value) > 100) {
      toast.error('A percentage cannot exceed 100%.');
      return;
    }
    setSaving(true);
    try {
      if (target === 'new') {
        await api.post('/admin/coupons', {
          code: form.code.trim(),
          type: form.type,
          value: Number(form.value),
          minSubtotal: Number(form.minSubtotal) || 0,
          expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
          usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
          active: form.active,
        });
        toast.success('Coupon created.');
      } else {
        await api.patch(`/admin/coupons/${target.id}`, {
          value: Number(form.value),
          minSubtotal: Number(form.minSubtotal) || 0,
          expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
          usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
          active: form.active,
        });
        toast.success('Coupon updated.');
      }
      setTarget(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not save this coupon.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row) => {
    try {
      await api.patch(`/admin/coupons/${row.id}`, { active: !row.active });
      toast.success(row.active ? 'Coupon paused.' : 'Coupon activated.');
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not update this coupon.'));
    }
  };

  const columns = [
    {
      key: 'code',
      label: 'Code',
      render: (row) => (
        <Chip
          label={row.code}
          sx={{ height: 24, fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.06em', bgcolor: 'rgba(200,162,74,0.1)', color: '#E6CD8A', border: '1px solid rgba(200,162,74,0.24)' }}
        />
      ),
    },
    { key: 'type', label: 'Type', render: (row) => <Typography sx={{ fontSize: 12, textTransform: 'capitalize' }}>{row.type}</Typography> },
    {
      key: 'value',
      label: 'Discount',
      align: 'right',
      render: (row) => (
        <Typography sx={{ fontSize: 12.6, color: '#E6CD8A', fontWeight: 600 }}>
          {row.type === 'percent' ? `${Number(row.value)}%` : money2(row.value)}
        </Typography>
      ),
    },
    { key: 'min_subtotal', label: 'Min subtotal', align: 'right', render: (row) => <Typography sx={{ fontSize: 12 }}>{money2(row.min_subtotal)}</Typography> },
    {
      key: 'usage',
      label: 'Usage',
      align: 'center',
      render: (row) => (
        <Typography sx={{ fontSize: 12 }}>{row.used_count || 0}{row.usage_limit ? ` / ${row.usage_limit}` : ' / ∞'}</Typography>
      ),
    },
    { key: 'expires_at', label: 'Expires', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.expires_at ? dateShort(row.expires_at) : 'Never'}</Typography> },
    {
      key: 'active',
      label: 'Active',
      align: 'center',
      render: (row) => (
        <Switch
          size="small"
          checked={Boolean(row.active)}
          onChange={(event) => { event.stopPropagation(); toggleActive(row); }}
          onClick={(event) => event.stopPropagation()}
        />
      ),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Button size="small" startIcon={<EditOutlinedIcon sx={{ fontSize: 14 }} />} onClick={(event) => { event.stopPropagation(); openEdit(row); }} sx={{ fontSize: 11.5 }}>
          Edit
        </Button>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Commerce"
      title="Coupons"
      text="Promotional codes for the shop. Limits, minimum spend and expiry are enforced at checkout."
      actions={<Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />} onClick={openCreate}>New coupon</Button>}
    >
      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        total={list.rows.length}
        emptyTitle="No coupons yet"
        emptyText="Create a coupon to run a promotion."
        minWidth={900}
      />

      <AdminDialog
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target === 'new' ? 'New coupon' : `Edit ${target?.code || 'coupon'}`}
        subtitle={target === 'new' ? 'Codes are stored uppercase and validated at checkout.' : 'The code and type are fixed once created.'}
        actions={(
          <>
            <Button onClick={() => setTarget(null)} disabled={saving}>Cancel</Button>
            <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save coupon'}</Button>
          </>
        )}
      >
        <Stack spacing={2}>
          {target === 'new' && (
            <Stack direction="row" spacing={1.4}>
              <TextField label="Code" required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} fullWidth />
              <TextField select label="Type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} fullWidth>
                <MenuItem value="percent">Percentage</MenuItem>
                <MenuItem value="fixed">Fixed amount</MenuItem>
              </TextField>
            </Stack>
          )}
          <Stack direction="row" spacing={1.4}>
            <TextField label={form.type === 'percent' ? 'Discount (%)' : 'Discount (USD)'} type="number" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} fullWidth />
            <TextField label="Min subtotal (USD)" type="number" value={form.minSubtotal} onChange={(event) => setForm({ ...form, minSubtotal: event.target.value })} fullWidth />
          </Stack>
          <Stack direction="row" spacing={1.4}>
            <TextField
              label="Expires" type="datetime-local" value={form.expiresAt}
              onChange={(event) => setForm({ ...form, expiresAt: event.target.value })}
              InputLabelProps={{ shrink: true }} fullWidth
            />
            <TextField label="Usage limit" type="number" value={form.usageLimit} onChange={(event) => setForm({ ...form, usageLimit: event.target.value })} helperText="Blank = unlimited" fullWidth />
          </Stack>
          <Box>
            <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.6 }}>Active</Typography>
            <Switch checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
          </Box>
        </Stack>
      </AdminDialog>
    </AdminPage>
  );
}
