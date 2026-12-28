import { useState } from 'react';
import {
  Box, Button, Stack, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminDialog from '../../components/admin/AdminDialog';
import useAdminList from '../../components/admin/useAdminList';
import DataTable from '../../components/ui/DataTable';
import SmartImage from '../../components/ui/SmartImage';
import { useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { dateShort } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const emptyForm = () => ({ name: '', description: '', sortOrder: 0, image: '' });

export default function AdminCategories() {
  useDocumentTitle('Product categories');
  const { can } = useAuth();
  const toast = useToast();
  const list = useAdminList('/admin/product-categories');

  const [target, setTarget] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setTarget('new');
    setForm(emptyForm());
  };

  const openEdit = (row) => {
    setTarget(row);
    setForm({ name: row.name || '', description: row.description || '', sortOrder: row.sort_order ?? 0, image: row.image || '' });
  };

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error('A category name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description || undefined,
        sortOrder: Number(form.sortOrder) || 0,
        image: form.image || undefined,
      };
      if (target === 'new') {
        await api.post('/admin/product-categories', payload);
        toast.success('Category created.');
      } else {
        await api.patch(`/admin/product-categories/${target.id}`, payload);
        toast.success('Category updated.');
      }
      setTarget(null);
      list.reload();
    } catch (err) {
      toast.error(apiError(err, 'We could not save this category.'));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Category',
      render: (row) => (
        <Stack direction="row" spacing={1.3} alignItems="center">
          <Box sx={{ width: 40, borderRadius: '6px', overflow: 'hidden', flexShrink: 0 }}>
            <SmartImage src={row.image} alt={row.name} ratio="1/1" seed={row.name?.length || 0} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 12.8, fontWeight: 600 }}>{row.name}</Typography>
            <Typography sx={{ fontSize: 10.6, color: 'text.secondary', fontFamily: 'monospace' }}>{row.slug}</Typography>
          </Box>
        </Stack>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => <Typography noWrap sx={{ fontSize: 11.8, color: 'text.secondary', maxWidth: 340 }}>{row.description || '—'}</Typography>,
    },
    { key: 'product_count', label: 'Products', align: 'center', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.product_count || 0}</Typography> },
    { key: 'sort_order', label: 'Order', align: 'center', render: (row) => <Typography sx={{ fontSize: 12 }}>{row.sort_order}</Typography> },
    { key: 'created_at', label: 'Created', render: (row) => <Typography sx={{ fontSize: 11.6 }}>{dateShort(row.created_at)}</Typography> },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (row) => (
        <Stack direction="row" justifyContent="flex-end" onClick={(event) => event.stopPropagation()}>
          {can('products:write') && (
            <Button size="small" startIcon={<EditOutlinedIcon sx={{ fontSize: 14 }} />} onClick={() => openEdit(row)} sx={{ fontSize: 11.5 }}>Edit</Button>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <AdminPage
      eyebrow="Commerce"
      title="Categories"
      text="Organise the shop catalogue and control the order categories appear in navigation."
      actions={can('products:write') && (
        <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 17 }} />} onClick={openCreate}>New category</Button>
      )}
    >
      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        total={list.rows.length}
        onRowClick={can('products:write') ? openEdit : undefined}
        emptyTitle="No categories"
        emptyText="Create a category to group your products."
        minWidth={820}
      />

      <AdminDialog
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target === 'new' ? 'New category' : 'Edit category'}
        actions={(
          <>
            <Button onClick={() => setTarget(null)} disabled={saving}>Cancel</Button>
            <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save category'}</Button>
          </>
        )}
      >
        <Stack spacing={2}>
          <TextField label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <TextField label="Description" multiline minRows={2} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          <Stack direction="row" spacing={1.4}>
            <TextField label="Sort order" type="number" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} fullWidth />
            <TextField label="Image URL" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} fullWidth />
          </Stack>
        </Stack>
      </AdminDialog>
    </AdminPage>
  );
}
