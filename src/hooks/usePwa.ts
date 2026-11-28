import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const usePwa = () => {
  const [installable, setInstallable] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const promptEvent = useRef<BeforeInstallPromptEvent | null>(null);
  const updateServiceWorker = useRef<((reload?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    updateServiceWorker.current = registerSW({
      immediate: true,
      onNeedRefresh: () => setNeedRefresh(true),
      onOfflineReady: () => setOfflineReady(true),
    });
  }, []);

  useEffect(() => {
    if (!offlineReady) return undefined;
    const timeout = window.setTimeout(() => setOfflineReady(false), 6000);
    return () => window.clearTimeout(timeout);
  }, [offlineReady]);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      promptEvent.current = event as BeforeInstallPromptEvent;
      setInstallable(true);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallable(false);
      promptEvent.current = null;
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    const iosStandalone =
      'standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    if (window.matchMedia('(display-mode: standalone)').matches || iosStandalone) setInstalled(true);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const event = promptEvent.current;
    if (!event) return;
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setInstallable(false);
    promptEvent.current = null;
  }, []);

  const applyUpdate = useCallback(async () => {
    await updateServiceWorker.current?.(true);
    setNeedRefresh(false);
  }, []);

  const dismissOfflineReady = useCallback(() => setOfflineReady(false), []);

  return { installable, installed, promptInstall, needRefresh, applyUpdate, offlineReady, dismissOfflineReady };
};
