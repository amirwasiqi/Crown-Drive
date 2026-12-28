import { useEffect, useState } from 'react';
import {
  Box, Button, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { ENQUIRY_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateTime, titleize, vehicleName } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminEnquiries() {
  useDocumentTitle('Sales enquiries');
  const { can } = useAuth();
  const toast = useToast();
  const list = useAdminList('/admin/sales/enquiries', { initialParams: { status: '' } });

  const [team, setTeam] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: 'new', response: '', assignedTo: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/team')
      .then((res) => setTeam(res.data.data || []))
      .catch(() => { /* assignment list is optional */ });
  }, []);

  const open = (row) => {
    setSelected(row);
    setForm({ status: row.status || 'new', response: row.response || '', assignedTo: row.assigned_to || '' });
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/admin/sales/enquiries/${selected.id}`, {
        status: form.status,
        response: form.response || undefined,
        assignedTo: form.assignedTo || null,
      });
      toast.success('Enquiry updated.');
      setSelected(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not update this enquiry.'));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Prospect',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.8, fontWeight: 600 }}>{row.name}</Typography>
          <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{row.email}{row.phone ? ` · ${row.phone}` : ''}</Typography>
        </Box>
      ),
    },
    {
      key: 'vehicle',
      label: 'Vehicle',
      render: (row) => (
        <Typography sx={{ fontSize: 12 }}>{row.make ? vehicleName(row) : 'General enquiry'}</Typography>
      ),
    },
    {
      key: 'message',
      label: 'Message',
      render: (row) => (
        <Typography noWrap sx={{ fontSize: 11.8, color: 'text.secondary', maxWidth: 280 }}>{row.message}</Typography>
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    { key: 'assigned_name', label: 'Owner', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.assigned_name || 'Unassigned'}</Typography> },
    { key: 'created_at', label: 'Received', render: (row) => <Typography sx={{ fontSize: 11.8 }}>{dateTime(row.created_at)}</Typography> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => <Button size="small" onClick={(event) => { event.stopPropagation(); open(row); }}>Open</Button>,
    },
  ];

  return (
    <AdminPage
      eyebrow="Sales"
      title="Enquiries"
      text="Every showroom lead captured from the sales pages, with owner assignment and email replies."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 180 }}>
          <MenuItem value="">All statuses</MenuItem>
          {ENQUIRY_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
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
        onRowClick={open}
        emptyTitle="No enquiries"
        emptyText="New sales enquiries will appear here."
        minWidth={980}
      />

      <AdminDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        maxWidth="md"
        title={selected ? selected.name : 'Enquiry'}
        subtitle={selected ? `${selected.email}${selected.phone ? ` · ${selected.phone}` : ''} · ${dateTime(selected.created_at)}` : ''}
        actions={(
          <>
            <Button onClick={() => setSelected(null)} disabled={saving}>Close</Button>
            {can('sales:manage') && (
              <Button variant="contained" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save & reply'}</Button>
            )}
          </>
        )}
      >
        {selected && (
          <Stack spacing={2}>
            <Box sx={{ p: 1.6, borderRadius: '9px', border: '1px solid rgba(200,162,74,0.14)' }}>
              <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Enquiry</Typography>
              <Typography sx={{ fontSize: 13, whiteSpace: 'pre-wrap', mt: 0.5 }}>{selected.message}</Typography>
              {selected.make && (
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 1 }}>Vehicle: {vehicleName(selected)}</Typography>
              )}
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
              <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} fullWidth>
                {ENQUIRY_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
              </TextField>
              <TextField select label="Assigned to" value={form.assignedTo} onChange={(event) => setForm({ ...form, assignedTo: event.target.value })} fullWidth>
                <MenuItem value="">Unassigned</MenuItem>
                {team.map((member) => <MenuItem key={member.id} value={member.id}>{member.full_name} · {titleize(member.role_key)}</MenuItem>)}
              </TextField>
            </Stack>
            <TextField
              label="Reply to the prospect" multiline minRows={4} value={form.response}
              onChange={(event) => setForm({ ...form, response: event.target.value })}
              helperText="Saving sends this reply to the prospect by email with your inbox as the reply-to address."
            />
            {selected.response && (
              <Box sx={{ p: 1.4, borderRadius: '8px', bgcolor: 'rgba(255,255,255,0.02)' }}>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Last reply</Typography>
                <Typography sx={{ fontSize: 12, mt: 0.4, whiteSpace: 'pre-wrap' }}>{selected.response}</Typography>
              </Box>
            )}
          </Stack>
        )}
      </AdminDialog>
    </AdminPage>
  );
}
