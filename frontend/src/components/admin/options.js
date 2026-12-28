export const ROLE_OPTIONS = [
  { value: 'customer', label: 'Customer' },
  { value: 'employee', label: 'Employee' },
  { value: 'support', label: 'Customer Support' },
  { value: 'rental_manager', label: 'Rental Manager' },
  { value: 'sales_manager', label: 'Sales Manager' },
  { value: 'finance_manager', label: 'Finance Manager' },
  { value: 'fleet_manager', label: 'Fleet Manager' },
  { value: 'branch_manager', label: 'Branch Manager' },
  { value: 'admin', label: 'Admin' },
  { value: 'super_admin', label: 'Super Admin' },
];

export const USER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'pending', label: 'Pending' },
];

export const VEHICLE_CATEGORIES = [
  'Sedan', 'SUV', 'Luxury', 'Sports', 'Electric', 'Hybrid', 'Pickup', 'Minivan', 'Van', 'Commercial',
];

export const VEHICLE_STATUSES = [
  'available', 'reserved', 'rented', 'maintenance', 'unavailable', 'for_sale', 'sold', 'archived',
];

export const VEHICLE_CONDITIONS = ['new', 'used', 'certified'];

export const RESERVATION_STATUSES = [
  'requested', 'pending_verification', 'awaiting_payment', 'confirmed', 'ready_for_pickup',
  'active', 'return_inspection', 'completed', 'cancelled', 'rejected', 'no_show',
];

export const ORDER_STATUSES = [
  'pending', 'paid', 'processing', 'shipped', 'ready_for_pickup', 'completed', 'cancelled', 'refunded',
];

export const SALES_ORDER_STATUSES = [
  'pending', 'deposit_paid', 'paid', 'ready_for_pickup', 'delivered', 'completed', 'cancelled',
];

export const SALES_PAYMENT_STATUSES = ['unpaid', 'deposit', 'paid', 'refunded'];

export const PRODUCT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

export const LISTING_STATUSES = ['active', 'reserved', 'sold', 'archived'];

export const ENQUIRY_STATUSES = ['new', 'contacted', 'qualified', 'closed', 'lost'];

export const CONTACT_STATUSES = ['new', 'read', 'assigned', 'replied', 'archived'];

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'cancelled', 'expired'];

export const DRIVER_STATUSES = ['unverified', 'pending', 'verified', 'rejected'];

export const TRANSFER_STATUSES = ['pending', 'approved', 'in_transit', 'completed', 'cancelled'];

export const BRANCH_STATUSES = ['active', 'inactive', 'coming_soon'];
