export const API_BASE_URL = String(
  import.meta.env.VITE_API_BASE_URL || ''
).replace(/\/$/, '');

export const ENABLE_DEMO_FALLBACK =
  import.meta.env.VITE_ENABLE_DEMO_FALLBACK !== 'false';

export const IS_DEV = Boolean(import.meta.env.DEV);

export const APP_CREATOR =
  import.meta.env.VITE_CREATOR_NAME || 'Suman Pati';
