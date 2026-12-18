'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PwaManager({ variant = 'sidebar' }: { variant?: 'sidebar' | 'compact' }) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch((err) => console.error('Service worker registration failed:', err));
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span
            className={`h-2 w-2 rounded-full ${isOnline ? 'bg-[#1B7A58]' : 'bg-[#B91C1C]'}`}
          />
          <span className={isOnline ? 'text-[#1B7A58]' : 'text-[#B91C1C]'}>
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </span>
        {installPrompt && !isInstalled && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5DDD4] bg-white px-2.5 py-1 text-xs font-medium text-[#3D342F] hover:bg-[#FAF8F5]"
            title="Install Aplikasi PWA"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Install</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="border-t border-[#EBE4DC] pt-4 text-xs">
      <div className="flex items-center justify-between border-b border-[#F1ECE6] pb-3">
        <span className="inline-flex items-center gap-2 font-medium text-[#3D342F]">
          <span
            className={`h-2 w-2 rounded-full ${isOnline ? 'bg-[#1B7A58]' : 'bg-[#B91C1C]'}`}
          />
          <span>Terminal TPS-PLK-01</span>
        </span>
        <span className={`font-semibold ${isOnline ? 'text-[#1B7A58]' : 'text-[#B91C1C]'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div>
          <div className="font-semibold text-[#1C1917]">Petugas Gate 01</div>
          <div className="text-[11px] text-[#786D66]">Shift Pagi &bull; Gerbang Utama</div>
        </div>
        {installPrompt && !isInstalled && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="rounded-lg p-1.5 text-[#6F655F] transition hover:bg-[#F6EFEA] hover:text-[#6B4235]"
            title="Install Aplikasi PWA"
          >
            <Download className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
