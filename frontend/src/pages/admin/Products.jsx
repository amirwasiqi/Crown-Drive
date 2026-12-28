import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, Chip, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import { PRODUCT_STATUSES } from '../../components/admin/options';
import DataTable from '../../components/ui/DataTable';
import SmartImage from '../../components/ui/SmartImage';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { StatusChip, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { money2 } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const emptyForm = () => ({
  name: '', categoryId: '', description: '', price: '', compareAtPrice: '', stock: 0, sku: '',
  images: '', specs: '{}', featured: false, status: 'active',
});

const splitList = (value) => String(value || '').split(/[\n,]+/).map((item) => item.trim()).filter(Boolean);

export default function AdminProducts() {
  useDocumentTitle('Products');
  const { can } = useAuth();
  const toast = useToast();
  const list = useAdminList('/admin/products', { initialParams: { search: '', status: '', category: '' } });

  const [search, setSearch] = useState('');
  const firstRender = useRef(true);
  const [categories, setCategories] = useState([]);
  const [target, setTarget] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);

  useEffect(() => {
    api.get('/admin/product-categories')
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return undefined; }
    const timer = setTimeout(() => list.update({ search }), 320);
    return () => clearTimeout(timer);
  }, [search, list.update]);

  const openCreate = () => {
    setTarget('new');
    setForm(emptyForm());
  };

  const openEdit = (row) => {
    setTarget(row);
    setForm({
      name: row.name || '',
      categoryId: row.category_id || '',
      description: row.description || '',
      price: row.price ?? '',
      compareAtPrice: row.compare_at_price ?? '',
      stock: row.stock ?? 0,
      sku: row.sku || '',
      images: Array.isArray(row.images) ? row.images.join('\n') : '',
      specs: JSON.stringify(row.specs || {}, null, 2),
      featured: Boolean(row.featured),
      status: row.status || 'active',
    });
  };

  const submit = async () => {
    if (!form.name.trim() || !form.price || Number(form.price) <= 0) {
      toast.error('A product name and a positive price are required.');
      return;
    }
    let specs;
    try {
      specs = form.specs.trim() ? JSON.parse(form.specs) : {};
    } catch {
      toast.error('Specifications must be valid JSON.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        categoryId: form.categoryId || null,
        description: form.description,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice === '' ? null : Number(form.compareAtPrice),
        stock: Number(form.stock) || 0,
        sku: form.sku,
        images: splitList(form.images),
        specs,
        featured: form.featured,
        status: form.status,
      };
      if (target === 'new') {
        await api.post('/admin/products', payload);
        toast.success('Product created.');
      } else {
        await api.patch(`/admin/products/${target.id}`, payload);
        toast.success('Product updated.');
      }
      setTarget(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not save this product.'));
    } finally {
      setSaving(false);
    }
  };

  const archive = async () => {
    if (!archiveTarget) return;
    try {
      await api.delete(`/admin/products/${archiveTarget.id}`);
      toast.success('Product archived.');
      setArchiveTarget(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not archive this product.'));
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Product',
      render: (row) => (
        <Stack direction="row" spacing={1.4} alignItems="center">
          <Box sx={{ width: 46, borderRadius: '6px', overflow: 'hidden', flexShrink: 0 }}>
            <SmartImage src={Array.isArray(row.images) ? row.images[0] : null} alt={row.name} ratio="1/1" seed={row.name?.length || 0} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 12.8, fontWeight: 600 }}>{row.name}</Typography>
            <Typography sx={{ fontSize: 10.6, color: 'text.secondary' }}>{row.sku}</Typography>
          </Box>
        </Stack>
      ),
    },
    { key: 'category_name', label: 'Category', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.category_name || '—'}</Typography> },
    {
      key: 'price',
      label: 'Price',
      align: 'right',
      render: (row) => (
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ fontSize: 12.6, color: '#E6CD8A', fontWeight: 600 }}>{money2(row.price)}</Typography>
          {row.compare_at_price && (
            <Typography sx={{ fontSize: 10.5, color: 'text.secondary', textDecoration: 'line-through' }}>{money2(row.compare_at_price)}</Typography>
          )}
        </Box>
      ),
    },
    {
      key: 'stock',
      label: 'Stock',
      align: 'center',
      render: (row) => (
        <Chip
          size="small"
          label={Number(row.stock) === 0 ? 'Out' : `${row.stock}`}
          sx={{
            height: 21, fontSize: 10.5,
            bgcolor: Number(row.stock) === 0 ? 'rgba(217,108,108,0.16)' : Number(row.stock) <= 10 ? 'rgba(224,164,88,0.16)' : 'rgba(127,183,126,0.14)',
            color: Number(row.stock) === 0 ? 'error.main' : Number(row.stock) <= 10 ? 'warning.main' : '#7FB77E',
          }}
        />
      ),
    },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    {
      key: 'featured',
      label: 'Featured',
      align: 'center',
      render: (row) => (row.featured ? <Chip size="small" label="Yes" sx={{ height: 20, fontSize: 10, bgcolor: 'rgba(200,162,74,0.16)', color: '#E6CD8A' }} /> : <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>—</Typography>),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Stack direction="row" spacing={0.4} justifyContent="flex-end" onClick={(event) => event.stopPropagation()}>
          {can('products:write') && (
            <>
              <Button size="small" startIcon={<EditOutlinedIcon sx={{ fontSize: 14 }} />} onClick={() => openEdit(row)} sx={{ fontSize: 11.5 }}>Edit</Button>
              <Button size="small" color="error" startIcon={<ArchiveOutlinedIcon sx={{ fontSize: 14 }} />} onClick={() => setArchiveTarget(row)} sx={{ fontSize: 11.5 }}>Archive</Button>
            </>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Commerce"
      title="Products"
      text="The shop catalogue: pricing, inventory, merchandising and publication status."
      actions={can('products:write') && (
        <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />} onClick={openCreate}>New product</Button>
      )}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} sx={{ mb: 2.2 }}>
        <TextField
          placeholder="Search product or SKU"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: 1, minWidth: 220 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> }}
        />
        <TextField select label="Category" value={list.params.category} onChange={(event) => list.update({ category: event.target.value })} sx={{ minWidth: 170 }}>
          <MenuItem value="">All categories</MenuItem>
          {categories.map((category) => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
        </TextField>
        <TextField select label="Status" value={list.params.status} onChange={(event) => list.update({ status: event.target.value })} sx={{ minWidth: 140 }}>
          <MenuItem value="">All</MenuItem>
          {PRODUCT_STATUSES.map((status) => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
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
        onRowClick={can('products:write') ? openEdit : undefined}
        emptyTitle="No products found"
        emptyText="Add your first product to open the shop."
        minWidth={960}
      />

      <AdminDialog
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        maxWidth="md"
        title={target === 'new' ? 'New product' : 'Edit product'}
        subtitle="Images and specifications power the public product detail page."
        actions={(
          <>
            <Button onClick={() => setTarget(null)} disabled={saving}>Cancel</Button>
            <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save product'}</Button>
          </>
        )}
      >
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
            <TextField label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} fullWidth />
            <TextField select label="Category" value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} fullWidth>
              <MenuItem value="">Uncategorised</MenuItem>
              {categories.map((category) => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
            </TextField>
          </Stack>
          <TextField label="Description" multiline minRows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
            <TextField label="Price (USD)" type="number" required value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} fullWidth />
            <TextField label="Compare-at price" type="number" value={form.compareAtPrice} onChange={(event) => setForm({ ...form, compareAtPrice: event.target.value })} fullWidth />
            <TextField label="Stock" type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} fullWidth />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.4}>
            <TextField label="SKU" value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} helperText="Leave blank to auto-generate." fullWidth />
            <TextField select label="Status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} fullWidth>
              {PRODUCT_STATUSES.map((status) => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
            </TextField>
            <TextField select label="Featured" value={form.featured ? 'yes' : 'no'} onChange={(event) => setForm({ ...form, featured: event.target.value === 'yes' })} fullWidth>
              <MenuItem value="no">Standard</MenuItem>
              <MenuItem value="yes">Featured</MenuItem>
            </TextField>
          </Stack>
          <TextField label="Image URLs" multiline minRows={2} value={form.images} onChange={(event) => setForm({ ...form, images: event.target.value })} helperText="One URL per line." />
          <TextField label="Specifications (JSON)" multiline minRows={4} value={form.specs} onChange={(event) => setForm({ ...form, specs: event.target.value })} helperText='Example: {"Material": "Leather", "Warranty": "2 years"}' />
        </Stack>
      </AdminDialog>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={archive}
        title="Archive this product?"
        text={archiveTarget ? `${archiveTarget.name} will be hidden from the shop. Existing orders are unaffected.` : ''}
        confirmLabel="Archive product"
        destructive
      />
    </AdminPage>
  );
}
