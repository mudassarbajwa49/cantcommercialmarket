// ============================================================
// constants.js — App-wide constants for the Real Estate System
// ============================================================

// --- User Roles ---
export const ROLES = {
  DEVELOPER: 'developer',
  MANAGER:   'manager',
};

// --- User Status ---
export const USER_STATUS = {
  ACTIVE:   'active',
  INACTIVE: 'inactive',
  BLOCKED:  'blocked',
};

// --- Shop Status (inventoryStatus) ---
export const SHOP_STATUS = {
  AVAILABLE:   'available',
  RESERVED:    'reserved',
  SOLD:        'sold',
  TRANSFERRED: 'transferred',
  CANCELLED:   'cancelled',
};

// --- Sale Status ---
export const SALE_STATUS = {
  ACTIVE:      'Active',
  FULLY_PAID:  'Fully Paid',
  PENDING:     'Pending',
  CANCELLED:   'Cancelled',
};

// --- Payment Type ---
export const PAYMENT_TYPE = {
  FULL:         'Full Payment',
  INSTALLMENTS: 'Installments',
};

// --- Installment Frequency ---
export const INSTALLMENT_FREQUENCY = {
  MONTHLY:   'Monthly',
  QUARTERLY: 'Quarterly',
  CUSTOM:    'Custom',
};

// --- Installment Status ---
export const INSTALLMENT_STATUS = {
  PENDING:      'Pending',
  PARTIAL_PAID: 'Partial Paid',
  PAID:         'Paid',
  OVERDUE:      'Overdue',
};

// --- Payment Method ---
export const PAYMENT_METHOD = {
  CASH:          'Cash',
  BANK_TRANSFER: 'Bank Transfer',
  CHEQUE:        'Cheque',
  ONLINE:        'Online',
  OTHER:         'Other',
};

// --- Payment Status ---
export const PAYMENT_STATUS = {
  ACTIVE:   'Active',
  REVERSED: 'Reversed',
};

// --- Document Types ---
export const DOCUMENT_TYPE = {
  CNIC_FRONT:       'CNIC Front',
  CNIC_BACK:        'CNIC Back',
  SALE_AGREEMENT:   'Sale Agreement',
  PAYMENT_RECEIPT:  'Payment Receipt Image',
  TRANSFER_DOC:     'Transfer Document',
  ALLOTMENT_LETTER: 'Allotment Letter',
  OTHER:            'Other Document',
};

// --- Related Modules (for documents) ---
export const RELATED_MODULE = {
  OWNER:    'owner',
  SHOP:     'shop',
  SALE:     'sale',
  PAYMENT:  'payment',
  TRANSFER: 'transfer',
};

// --- Location Sides ---
export const LOCATION_SIDE = [
  'Front',
  'Back',
  'Corner',
  'Main Road',
  'Inside',
  'Left Side',
  'Right Side',
];

// --- Transfer Payment Status ---
export const TRANSFER_PAYMENT_STATUS = {
  PAID:           'Paid',
  PENDING:        'Pending',
  NOT_APPLICABLE: 'Not Applicable',
};

// --- Activity Log Actions ---
export const LOG_ACTION = {
  SHOP_ADDED:           'Shop Added',
  SHOP_EDITED:          'Shop Edited',
  OWNER_ADDED:          'Owner Added',
  OWNER_EDITED:         'Owner Edited',
  SHOP_SOLD:            'Shop Sold',
  PAYMENT_RECEIVED:     'Payment Received',
  PAYMENT_REVERSED:     'Payment Reversed',
  INSTALLMENT_UPDATED:  'Installment Updated',
  DOCUMENT_UPLOADED:    'Document Uploaded',
  DOCUMENT_DELETED:     'Document Deleted',
  OWNER_TRANSFERRED:    'Ownership Transferred',
  USER_CREATED:         'User Created',
  USER_ROLE_CHANGED:    'User Role Changed',
  USER_STATUS_CHANGED:  'User Status Changed',
  BACKUP_DOWNLOADED:    'Full Backup Downloaded',
  REPORT_EXPORTED:      'Report Exported',
  SETTINGS_UPDATED:     'Settings Updated',
  MAINTENANCE_TOGGLED:  'Maintenance Mode Toggled',
};

// --- Activity Log Modules ---
export const LOG_MODULE = {
  SHOP:         'Shop',
  OWNER:        'Owner',
  SALE:         'Sale',
  PAYMENT:      'Payment',
  INSTALLMENT:  'Installment',
  DOCUMENT:     'Document',
  TRANSFER:     'Transfer',
  USER:         'User',
  BACKUP:       'Backup',
  REPORT:       'Report',
  SETTINGS:     'Settings',
  SYSTEM:       'System',
};

// --- Status Badge Colors (Tailwind classes) ---
export const STATUS_COLORS = {
  // Shop
  available:   'bg-green-100 text-green-800',
  reserved:    'bg-yellow-100 text-yellow-800',
  sold:        'bg-blue-100 text-blue-800',
  transferred: 'bg-purple-100 text-purple-800',
  cancelled:   'bg-red-100 text-red-800',
  // Sale / Installment
  'Fully Paid':    'bg-green-100 text-green-800',
  'Partial Paid':  'bg-yellow-100 text-yellow-800',
  Active:          'bg-blue-100 text-blue-800',
  Pending:         'bg-orange-100 text-orange-800',
  Overdue:         'bg-red-100 text-red-800',
  Paid:            'bg-green-100 text-green-800',
  // Payment
  Reversed:        'bg-red-100 text-red-800',
  // User
  active:          'bg-green-100 text-green-800',
  inactive:        'bg-gray-100 text-gray-600',
  blocked:         'bg-red-100 text-red-800',
};

// --- Allowed File Types for Upload ---
export const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const MAX_FILE_SIZE_MB   = 0.7; // ~700KB to safely fit base64 in 1MB Firestore limit
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// --- Receipt Number Prefix ---
export const RECEIPT_PREFIX = 'RCP';

// --- Firestore Collections ---
export const COLLECTIONS = {
  USERS:                  'users',
  ROLES:                  'roles',
  MARKETS:                'markets',
  SHOPS:                  'shops',
  OWNERS:                 'owners',
  SHOP_OWNERSHIPS:        'shop_ownerships',
  SALES:                  'sales',
  INSTALLMENTS:           'installments',
  PAYMENTS:               'payments',
  RECEIPTS:               'receipts',
  OWNERSHIP_TRANSFERS:    'ownership_transfers',
  DOCUMENTS:              'documents',
  ACTIVITY_LOGS:          'activityLogs',
  PAYMENT_EDIT_HISTORIES: 'payment_edit_histories',
  SYSTEM_SETTINGS:        'system_settings',
  SETTINGS:               'settings',
  BACKUPS:                'backups',
  TECHNICAL_LOGS:         'technical_logs',
};
