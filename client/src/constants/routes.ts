/**
 * Toàn bộ routes theo Project Handbook V1.1.1 §18.
 */
export const ROUTES = {
  // Public
  HOME: '/',
  PUBLIC_ROOMS: '/rooms',
  PUBLIC_ROOM_DETAIL: '/rooms/:id',
  LOGIN: '/login',
  CHANGE_PASSWORD: '/change-password',
  FORBIDDEN: '/403',
  NOT_FOUND: '/404',

  // Owner
  OWNER_DASHBOARD: '/owner',
  OWNER_PROPERTIES: '/owner/properties',
  OWNER_PROPERTIES_NEW: '/owner/properties/new',
  OWNER_PROPERTY_DETAIL: '/owner/properties/:id',
  OWNER_PROPERTY_EDIT: '/owner/properties/:id/edit',
  OWNER_ROOMS: '/owner/rooms',
  OWNER_ROOMS_NEW: '/owner/rooms/new',
  OWNER_ROOM_DETAIL: '/owner/rooms/:id',
  OWNER_ROOM_EDIT: '/owner/rooms/:id/edit',
  OWNER_CONTRACTS: '/owner/contracts',
  OWNER_CONTRACTS_NEW: '/owner/contracts/new',
  OWNER_CONTRACT_DETAIL: '/owner/contracts/:id',
  OWNER_METERS: '/owner/meters',
  OWNER_INVOICES: '/owner/invoices',
  OWNER_INVOICE_DETAIL: '/owner/invoices/:id',
  OWNER_PAYMENTS: '/owner/payments',
  OWNER_MAINTENANCE: '/owner/maintenance',
  OWNER_CONTACTS: '/owner/contacts',

  // Tenant
  TENANT_DASHBOARD: '/tenant',
  TENANT_CONTRACT: '/tenant/contract',
  TENANT_INVOICES: '/tenant/invoices',
  TENANT_INVOICE_DETAIL: '/tenant/invoices/:id',
  TENANT_MAINTENANCE: '/tenant/maintenance',
  TENANT_MAINTENANCE_NEW: '/tenant/maintenance/new',
} as const;
