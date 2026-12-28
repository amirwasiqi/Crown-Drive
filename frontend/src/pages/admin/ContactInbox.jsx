import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, Checkbox, FormControlLabel, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { CONTACT_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateTime, titleize } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';

export default function AdminContactInbox() {
  useDocumentTitle('Contact inbox');
  const { can } = useAuth();
  const { settings } = useSettings();
  const toast = useToast();
  const list = useAdminList('/admin/contact', { initialParams: { status: '', search: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [team, setTeam] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ status: 'new', response: '', assignedTo: '', sendReply: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/team').then((res) => setTeam(res.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const open = (row) => {
    setSelected(row);
    setForm({
      status: row.status || 'new',
      response: row.response || '',
      assignedTo: row.assigned_to || '',
      sendReply: false,
    });
  };

  const save = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/admin/contact/${selected.id}`, {
        status: form.status,
        response: form.response || undefined,
        assignedTo: form.assignedTo || null,
        sendReply: form.sendReply,
      });
      toast.success(form.sendReply ? 'Reply queued and message updated.' : 'Message updated.');
      setSelected(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not update this message.'));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'From',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.8, fontWeight: 600 }}>{row.name}</Typography>
          <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{row.email}{row.phone ? ` · ${row.phone}` : ''}</Typography>
        </Box>
      ),
    },
    {
      key: 'subject',
      label: 'Subject & message',
      render: (row) => (
        <Box sx={{ maxWidth: 360 }}>
          <Typography noWrap sx={{ fontSize: 12.2, fontWeight: 600 }}>{row.subject}</Typography>
          <Typography noWrap sx={{ fontSize: 11.2, color: 'text.secondary' }}>{row.message}</Typography>
        </Box>
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    {
      key: 'email_status',
      label: 'Email',
      render: (row) => (
        <Typography sx={{ fontSize: 11.5, color: row.email_status === 'failed' ? 'error.main' : 'text.secondary', textTransform: 'capitalize' }}>
          {row.email_status || '—'}
        </Typography>
      ),
    },
    { key: 'assigned_name', label: 'Owner', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.assigned_name || 'Unassigned'}</Typography> },
    { key: 'created_at', label: 'Received', render: (row) => <Typography sx={{ fontSize: 11.6 }}>{dateTime(row.created_at)}</Typography> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Button size="small" onClick={(event) => { event.stopPropagation(); open(row); }}>Open</Button>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="People & access"
      title="Contact inbox"
      text="Review enquiries from the contact form. You can reply directly to the notification in your inbox."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search name, email or subject"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 170 }}>
          <MenuItem value="">All statuses</MenuItem>
          {CONTACT_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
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
        emptyTitle="Inbox is empty"
        emptyText="Messages sent through the contact page will appear here."
        minWidth={1000}
      />

      <AdminDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        maxWidth="md"
        title={selected ? selected.subject : 'Message'}
        subtitle={selected ? `${selected.name} · ${selected.email}${selected.phone ? ` · ${selected.phone}` : ''} · ${dateTime(selected.created_at)}` : ''}
        actions={(
          <>
            <Button onClick={() => setSelected(null)} disabled={saving}>Close</Button>
            {can('contact:write') && (
              <Button variant="contained" onClick={save} disabled={saving} startIcon={<MarkEmailReadOutlinedIcon sx={{ fontSize: 16 }} />}>
                {saving ? 'Saving…' : form.sendReply ? 'Save & send reply' : 'Save message'}
              </Button>
            )}
          </>
        )}
      >
        {selected && (
          <Stack spacing={2}>
            <Box sx={{ p: 1.6, borderRadius: '9px', border: '1px solid rgba(200,162,74,0.14)' }}>
              <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Message</Typography>
              <Typography sx={{ fontSize: 13, whiteSpace: 'pre-wrap', mt: 0.5 }}>{selected.message}</Typography>
              {selected.consent && (
                <Typography sx={{ fontSize: 10.6, color: 'text.secondary', mt: 1 }}>The visitor agreed to be contacted about this enquiry.</Typography>
              )}
            </Box>
            {selected.response && (
              <Box sx={{ p: 1.4, borderRadius: '8px', bgcolor: 'rgba(255,255,255,0.02)' }}>
                <Typography sx={{ fontSize: 10.5, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'text.secondary' }}>Previous reply</Typography>
                <Typography sx={{ fontSize: 12, mt: 0.4, whiteSpace: 'pre-wrap' }}>{selected.response}</Typography>
              </Box>
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
              <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} fullWidth>
                {CONTACT_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
              </TextField>
              <TextField select label="Assigned to" value={form.assignedTo} onChange={(event) => setForm({ ...form, assignedTo: event.target.value })} fullWidth>
                <MenuItem value="">Unassigned</MenuItem>
                {team.map((member) => <MenuItem key={member.id} value={member.id}>{member.full_name} · {titleize(member.role_key)}</MenuItem>)}
              </TextField>
            </Stack>
            <TextField
              label="Reply" multiline minRows={4} value={form.response}
              onChange={(event) => setForm({ ...form, response: event.target.value })}
              helperText={settings.customerEmailEnabled ? "Choose whether to email this reply or save it here." : "Reply from your email inbox. This field only saves a copy."}
            />
            {settings.customerEmailEnabled && (
              <FormControlLabel
                control={<Checkbox checked={form.sendReply} onChange={(event) => setForm({ ...form, sendReply: event.target.checked })} />}
                label={<Typography sx={{ fontSize: 12.5 }}>Email this reply to {selected.email}</Typography>}
              />
            )}
          </Stack>
        )}
      </AdminDialog>
    </AdminPage>
  );
}
