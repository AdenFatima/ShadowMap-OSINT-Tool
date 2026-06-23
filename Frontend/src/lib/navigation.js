'use client';

// Shared client helpers used by the migrated pages.
// The route files live in Next's app folder; buttons call this helper to move between them.
export function navigate(path) {
  if (typeof window === 'undefined') return;
  window.location.assign(path);
}

export function isLoggedIn() {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('isLoggedIn') === 'true';
}
