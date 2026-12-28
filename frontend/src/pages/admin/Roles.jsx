import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Checkbox, CircularProgress, IconButton, Skeleton, Stack, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import RefreshIcon from '@mui/icons-material/Refresh';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import AdminPage from '../../components/admin/AdminPage';
import AdminCard from '../../components/admin/AdminCard';
import { EmptyState, useDocumentTitle } from '../../components/ui/Common';
import { api, apiError } from '../../lib/api';
import { titleize } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

export default function AdminRoles() {
  useDocumentTitle('Roles & permissions');
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null);
  const [savingAll, setSavingAll] = useState(false);

  const apply = (payload) => {
    setRoles(payload.roles || []);
    setPermissions(payload.permissions || []);
    const next = {};
    for (const role of payload.roles || []) {
      next[role.key] = new Set(payload.matrix?.[role.key] || []);
    }
    setDraft(next);
  };

  const load = () => {
    setLoading(true);
    api.get('/admin/roles')
      .then((res) => apply(res.data.data || {}))
      .catch((err) => toast.error(apiError(err, 'We could not load roles and permissions.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const groups = useMemo(() => {
    const map = new Map();
    for (const permission of permissions) {
      const key = permission.grp || 'Other';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(permission);
    }
    return [...map.entries()];
  }, [permissions]);

  const toggle = (roleKey, permissionKey) => {
    if (roleKey === 'super_admin') return;
    setDraft((prev) => {
      const next = new Set(prev[roleKey] || []);
      if (next.has(permissionKey)) next.delete(permissionKey); else next.add(permissionKey);
      return { ...prev, [roleKey]: next };
    });
  };

  const saveRole = async (roleKey) => {
    setSaving(roleKey);
    try {
      await api.put(`/admin/roles/${roleKey}/permissions`, { permissions: [...(draft[roleKey] || [])] });
      toast.success(`${titleize(roleKey)} permissions saved.`);
    } catch (err) {
      toast.error(apiError(err, 'We could not save these permissions.'));
    } finally {
      setSaving(null);
    }
  };

  const saveAll = async () => {
    setSavingAll(true);
    let failures = 0;
    for (const role of roles) {
      if (role.key === 'super_admin') continue;
      try {
        await api.put(`/admin/roles/${role.key}/permissions`, { permissions: [...(draft[role.key] || [])] });
      } catch {
        failures += 1;
      }
    }
    setSavingAll(false);
    if (failures) toast.warning(`Saved with ${failures} role(s) needing another try.`);
    else toast.success('All role permissions saved.');
  };

  const totalPermissions = permissions.length;

  return (
    <AdminPage
      eyebrow="People & access"
      title="Roles & permissions"
      text="Fine-grained capability control for every role. Backend middleware enforces each permission on every request."
      actions={(
        <>
          <Button size="small" variant="outlined" startIcon={<RefreshIcon sx={{ fontSize: 16 }} />} onClick={load} disabled={loading}>
            Reload
          </Button>
          <Button size="small" variant="contained" startIcon={<SaveIcon sx={{ fontSize: 16 }} />} onClick={saveAll} disabled={savingAll || loading}>
            {savingAll ? 'Saving all…' : 'Save all roles'}
          </Button>
        </>
      )}
    >
      <Box sx={{ p: 2, mb: 2.2, borderRadius: '12px', border: '1px solid rgba(200,162,74,0.2)', bgcolor: 'rgba(200,162,74,0.06)', display: 'flex', gap: 1.4, alignItems: 'flex-start' }}>
        <ShieldOutlinedIcon sx={{ color: 'gold', fontSize: 20, mt: 0.2 }} />
        <Typography sx={{ fontSize: 12.4, color: 'text.secondary', lineHeight: 1.7 }}>
          <Box component="span" sx={{ color: '#E6CD8A', fontWeight: 600 }}>Super Admin always holds every capability</Box> and cannot be edited.
          Changes apply immediately after saving and are recorded in the audit log. Only grant capabilities a role genuinely needs.
        </Typography>
      </Box>

      {loading ? (
        <Skeleton variant="rounded" height={520} sx={{ bgcolor: 'rgba(255,255,255,0.04)' }} />
      ) : permissions.length === 0 ? (
        <EmptyState title="No permissions found" text="Seed the database to populate the permission catalogue." />
      ) : (
        <AdminCard dense>
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 240 + roles.length * 120 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ position: 'sticky', left: 0, zIndex: 3, bgcolor: '#0d0d0d', minWidth: 250 }}>
                    Capability
                  </TableCell>
                  {roles.map((role) => (
                    <TableCell key={role.key} align="center" sx={{ minWidth: 120 }}>
                      <Stack alignItems="center" spacing={0.4}>
                        <Typography sx={{ fontSize: 11.5, fontWeight: 600, color: '#E6CD8A' }}>{role.name}</Typography>
                        <Typography sx={{ fontSize: 9.5, color: 'text.secondary', letterSpacing: '0.08em' }}>
                          {role.key === 'super_admin' ? `${totalPermissions} / ${totalPermissions}` : `${draft[role.key]?.size || 0} / ${totalPermissions}`}
                        </Typography>
                        {role.key !== 'super_admin' && (
                          <Tooltip title={`Save ${role.name}`}>
                            <IconButton size="small" onClick={() => saveRole(role.key)} disabled={saving === role.key} sx={{ color: 'gold' }}>
                              {saving === role.key ? <CircularProgress size={14} sx={{ color: 'gold' }} /> : <SaveIcon sx={{ fontSize: 16 }} />}
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {groups.map(([group, items]) => (
                  <RoleGroup
                    key={group}
                    group={group}
                    items={items}
                    roles={roles}
                    draft={draft}
                    onToggle={toggle}
                  />
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </AdminCard>
      )}
    </AdminPage>
  );
}

function RoleGroup({ group, items, roles, draft, onToggle }) {
  return (
    <>
      <TableRow>
        <TableCell
          colSpan={roles.length + 1}
          sx={{ bgcolor: 'rgba(200,162,74,0.08)', borderBottom: '1px solid rgba(200,162,74,0.16)', py: 0.8 }}
        >
          <Typography sx={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#E6CD8A' }}>
            {group}
          </Typography>
        </TableCell>
      </TableRow>
      {items.map((permission) => (
        <TableRow key={permission.key} hover>
          <TableCell sx={{ position: 'sticky', left: 0, zIndex: 1, bgcolor: '#0d0d0d' }}>
            <Typography sx={{ fontSize: 12.3 }}>{permission.label}</Typography>
            <Typography sx={{ fontSize: 9.8, color: 'text.secondary', fontFamily: 'monospace' }}>{permission.key}</Typography>
          </TableCell>
          {roles.map((role) => {
            const checked = role.key === 'super_admin' || Boolean(draft[role.key]?.has(permission.key));
            return (
              <TableCell key={role.key} align="center" padding="none">
                <Checkbox
                  size="small"
                  checked={checked}
                  disabled={role.key === 'super_admin'}
                  onChange={() => onToggle(role.key, permission.key)}
                  sx={{ color: 'rgba(200,162,74,0.3)', '&.Mui-checked': { color: 'gold' } }}
                />
              </TableCell>
            );
          })}
        </TableRow>
      ))}
    </>
  );
}
