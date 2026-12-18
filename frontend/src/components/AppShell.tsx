'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, LayoutDashboard, QrCode } from 'lucide-react';
import { PwaManager } from './PwaManager';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard Tiket', shortLabel: 'Tiket', icon: LayoutDashboard },
  { href: '/scanner', label: 'Scanner Gate-In', shortLabel: 'Scanner', icon: QrCode },
  { href: '/logs', label: 'Integration Logs', shortLabel: 'Logs', icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917]">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col justify-between border-r border-[#EBE4DC] bg-white px-4 py-5 md:flex">
        <div>
          <Link href="/" className="flex items-center gap-3 border-b border-[#F1ECE6] pb-4">
            <img
              src="/logo-plk.png"
              alt="PT. Pesaka Loka Kirana"
              className="h-9 w-9 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-bold leading-tight text-[#1C1917]">
                Smart Gate-In TPS
              </div>
              <div className="truncate text-[11px] text-[#786D66]">
                PT. Pesaka Loka Kirana
              </div>
            </div>
          </Link>

          <nav className="mt-5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] transition ${
                    active
                      ? 'bg-[#F6EFEA] font-semibold text-[#6B4235]'
                      : 'font-medium text-[#574D47] hover:bg-[#FAF8F5] hover:text-[#1C1917]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#6B4235]' : 'text-[#786D66]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <PwaManager variant="sidebar" />
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#EBE4DC] bg-white px-4 py-3 md:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/logo-plk.png"
            alt="PT. Pesaka Loka Kirana"
            className="h-8 w-8 object-contain"
          />
          <div>
            <div className="text-sm font-bold leading-tight text-[#1C1917]">
              Smart Gate-In TPS
            </div>
            <div className="text-[11px] text-[#786D66]">PT. Pesaka Loka Kirana</div>
          </div>
        </Link>

        <PwaManager variant="compact" />
      </header>

      {/* Main Content */}
      <main className="pb-20 md:pl-60 md:pb-10">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8 sm:py-7">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EBE4DC] bg-white/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium ${
                  active ? 'font-semibold text-[#6B4235]' : 'text-[#786D66]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
