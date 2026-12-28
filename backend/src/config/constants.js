export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  BRANCH_MANAGER: 'branch_manager',
  FLEET_MANAGER: 'fleet_manager',
  SALES_MANAGER: 'sales_manager',
  RENTAL_MANAGER: 'rental_manager',
  FINANCE_MANAGER: 'finance_manager',
  SUPPORT: 'support',
  EMPLOYEE: 'employee',
  CUSTOMER: 'customer',
};

export const ROLE_DEFINITIONS = [
  { key: ROLES.SUPER_ADMIN, name: 'Super Admin', level: 100 },
  { key: ROLES.ADMIN, name: 'Admin', level: 90 },
  { key: ROLES.BRANCH_MANAGER, name: 'Branch Manager', level: 70 },
  { key: ROLES.FLEET_MANAGER, name: 'Fleet Manager', level: 60 },
  { key: ROLES.SALES_MANAGER, name: 'Sales Manager', level: 60 },
  { key: ROLES.RENTAL_MANAGER, name: 'Rental Manager', level: 60 },
  { key: ROLES.FINANCE_MANAGER, name: 'Finance Manager', level: 60 },
  { key: ROLES.SUPPORT, name: 'Customer Support', level: 50 },
  { key: ROLES.EMPLOYEE, name: 'Employee', level: 40 },
  { key: ROLES.CUSTOMER, name: 'Customer', level: 10 },
];

export const PERMISSIONS = [
  ['users:read', 'View users', 'Users'],
  ['users:write', 'Manage users', 'Users'],
  ['roles:manage', 'Manage roles and permissions', 'Users'],
  ['vehicles:read', 'View vehicles', 'Fleet'],
  ['vehicles:write', 'Create and edit vehicles', 'Fleet'],
  ['vehicles:archive', 'Archive vehicles', 'Fleet'],
  ['fleet:manage', 'Manage fleet operations', 'Fleet'],
  ['transfers:manage', 'Manage vehicle transfers', 'Fleet'],
  ['branches:read', 'View branches', 'Branches'],
  ['branches:write', 'Manage branches', 'Branches'],
  ['reservations:read', 'View reservations', 'Rentals'],
  ['reservations:write', 'Manage reservations', 'Rentals'],
  ['rentals:manage', 'Manage active rentals', 'Rentals'],
  ['contracts:manage', 'Manage rental contracts', 'Rentals'],
  ['inspections:manage', 'Manage return inspections', 'Rentals'],
  ['drivers:verify', 'Verify driver documents', 'Rentals'],
  ['sales:read', 'View sales listings and enquiries', 'Sales'],
  ['sales:write', 'Manage sales listings', 'Sales'],
  ['sales:manage', 'Manage sales orders', 'Sales'],
  ['products:read', 'View products', 'Shop'],
  ['products:write', 'Manage products and categories', 'Shop'],
  ['inventory:manage', 'Manage inventory', 'Shop'],
  ['orders:read', 'View orders', 'Shop'],
  ['orders:write', 'Manage orders', 'Shop'],
  ['payments:read', 'View payments', 'Finance'],
  ['payments:manage', 'Manage payments', 'Finance'],
  ['refunds:manage', 'Manage refunds', 'Finance'],
  ['customers:read', 'View customers', 'Customers'],
  ['customers:write', 'Manage customers', 'Customers'],
  ['contact:read', 'View contact messages', 'Support'],
  ['contact:write', 'Respond to contact messages', 'Support'],
  ['notifications:manage', 'Send email and SMS', 'Support'],
  ['reports:read', 'View reports', 'Reports'],
  ['finance:read', 'View finance', 'Reports'],
  ['finance:write', 'Manage financial records', 'Reports'],
  ['coupons:manage', 'Manage coupons', 'Shop'],
  ['content:manage', 'Manage website content', 'System'],
  ['settings:manage', 'Manage company settings', 'System'],
  ['security:manage', 'Manage security settings', 'System'],
  ['integrations:manage', 'Manage integrations', 'System'],
  ['audit:read', 'View audit logs', 'System'],
  ['exports:manage', 'Export data', 'System'],
  ['backups:manage', 'Manage backups and retention', 'System'],
  ['system:read', 'View system health', 'System'],
];

const ALL = PERMISSIONS.map(([key]) => key);

export const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: ['*'],
  [ROLES.ADMIN]: ALL.filter((p) => p !== 'settings:manage' || true).filter((p) => !['backups:manage'].includes(p)),
  [ROLES.BRANCH_MANAGER]: [
    'users:read', 'vehicles:read', 'vehicles:write', 'fleet:manage', 'transfers:manage',
    'branches:read', 'reservations:read', 'reservations:write', 'rentals:manage',
    'contracts:manage', 'inspections:manage', 'drivers:verify', 'sales:read',
    'orders:read', 'customers:read', 'contact:read', 'contact:write', 'reports:read',
  ],
  [ROLES.FLEET_MANAGER]: [
    'vehicles:read', 'vehicles:write', 'vehicles:archive', 'fleet:manage', 'transfers:manage',
    'branches:read', 'reservations:read', 'inspections:manage', 'reports:read',
  ],
  [ROLES.SALES_MANAGER]: [
    'vehicles:read', 'sales:read', 'sales:write', 'sales:manage', 'customers:read',
    'orders:read', 'payments:read', 'reports:read', 'contact:read', 'contact:write',
  ],
  [ROLES.RENTAL_MANAGER]: [
    'vehicles:read', 'reservations:read', 'reservations:write', 'rentals:manage',
    'contracts:manage', 'inspections:manage', 'drivers:verify', 'customers:read',
    'payments:read', 'reports:read', 'branches:read',
  ],
  [ROLES.FINANCE_MANAGER]: [
    'payments:read', 'payments:manage', 'refunds:manage', 'finance:read', 'finance:write',
    'reports:read', 'orders:read', 'sales:read', 'reservations:read', 'exports:manage',
  ],
  [ROLES.SUPPORT]: [
    'customers:read', 'contact:read', 'contact:write', 'notifications:manage',
    'reservations:read', 'orders:read', 'sales:read', 'vehicles:read',
  ],
  [ROLES.EMPLOYEE]: ['vehicles:read', 'reservations:read', 'orders:read', 'contact:read'],
  [ROLES.CUSTOMER]: [],
};

export const VEHICLE_STATUSES = [
  'available', 'reserved', 'rented', 'maintenance', 'unavailable', 'for_sale', 'sold', 'archived',
];

export const RESERVATION_STATUSES = [
  'requested', 'pending_verification', 'awaiting_payment', 'confirmed', 'ready_for_pickup',
  'active', 'return_inspection', 'completed', 'cancelled', 'rejected', 'no_show',
];

export const ORDER_STATUSES = [
  'pending', 'paid', 'processing', 'shipped', 'ready_for_pickup', 'completed', 'cancelled', 'refunded',
];
