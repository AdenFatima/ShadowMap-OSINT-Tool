'use client';

import { useAuth } from '../context/AuthContext';

export default function ProtectedPage({ Component, extraProps = {} }) {
  const { onAuthChange } = useAuth();
  return <Component onAuthChange={onAuthChange} {...extraProps} />;
}
