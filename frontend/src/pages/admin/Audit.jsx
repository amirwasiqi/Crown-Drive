import { useState } from 'react';
import {
  Box, InputAdornment, Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AdminPage from '../../components/admin/AdminPage';
import useAdminList from '../../components/admin/useAdminList';
import DataTable from '../../components/ui/DataTable';
import { useDocumentTitle } from '../../components/ui/Common';
import { dateTime, titleize } from '../../lib/format';

export default function AdminAudit() {
  useDocumentTitle('Audit log');
  const list = useAdminList('/admin/audit', { initialParams: { action: '' } });
  const [action, setAction] = useState('');

  const onActionChange = (value) => {
    setAction(value);
    list.update({ action: value });
  };

  const columns = [
    {
      key: 'created_at',
      label: 'When',
      render: (row) => <Typography sx={{ fontSize: 11.8, whiteSpace: 'nowrap' }}>{dateTime(row.created_at)}</Typography>,
    },
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <Typography sx={{ fontSize: 12.2, fontFamily: 'monospace', color: '#E6CD8A' }}>{row.action}</Typography>
      ),
    },
    {
      key: 'actor',
      label: 'Actor',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.2 }}>{row.actor_name || 'System'}</Typography>
          {row.actor_email && <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{row.actor_email}</Typography>}
        </Box>
      ),
    },
    {
      key: 'entity',
      label: 'Entity',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12, textTransform: 'capitalize' }}>{titleize(row.entity || '—')}</Typography>
          {row.entity_id && (
            <Typography sx={{ fontSize: 10, color: 'text.secondary', fontFamily: 'monospace' }}>{String(row.entity_id).slice(0, 12)}…</Typography>
          )}
        </Box>
      ),
    },
    {
      key: 'meta',
      label: 'Details',
      render: (row) => {
        if (!row.meta || Object.keys(row.meta || {}).length === 0) {
          return <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>—</Typography>;
        }
        const json = JSON.stringify(row.meta);
        return (
          <Tooltip title={<Box component="pre" sx={{ m: 0, fontSize: 10.5, whiteSpace: 'pre-wrap', maxWidth: 420 }}>{JSON.stringify(row.meta, null, 2)}</Box>} arrow>
            <Typography noWrap sx={{ fontSize: 11, color: 'text.secondary', fontFamily: 'monospace', maxWidth: 300 }}>
              {json.length > 70 ? `${json.slice(0, 70)}…` : json}
            </Typography>
          </Tooltip>
        );
      },
    },
    {
      key: 'ip',
      label: 'IP',
      render: (row) => <Typography sx={{ fontSize: 11, color: 'text.secondary', fontFamily: 'monospace' }}>{row.ip || '—'}</Typography>,
    },
  ];

  return (
    <AdminPage
      eyebrow="Platform"
      title="Audit log"
      text="An immutable trail of every administrative action — who changed what, when and from where."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Filter by action, e.g. reservation or login"
          value={action}
          onChange={(event) => onActionChange(event.target.value)}
          sx={{ flex: 1, minWidth: 240 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
      </Stack>

      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        page={list.meta.page}
        pages={list.meta.pages}
        total={list.meta.total}
        onPageChange={list.setPage}
        emptyTitle="No audit entries"
        emptyText="Administrative actions will be recorded here."
        minWidth={1040}
      />
    </AdminPage>
  );
}
