export const money = (value, opts = {}) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0, ...opts,
  }).format(Number(value) || 0);

export const money2 = (value) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(value) || 0);

export const number = (value) => new Intl.NumberFormat('en-US').format(Number(value) || 0);

export const dateShort = (value) =>
  value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

export const dateTime = (value) =>
  value ? new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const dayMonth = (value) =>
  value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';

export const toInputDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 10);
};

export const toInputDateTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 16);
};

export const titleize = (value = '') =>
  String(value).replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((n) => n[0]?.toUpperCase()).join('') || 'A';

export const vehicleName = (v) => (v ? `${v.year ? `${v.year} ` : ''}${v.make || ''} ${v.model || ''}`.trim() : '');

const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg,#1d1a12 0%,#0c0c0c 55%,#2a2113 100%)',
  'linear-gradient(135deg,#12161c 0%,#08090b 60%,#1d1a12 100%)',
  'linear-gradient(135deg,#201a1a 0%,#0a0a0a 50%,#1a1509 100%)',
];

export function imageFor(vehicle) {
  if (!vehicle) return null;
  if (vehicle.main_image) return vehicle.main_image;
  if (Array.isArray(vehicle.images) && vehicle.images[0]) return vehicle.images[0];
  if (typeof vehicle.images === 'string') {
    try {
      const arr = JSON.parse(vehicle.images);
      if (arr?.[0]) return arr[0];
    } catch { /* ignore */ }
  }
  return null;
}

export function gradientFor(seed = 0) {
  return FALLBACK_GRADIENTS[Math.abs(Number(seed) || 0) % FALLBACK_GRADIENTS.length];
}

export const statusColor = (status) => {
  const map = {
    completed: 'success', active: 'success', confirmed: 'success', paid: 'success', verified: 'success', delivered: 'success', sent: 'success',
    pending: 'warning', awaiting_payment: 'warning', pending_verification: 'warning', requested: 'warning', processing: 'warning', deposit_paid: 'warning', ready_for_pickup: 'warning', return_inspection: 'warning',
    cancelled: 'error', rejected: 'error', failed: 'error', suspended: 'error', no_show: 'error', sold: 'default',
    available: 'info', draft: 'default', archived: 'default', new: 'info', read: 'default', replied: 'success',
  };
  return map[status] || 'default';
};

export const fileUrl = (url) => {
  if (!url) return '';
  if (/^https?:/.test(url)) return url;
  const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/api$/, '');
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};
