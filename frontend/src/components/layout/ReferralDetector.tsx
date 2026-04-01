'use client';
import { useEffect } from 'react';

export default function ReferralDetector() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      localStorage.setItem('referredBy', ref);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);
  return null;
}
