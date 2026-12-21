'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setupService } from '@/services/setup';

export function SetupRedirectGuard() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    setupService
      .getStatus()
      .then((res) => {
        if (active && res.needsSetup) {
          router.replace('/setup');
        }
      })
      .catch(() => {
        // Ignore network errors so login page remains usable
      });

    return () => {
      active = false;
    };
  }, [router]);

  return null;
}
