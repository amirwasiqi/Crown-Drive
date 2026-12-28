import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, Divider, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { DRIVER_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, dateTime, titleize } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

async function openPrivateFile(url) {
  const res = await api.get(url, { responseType: 'blob' });
  const blobUrl = URL.createObjectURL(res.data);
  window.open(blobUrl, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

export default function AdminDrivers() {
  useDocumentTitle('Driver verification');
  const toast = useToast();
  const list = useAdminList('/admin/drivers', { initialParams: { status: '', search: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const openDriver = async (driver) => {
    setLoadingDetail(true);
    try {
      const res = await api.get(`/admin/drivers/${driver.id}`);
      setDetail(res.data.data);
    } catch (err) {
      toast.error(apiError(err, 'We could not load this driver.'));
    } finally {
      setLoadingDetail(false);
    }
  };

  const setDriverStatus = async (status) => {
    if (!detail?.driver) return;
    setBusy(true);
    try {
      await api.patch(`/admin/drivers/${detail.driver.id}`, { status });
      toast.success(`Driver marked ${status}.`);
      setDetail((prev) => ({ ...prev, driver: { ...prev.driver, status } }));
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not update this driver.'));
    } finally {
      setBusy(false);
    }
  };

  const reviewDocument = async (doc, status) => {
    setBusy(true);
    try {
      await api.patch(`/admin/documents/${doc.id}`, { status });
      toast.success(`Document ${status}.`);
      setDetail((prev) => ({
        ...prev,
        documents: prev.documents.map((item) => (item.id === doc.id ? { ...item, status } : item)),
      }));
    } catch (err) {
      toast.error(apiError(err, 'We could not review this document.'));
    } finally {
      setBusy(false);
    }
  };

  const viewDocument = async (doc) => {
    try {
      await openPrivateFile(`/account/driver/documents/${doc.id}/file`);
    } catch (err) {
      toast.error(apiError(err, 'We could not open this document.'));
    }
  };

  const columns = [
    {
      key: 'full_name',
      label: 'Driver',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12.8, fontWeight: 600 }}>{row.full_name}</Typography>
          <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{row.email}</Typography>
          {row.phone && <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{row.phone}</Typography>}
        </Box>
      ),
    },
    {
      key: 'license_number',
      label: 'Licence',
      render: (row) => (
        <Box>
          <Typography sx={{ fontSize: 12 }}>{row.license_number || '—'}</Typography>
          <Typography sx={{ fontSize: 10.8, color: 'text.secondary' }}>{row.license_region || ''}{row.license_expires_at ? ` · exp ${dateShort(row.license_expires_at)}` : ''}</Typography>
        </Box>
      ),
    },
    { key: 'document_count', label: 'Documents', align: 'center', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.document_count || 0}</Typography> },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    { key: 'created_at', label: 'Submitted', render: (row) => <Typography sx={{ fontSize: 12 }}>{dateShort(row.created_at)}</Typography> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Button size="small" startIcon={<VisibilityOutlinedIcon sx={{ fontSize: 15 }} />} onClick={(event) => { event.stopPropagation(); openDriver(row); }}>
          Review
        </Button>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Operations"
      title="Driver verification"
      text="Review licence details and uploaded documents before approving customers for instant booking."
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search name, email or licence"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 160 }}>
          <MenuItem value="">All statuses</MenuItem>
          {DRIVER_STATUSES.map((status) => <MenuItem key={status} value={status}>{titleize(status)}</MenuItem>)}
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
        onRowClick={openDriver}
        emptyTitle="No drivers to review"
        emptyText="Drivers appear here once they submit their licence details."
        minWidth={900}
      />

      <AdminDialog
        open={Boolean(detail) || loadingDetail}
        onClose={() => setDetail(null)}
        maxWidth="md"
        title={detail ? detail.driver.full_name : 'Driver'}
        subtitle={detail ? `${detail.driver.email}${detail.driver.phone ? ` · ${detail.driver.phone}` : ''}` : ''}
        actions={detail && (
          <>
            <Button onClick={() => setDriverStatus('rejected')} color="error" disabled={busy}>Reject</Button>
            <Button onClick={() => setDriverStatus('pending')} disabled={busy}>Mark pending</Button>
            <Button variant="contained" onClick={() => setDriverStatus('verified')} disabled={busy}>
              {busy ? 'Saving…' : 'Verify driver'}
            </Button>
          </>
        )}
      >
        {detail && (
          <Stack spacing={2.2}>
            <Stack direction="row" spacing={1.4} alignItems="center">
              <StatusChip status={detail.driver.status} />
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                {detail.driver.verified_at ? `Verified ${dateTime(detail.driver.verified_at)}` : 'Not yet verified'}
              </Typography>
            </Stack>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.6 }}>
              <AdminCard title="Licence" dense sx={{ p: 0 }}>
                <Box sx={{ p: 1.8 }}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>{detail.driver.license_number || 'No licence number'}</Typography>
                  <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Region: {detail.driver.license_region || '—'}</Typography>
                  <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Expires: {detail.driver.license_expires_at ? dateShort(detail.driver.license_expires_at) : '—'}</Typography>
                  <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Date of birth: {detail.driver.date_of_birth ? dateShort(detail.driver.date_of_birth) : '—'}</Typography>
                </Box>
              </AdminCard>
              <AdminCard title="Address" dense sx={{ p: 0 }}>
                <Box sx={{ p: 1.8 }}>
                  {detail.driver.address && typeof detail.driver.address === 'object' ? (
                    <Typography sx={{ fontSize: 11.8, color: 'text.secondary', whiteSpace: 'pre-wrap' }}>
                      {Object.entries(detail.driver.address).filter(([, value]) => value).map(([key, value]) => `${titleize(key)}: ${value}`).join('\n')}
                    </Typography>
                  ) : (
                    <Typography sx={{ fontSize: 11.8, color: 'text.secondary' }}>No address on file.</Typography>
                  )}
                </Box>
              </AdminCard>
            </Box>

            <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)' }} />

            <Box>
              <Typography sx={{ fontWeight: 600, fontSize: 13, mb: 1 }}>Documents</Typography>
              {detail.documents.length === 0 ? (
                <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>No documents uploaded.</Typography>
              ) : (
                <Stack spacing={1}>
                  {detail.documents.map((doc) => (
                    <Stack
                      key={doc.id}
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                      alignItems={{ sm: 'center' }}
                      justifyContent="space-between"
                      sx={{ p: 1.4, borderRadius: '9px', border: '1px solid rgba(200,162,74,0.14)' }}
                    >
                      <Box>
                        <Typography sx={{ fontSize: 12.3, textTransform: 'capitalize' }}>{doc.type.replace(/_/g, ' ')}</Typography>
                        <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>Uploaded {dateTime(doc.uploaded_at)}</Typography>
                      </Box>
                      <Stack direction="row" spacing={0.8} alignItems="center" flexWrap="wrap">
                        <StatusChip status={doc.status} />
                        <Button size="small" onClick={() => viewDocument(doc)}>View</Button>
                        <Button size="small" color="success" onClick={() => reviewDocument(doc, 'approved')} disabled={busy}>Approve</Button>
                        <Button size="small" color="error" onClick={() => reviewDocument(doc, 'rejected')} disabled={busy}>Reject</Button>
                      </Stack>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        )}
      </AdminDialog>
    </AdminPage>
  );
}
