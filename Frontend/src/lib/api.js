'use client';

// Backend API base URL.
// 1. If NEXT_PUBLIC_API_BASE_URL is set, use it.
// 2. Otherwise, use the same hostname as the opened frontend page and port 5000.

function resolveApiBaseUrl() {
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }

  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }

  return 'http://localhost:5000';
}

export const API_BASE_URL = resolveApiBaseUrl();
