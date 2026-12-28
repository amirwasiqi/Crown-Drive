import { useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, Chip, CircularProgress, Divider, MenuItem, Skeleton, Stack,
  TextField, Typography,
} from '@mui/material';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import DownloadIcon from '@mui/icons-material/Download';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import DashPage from '../../components/dashboard/DashPage';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort, titleize, toInputDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

const DOC_TYPES = [
  { value: 'license', label: "Driver's licence" },
  { value: 'insurance', label: 'Proof of insurance' },
  { value: 'id', label: 'Government ID' },
  { value: 'other', label: 'Other supporting document' },
];

const STATUS_COPY = {
  verified: 'Your licence is verified — you are cleared to collect vehicles.',
  pending: 'Your details are awaiting review by our rental team.',
  rejected: 'Some details could not be verified. Update them and re-upload your documents.',
  expired: 'Your licence appears to be expired. Please update it before your next rental.',
};

export default function DashboardDriver() {
  useDocumentTitle('Driver profile');
  const toast = useToast();
  const fileRef = useRef(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState('license');
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    licenseNumber: '', licenseRegion: '', licenseExpiresAt: '', dateOfBirth: '',
    line1: '', city: '', state: '', zip: '',
  });

  const load = () => {
    setLoading(true);
    api.get('/account/driver')
      .then((res) => {
        const payload = res.data.data;
        setData(payload);
        const d = payload.driver || {};
        const address = typeof d.address === 'string' ? safeParse(d.address) : d.address || {};
        setForm({
          licenseNumber: d.license_number || '',
          licenseRegion: d.license_region || '',
          licenseExpiresAt: d.license_expires_at ? toInputDate(d.license_expires_at) : '',
          dateOfBirth: d.date_of_birth ? toInputDate(d.date_of_birth) : '',
          line1: address.line1 || '',
          city: address.city || '',
          state: address.state || '',
          zip: address.zip || '',
        });
      })
      .catch((err) => setError(apiError(err, 'We could not load your driver profile.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (event) => {
    event.preventDefault();
    setError('');
    if (form.licenseNumber.trim().length < 3) { setError('Enter your licence number.'); return; }
    if (form.licenseRegion.trim().length < 2) { setError('Enter the issuing region or state.'); return; }
    if (!form.licenseExpiresAt) { setError('Enter your licence expiry date.'); return; }
    setSaving(true);
    try {
      await api.put('/account/driver', {
        licenseNumber: form.licenseNumber.trim(),
        licenseRegion: form.licenseRegion.trim(),
        licenseExpiresAt: form.licenseExpiresAt,
        dateOfBirth: form.dateOfBirth || undefined,
        address: {
          line1: form.line1.trim() || undefined,
          city: form.city.trim() || undefined,
          state: form.state.trim() || undefined,
          zip: form.zip.trim() || undefined,
        },
      });
      toast.success('Driver details saved');
      load();
    } catch (err) {
      setError(apiError(err, 'We could not save your driver details.'));
    } finally {
      setSaving(false);
    }
  };

  const upload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    const body = new FormData();
    files.slice(0, 4).forEach((f) => body.append('files', f));
    body.append('type', docType);
    setUploading(true);
    try {
      await api.post('/account/driver/documents', body);
      toast.success(`${files.length} document${files.length > 1 ? 's' : ''} uploaded for review`);
      load();
    } catch (err) {
      toast.error(apiError(err, 'We could not upload those documents. Save your licence details first.'));
    } finally {
      setUploading(false);
    }
  };

  const download = async (doc) => {
    setDownloading(doc.id);
    try {
      const res = await api.get(`/account/driver/documents/${doc.id}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.type}-${doc.id.slice(0, 8)}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiError(err, 'That document is no longer available.'));
    } finally {
      setDownloading('');
    }
  };

  const driver = data?.driver;
  const documents = data?.documents || [];
  const status = driver?.status || 'pending';

  return (
    <DashPage
      eyebrow="Rental compliance"
      title="Driver profile"
      text="We verify every driver before handover. Keep your licence current and upload clear documents to avoid delays at pickup."
    >
      {error && <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.4 }}>{error}</Alert>}

      {loading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={110} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
          <Skeleton variant="rounded" height={360} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
        </Stack>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.4fr 1fr' }, gap: { xs: 2.6, md: 3.4 }, alignItems: 'start' }}>
          <Stack spacing={2.6}>
            <Box
              sx={{
                p: 2.6, borderRadius: '14px',
                border: '1px solid rgba(200,162,74,0.18)',
                background: 'linear-gradient(140deg, rgba(200,162,74,0.1), rgba(200,162,74,0.01) 60%), #0e0e0e',
              }}
            >
              <Stack direction="row" spacing={1.6} alignItems="flex-start">
                <VerifiedUserIcon sx={{ color: 'gold', fontSize: 28, mt: 0.2 }} />
                <Box sx={{ flex: 1 }}>
                  <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap">
                    <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 24 }}>Verification status</Typography>
                    <StatusChip status={status} />
                  </Stack>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.8, lineHeight: 1.7 }}>
                    {STATUS_COPY[status] || 'Complete your details below so our team can review them.'}
                  </Typography>
                  {driver?.license_expires_at && (
                    <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mt: 1 }}>
                      Licence expires {dateShort(driver.license_expires_at)}
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Box>

            <Box sx={{ p: { xs: 2.4, md: 3 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
              <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 26, mb: 0.5 }}>Licence details</Typography>
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2.6 }}>
                Use the exact details printed on your current driving licence.
              </Typography>

              <Box component="form" onSubmit={save} noValidate>
                <Stack spacing={2.2}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth label="Licence number" value={form.licenseNumber} onChange={(e) => set({ licenseNumber: e.target.value })} required />
                    <TextField fullWidth label="Issuing state / region" value={form.licenseRegion} onChange={(e) => set({ licenseRegion: e.target.value })} placeholder="California" required />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      fullWidth type="date" label="Licence expires" value={form.licenseExpiresAt}
                      onChange={(e) => set({ licenseExpiresAt: e.target.value })}
                      InputLabelProps={{ shrink: true }} required
                    />
                    <TextField
                      fullWidth type="date" label="Date of birth" value={form.dateOfBirth}
                      onChange={(e) => set({ dateOfBirth: e.target.value })}
                      InputLabelProps={{ shrink: true }}
                      helperText="Must meet the minimum rental age."
                    />
                  </Stack>

                  <Divider sx={{ borderColor: 'rgba(200,162,74,0.1)' }} />
                  <Typography sx={{ fontSize: 11, letterSpacing: '0.18em', textTransform: 'uppercase', color: 'text.secondary' }}>
                    Home address
                  </Typography>

                  <TextField fullWidth label="Street address" value={form.line1} onChange={(e) => set({ line1: e.target.value })} />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField fullWidth label="City" value={form.city} onChange={(e) => set({ city: e.target.value })} />
                    <TextField fullWidth label="State" value={form.state} onChange={(e) => set({ state: e.target.value })} sx={{ maxWidth: { sm: 160 } }} />
                    <TextField fullWidth label="ZIP" value={form.zip} onChange={(e) => set({ zip: e.target.value })} sx={{ maxWidth: { sm: 150 } }} />
                  </Stack>

                  <Box>
                    <Button type="submit" variant="contained" disabled={saving}>
                      {saving ? <CircularProgress size={18} sx={{ color: '#080808' }} /> : 'Save driver details'}
                    </Button>
                  </Box>
                </Stack>
              </Box>
            </Box>
          </Stack>

          <Stack spacing={2.6}>
            <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.14)', bgcolor: '#0e0e0e' }}>
              <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mb: 1.4 }}>
                <CloudUploadOutlinedIcon sx={{ color: 'gold', fontSize: 22 }} />
                <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>Documents</Typography>
              </Stack>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.7, mb: 2 }}>
                JPG, PNG or PDF, up to 8 MB each. Files are stored privately and visible only to you and authorised staff.
              </Typography>

              <TextField select fullWidth size="small" label="Document type" value={docType} onChange={(e) => setDocType(e.target.value)} sx={{ mb: 1.6 }}>
                {DOC_TYPES.map((t) => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
              </TextField>

              <Button
                fullWidth variant="outlined" startIcon={<CloudUploadOutlinedIcon />}
                onClick={() => fileRef.current?.click()} disabled={uploading}
              >
                {uploading ? <CircularProgress size={18} sx={{ color: '#C8A24A' }} /> : 'Upload documents'}
              </Button>
              <input
                ref={fileRef} type="file" multiple hidden
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={upload}
              />

              <Divider sx={{ my: 2.2, borderColor: 'rgba(200,162,74,0.1)' }} />

              {documents.length === 0 ? (
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary', py: 2, textAlign: 'center' }}>
                  No documents uploaded yet.
                </Typography>
              ) : (
                <Stack spacing={1.1}>
                  {documents.map((doc) => (
                    <Box key={doc.id} sx={{ p: 1.4, borderRadius: '9px', border: '1px solid rgba(200,162,74,0.1)', bgcolor: 'rgba(255,255,255,0.015)' }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>
                            {titleize(doc.type)}
                          </Typography>
                          <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>
                            Uploaded {dateShort(doc.uploaded_at)}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={0.8} alignItems="center">
                          <Chip
                            size="small" label={titleize(doc.status)} variant="outlined"
                            sx={{
                              height: 20, fontSize: 10,
                              borderColor: doc.status === 'verified' ? 'rgba(127,183,126,0.5)' : doc.status === 'rejected' ? 'rgba(217,108,108,0.5)' : 'rgba(224,164,88,0.5)',
                              color: doc.status === 'verified' ? 'success.main' : doc.status === 'rejected' ? 'error.main' : 'warning.main',
                            }}
                          />
                          <Button size="small" sx={{ minWidth: 0, px: 0.8 }} onClick={() => download(doc)} disabled={downloading === doc.id}>
                            {downloading === doc.id ? <CircularProgress size={14} sx={{ color: '#C8A24A' }} /> : <DownloadIcon sx={{ fontSize: 16 }} />}
                          </Button>
                        </Stack>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>

            <Box sx={{ p: 2.6, borderRadius: '14px', border: '1px dashed rgba(200,162,74,0.22)' }}>
              <Stack direction="row" spacing={1.1} alignItems="flex-start">
                <InfoOutlinedIcon sx={{ color: 'gold', fontSize: 19, mt: 0.2 }} />
                <Box>
                  <Typography sx={{ fontSize: 13, fontWeight: 600, mb: 0.5 }}>What we check</Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.8 }}>
                    Licence validity, minimum age, driving history and identity. Reviews are usually completed within one business day
                    and you will receive a notification when your status changes.
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Stack>
        </Box>
      )}
    </DashPage>
  );
}

function safeParse(value) {
  try { return JSON.parse(value) || {}; } catch { return {}; }
}
