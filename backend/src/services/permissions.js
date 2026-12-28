import { query } from '../db/pool.js';

const cache = new Map();
let loadedAt = 0;
const TTL = 60_000;

export async function getRolePermissions(roleKey) {
  if (!roleKey) return [];
  if (roleKey === 'super_admin') return ['*'];
  if (Date.now() - loadedAt > TTL) {
    cache.clear();
    loadedAt = Date.now();
  }
  if (cache.has(roleKey)) return cache.get(roleKey);
  const { rows } = await query('SELECT permission_key FROM role_permissions WHERE role_key = $1', [roleKey]);
  const perms = rows.map((r) => r.permission_key);
  cache.set(roleKey, perms);
  return perms;
}

export function invalidatePermissionCache() {
  cache.clear();
  loadedAt = 0;
}

export function hasPermission(permissions = [], needed) {
  if (!needed) return true;
  if (permissions.includes('*')) return true;
  return permissions.includes(needed);
}

export const PERMISSION_GROUPS = [
  'Users', 'Fleet', 'Branches', 'Rentals', 'Sales', 'Shop', 'Finance', 'Customers',
  'Support', 'Reports', 'System',
];
