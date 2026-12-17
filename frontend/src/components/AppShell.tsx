'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, Container, LayoutDashboard, QrCode } from 'lucide-react';
import { PwaManager } from './PwaManager';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard Tiket', shortLabel: 'Tiket', icon: LayoutDashboard },
  { href: '/scanner', label: 'Scanner Gate-In', shortLabel: 'Scanner', icon: QrCode },
  { href: '/logs', label: 'Integration Logs', shortLabel: 'Logs', icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-8">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400 ring-1 ring-sky-400/30">
                <Container className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight text-white sm:text-base">
                  Smart Gate-In TPS
                </div>
                <div className="text-[11px] text-slate-400">
                  Pesaka Loka Kirana &bull; Terminal TPS-PLK-01
                </div>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-slate-800 text-sky-400 ring-1 ring-slate-700'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <PwaManager />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium ${
                  active ? 'text-sky-600' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
