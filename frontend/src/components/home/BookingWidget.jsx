import { useEffect, useState } from 'react';
import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import EventIcon from '@mui/icons-material/Event';
import PlaceIcon from '@mui/icons-material/Place';
import { useNavigate } from 'react-router-dom';
import { publicApi } from '../../lib/api';

function isoDaysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function BookingWidget({ compact = false }) {
  const navigate = useNavigate();
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState({
    pickup: isoDaysFromNow(3),
    return: isoDaysFromNow(7),
    branch: '',
  });

  useEffect(() => {
    publicApi.branches().then((res) => setBranches(res.data.data || [])).catch(() => {});
  }, []);

  const submit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (form.pickup) params.set('pickup', form.pickup);
    if (form.return) params.set('return', form.return);
    if (form.branch) params.set('branch', form.branch);
    navigate(`/rentals?${params.toString()}`);
  };

  return (
    <Box
      component="form"
      onSubmit={submit}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: '1fr 1fr 1.2fr auto' },
        gap: 2,
        p: { xs: 2, md: 2 },
        borderRadius: '14px',
        background: 'rgba(13,13,13,0.86)',
        backdropFilter: 'blur(18px)',
        border: '1px solid rgba(200,162,74,0.24)',
        boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
        alignItems: 'center',
      }}
    >
      <TextField
        label="Pick-up"
        required inputProps={{ min: isoDaysFromNow(0) }}
        type="date"
        value={form.pickup}
        onChange={(e) => setForm({ ...form, pickup: e.target.value })}
        fullWidth
        InputLabelProps={{ shrink: true }}
        InputProps={{ startAdornment: <EventIcon sx={{ fontSize: 17, mr: 1, color: 'gold' }} /> }}
      />
      <TextField
        label="Return"
        required inputProps={{ min: form.pickup }}
        type="date"
        value={form.return}
        onChange={(e) => setForm({ ...form, return: e.target.value })}
        fullWidth
        InputLabelProps={{ shrink: true }}
        InputProps={{ startAdornment: <EventIcon sx={{ fontSize: 17, mr: 1, color: 'gold' }} /> }}
      />
      <TextField
        select
        label="Pick-up branch"
        InputLabelProps={{ shrink: true }}
        SelectProps={{ displayEmpty: true }}
        value={form.branch}
        onChange={(e) => setForm({ ...form, branch: e.target.value })}
        fullWidth
        InputProps={{ startAdornment: <PlaceIcon sx={{ fontSize: 17, mr: 1, color: 'gold' }} /> }}
      >
        <MenuItem value="">Any location</MenuItem>
        {branches.map((b) => (
          <MenuItem key={b.id} value={b.id}>{b.city}, {b.state}</MenuItem>
        ))}
      </TextField>
      <Button type="submit" variant="contained" startIcon={<SearchIcon />} sx={{ height: 44, px: 3.4, whiteSpace: 'nowrap' }}>
        Search fleet
      </Button>
      {!compact && (
        <Typography sx={{ gridColumn: '1 / -1', fontSize: 11, color: 'text.secondary', mt: 0.2 }}>
          Free cancellation up to 24 hours before pick-up · Minimum age 21 · No hidden fees
        </Typography>
      )}
    </Box>
  );
}
