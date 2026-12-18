'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid } from 'lucide-react';
import { navItems } from '@/constants/data';
import { modulesPermissions } from '@/constants/permissions';
import { usePermissionsStore } from '@/store/permissionsStore';
import { useSidebar } from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

const PRIORITY_ROUTES = [
  '/dashboard/overview',
  '/dashboard/members',
  '/dashboard/collections',
  '/dashboard/cash-management'
];

function canAccessItem(
  url: string,
  userPermissions: Record<string, string[]> | null
): boolean {
  if (!userPermissions) return false;
  const parts = url.split('/');
  const rawMod = parts.length > 2 ? parts[2] : '';
  const moduleConfig = modulesPermissions.find((m) => m.route === url);
  const mod = moduleConfig?.module || rawMod;
  const actions = userPermissions[mod];
  if (!actions || actions.length === 0) return false;
  return (
    ['read', 'read_collection', 'read_fund', 'read_land_plot'].some((a) =>
      actions.includes(a)
    ) || actions.length > 0
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const { permissions } = usePermissionsStore();
  const { setOpenMobile, openMobile } = useSidebar();

  const primaryItems = useMemo(() => {
    const accessible = navItems.filter((item) =>
      canAccessItem(item.url, permissions)
    );

    const prioritized = PRIORITY_ROUTES.map((route) =>
      accessible.find((item) => item.url === route)
    ).filter((item): item is (typeof navItems)[number] => Boolean(item));

    if (prioritized.length < 4) {
      for (const item of accessible) {
        if (prioritized.length >= 4) break;
        if (!prioritized.some((p) => p.url === item.url)) {
          prioritized.push(item);
        }
      }
    }

    return prioritized.slice(0, 4);
  }, [permissions]);

  return (
    <nav
      aria-label='Navegación móvil'
      className='fixed bottom-0 left-0 right-0 z-40 w-full max-w-[100vw] overflow-hidden border-t border-border/80 bg-background/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden select-none'
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      <div className='flex h-14 items-center justify-around px-1'>
        {primaryItems.map((item) => {
          const Icon = item.icon
            ? (Icons as Record<string, any>)[item.icon]
            : Icons.logo;
          const isActive =
            pathname === item.url || pathname.startsWith(`${item.url}/`);

          return (
            <Link
              key={item.url}
              href={item.url}
              className={cn(
                'relative flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg transition-transform active:scale-95',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              aria-label={item.title}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                className={cn(
                  'h-5 w-5 transition-all',
                  isActive ? 'stroke-[2.4]' : 'stroke-[1.75]'
                )}
              />
              <span
                className={cn(
                  'text-[10px] leading-none truncate max-w-[68px]',
                  isActive ? 'font-semibold' : 'font-normal'
                )}
              >
                {item.title === 'Dashboard' ? 'Inicio' : item.title}
              </span>
              {isActive && (
                <span className='absolute bottom-1 h-1 w-1 rounded-full bg-primary' />
              )}
            </Link>
          );
        })}

        {/* 5th slot: Open full modules drawer */}
        <button
          type='button'
          onClick={() => setOpenMobile(true)}
          className={cn(
            'relative flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg transition-transform active:scale-95',
            openMobile
              ? 'text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          )}
          aria-label='Más módulos'
        >
          <LayoutGrid
            className={cn(
              'h-5 w-5',
              openMobile ? 'stroke-[2.4]' : 'stroke-[1.75]'
            )}
          />
          <span className='text-[10px] leading-none'>Menú</span>
        </button>
      </div>
    </nav>
  );
}
