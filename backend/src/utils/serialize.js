export function publicUser(row) {
  if (!row) return null;
  const {
    password_hash, failed_attempts, locked_until, ...safe
  } = row;
  return {
    ...safe,
    email_verified: Boolean(row.email_verified_at),
    mfa_enabled: Boolean(row.mfa_enabled),
    first_sign_in: Boolean(row.first_signin_at),
  };
}

export function publicBranch(row) {
  return row;
}

export function publicVehicle(row, extra = {}) {
  if (!row) return null;
  return { ...row, ...extra };
}

export function cleanObject(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

export function money(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}
