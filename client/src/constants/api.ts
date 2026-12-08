export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const AUTH_TOKEN_KEY = 'bhms_auth_token';
export const AUTH_USER_KEY = 'bhms_auth_user';
export const THEME_STORAGE_KEY = 'bhms_theme';

export const AUTH_UNAUTHORIZED_EVENT = 'bhms:auth-unauthorized';
