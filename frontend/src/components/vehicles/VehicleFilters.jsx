import { Box, Button, Divider, MenuItem, Slider, Stack, TextField, Typography, FormControlLabel, Checkbox } from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';

export default function VehicleFilters({ value, onChange, filters, onReset }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const prices = filters?.prices || {};
  const min = Math.floor(Number(prices.min_rent) || 0);
  const max = Math.ceil(Number(prices.max_rent) || 500);
  const range = [value.minPrice ? Number(value.minPrice) : min, value.maxPrice ? Number(value.maxPrice) : max];

  return (
    <Box sx={{ p: { xs: 2, md: 2.6 }, borderRadius: '14px', border: '1px solid rgba(200,162,74,0.16)', background: '#101010', position: { md: 'sticky' }, top: 96 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography sx={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 23 }}>Refine</Typography>
        <Button size="small" onClick={onReset} startIcon={<RestartAltIcon sx={{ fontSize: 15 }} />} sx={{ fontSize: 11, color: 'text.secondary' }}>Reset</Button>
      </Stack>

      <TextField
        select fullWidth size="small" label="Sort by"
        value={value.sort || 'newest'}
        onChange={(e) => set({ sort: e.target.value })}
        sx={{ mb: 2.4 }}
      >
        <MenuItem value="newest">Newest arrivals</MenuItem>
        <MenuItem value="price_asc">Price · low to high</MenuItem>
        <MenuItem value="price_desc">Price · high to low</MenuItem>
        <MenuItem value="rating">Highest rated</MenuItem>
        <MenuItem value="year_desc">Newest model year</MenuItem>
      </TextField>

      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', mb: 2.4 }} />

      <Typography sx={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'gold', mb: 1.4 }}>Category</Typography>
      <Stack spacing={0.4} sx={{ mb: 2.4, maxHeight: 220, overflowY: 'auto', pr: 0.5 }}>
        <FormControlLabel
          control={<Checkbox size="small" checked={!value.category} onChange={() => set({ category: '' })} />}
          label={<Typography sx={{ fontSize: 13 }}>All categories</Typography>}
        />
        {(filters?.categories || []).map((c) => (
          <FormControlLabel
            key={c.category}
            control={<Checkbox size="small" checked={value.category === c.category} onChange={() => set({ category: value.category === c.category ? '' : c.category })} />}
            label={<Stack direction="row" justifyContent="space-between" sx={{ width: '100%' }}><Typography sx={{ fontSize: 13 }}>{c.category}</Typography><Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{c.count}</Typography></Stack>}
            sx={{ mr: 0 }}
          />
        ))}
      </Stack>

      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', mb: 2.4 }} />

      <Typography sx={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'gold', mb: 1.2 }}>Price per day</Typography>
      <Box sx={{ px: 1 }}>
        <Slider
          value={range}
          min={min}
          max={max}
          valueLabelDisplay="auto"
          valueLabelFormat={(v) => `$${v}`}
          onChange={(_, v) => set({ minPrice: v[0], maxPrice: v[1] })}
          sx={{ color: 'gold' }}
        />
      </Box>
      <Stack direction="row" justifyContent="space-between" sx={{ mb: 2.4 }}>
        <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>${range[0]}</Typography>
        <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>${range[1]}+</Typography>
      </Stack>

      <Divider sx={{ borderColor: 'rgba(200,162,74,0.12)', mb: 2.4 }} />

      <TextField select fullWidth size="small" label="Transmission" value={value.transmission || ''} onChange={(e) => set({ transmission: e.target.value })} sx={{ mb: 1.6 }}>
        <MenuItem value="">Any</MenuItem>
        {(filters?.transmissions || []).map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
      </TextField>
      <TextField select fullWidth size="small" label="Fuel" value={value.fuel || ''} onChange={(e) => set({ fuel: e.target.value })} sx={{ mb: 1.6 }}>
        <MenuItem value="">Any</MenuItem>
        {(filters?.fuels || []).map((f) => <MenuItem key={f} value={f}>{f}</MenuItem>)}
      </TextField>
      <TextField select fullWidth size="small" label="Seats" value={value.seats || ''} onChange={(e) => set({ seats: e.target.value })}>
        <MenuItem value="">Any</MenuItem>
        {[2, 4, 5, 7].map((s) => <MenuItem key={s} value={s}>{s}+ seats</MenuItem>)}
      </TextField>
    </Box>
  );
}
