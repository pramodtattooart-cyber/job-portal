export type PlatformRole = 'super_admin' | 'admin' | 'agent' | 'vendor' | 'user';

export const SUPER_ADMIN_EMAILS = ['pramodtattooart@gmail.com'];
export const ADMIN_EMAILS = ['pramodtattooart@gmail.com', 'admin@jobconnect.pro'];

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return SUPER_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export function isAdminRole(role?: string | null): boolean {
  const r = String(role || '').toLowerCase();
  return r === 'super_admin' || r === 'admin';
}

export function resolveAuthoritativeRole(params: {
  email?: string | null;
  hasAdminClaim?: boolean;
  storedRole?: string | null;
}): PlatformRole {
  const email = (params.email || '').trim().toLowerCase();
  if (isSuperAdminEmail(email)) return 'super_admin';
  if (isAdminEmail(email) || params.hasAdminClaim) return 'admin';

  // Non-admins can NEVER self-escalate via storedRole
  const stored = String(params.storedRole || '').toLowerCase();
  if (stored === 'vendor') return 'vendor';
  if (stored === 'user') return 'user';
  return 'agent';
}

export function getRoleDisplayLabel(role?: string | null): string {
  switch (String(role || '').toLowerCase()) {
    case 'super_admin':
      return 'Super Admin';
    case 'admin':
      return 'Admin';
    case 'vendor':
      return 'Vendor';
    case 'user':
      return 'User';
    default:
      return 'Agent';
  }
}
