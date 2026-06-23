'use client';

import { useAuth } from '../context/AuthContext';

export default function PublicPage({ Component }) {
  const { authenticated } = useAuth();
  return <Component authenticated={authenticated} />;
}
