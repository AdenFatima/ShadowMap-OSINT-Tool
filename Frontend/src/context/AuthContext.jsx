'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import StarCursor from '../components/visuals/StarCursor';
import { isLoggedIn } from '../lib/navigation';
import { API_BASE_URL } from '../lib/api';

const AuthContext = createContext(null);

const protectedRoutes = new Set([
  '/dashboard',
  '/image-intelligence',
  '/username-recon',
  '/email-recon',
  '/profile',
  '/settings',
]);

// It keeps auth checks and page-level browser effects shared across all Next routes.
export function AuthProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const [mounted, setMounted] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);
  const authenticated = useMemo(() => {
    // During SSR and the first client render, keep auth false so the HTML
    // matches exactly. After mount, it is safe to read localStorage.
    if (!mounted) return false;
    return isLoggedIn();
  }, [authVersion, mounted, pathname]);

  function refreshAuth() {
    setAuthVersion((value) => value + 1);
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const routeTitles = {
      '/': 'ShadowMap',
      '/about': 'About Us | ShadowMap',
      '/contact': 'Contact Us | ShadowMap',
      '/login': 'Login',
      '/signup': 'Signup',
      '/dashboard': 'Dashboard',
      '/image-intelligence': 'Image Intelligence',
      '/username-recon': 'Username Recon',
      '/email-recon': 'Email Recon',
      '/profile': 'Profile',
      '/settings': 'Settings | ShadowMap',
      '/forgot-password': 'Forgot Password | ShadowMap',
    };

    document.title = routeTitles[pathname] || 'ShadowMap';
  }, [pathname]);

  useEffect(() => {
    const revealItems = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('is-visible');
        });
      },
      { threshold: 0.18 },
    );

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      document.documentElement.style.setProperty('--scroll-y', `${Math.min(window.scrollY, 420)}px`);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    async function verifySession() {
      if (!mounted) return;
      if (!isLoggedIn()) return;

      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
          method: 'GET',
          credentials: 'include',
        });

        if (!response.ok) {
          localStorage.removeItem('isLoggedIn');
          refreshAuth();
          router.push('/login');
        }
      } catch {
        console.error('Session verification failed. Backend might be down.');
        // A failed verification should not leave the UI trapped behind a stale
        // localStorage flag, especially after moving the frontend to a new port.
        localStorage.removeItem('isLoggedIn');
        refreshAuth();
      }
    }

    verifySession();
  }, [mounted, router]);

  useEffect(() => {
    if (!mounted) return;
    if (protectedRoutes.has(pathname) && !authenticated) router.push('/login');
  }, [authenticated, mounted, pathname, router]);

  const value = useMemo(
    () => ({
      authenticated,
      onAuthChange: refreshAuth,
    }),
    [authenticated],
  );

  return (
    <AuthContext.Provider value={value}>
      {pathname !== '/' && <StarCursor />}
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
