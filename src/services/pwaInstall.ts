interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<(canInstall: boolean) => void>();
const updateListeners = new Set<(sw: ServiceWorker) => void>();

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function initPwaListeners(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    installListeners.forEach((cb) => cb(true));
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installListeners.forEach((cb) => cb(false));
  });

  const isNativeCapacitor = Boolean(
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(),
  );

  if ('serviceWorker' in navigator && import.meta.env.PROD && !isNativeCapacitor) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                updateListeners.forEach((cb) => cb(installing));
              }
            });
          });
        })
        .catch(() => {
          // non-fatal SW registration failure
        });
    });
  }
}

export function onCanInstallChange(cb: (canInstall: boolean) => void): () => void {
  installListeners.add(cb);
  cb(Boolean(deferredPrompt) && !isStandaloneMode());
  return () => installListeners.delete(cb);
}

export function onSwUpdateAvailable(cb: (sw: ServiceWorker) => void): () => void {
  updateListeners.add(cb);
  return () => updateListeners.delete(cb);
}

export async function triggerPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  if (choice.outcome === 'accepted') {
    deferredPrompt = null;
    installListeners.forEach((cb) => cb(false));
  }
  return choice.outcome;
}

export function applySwUpdate(sw: ServiceWorker): void {
  sw.postMessage({ type: 'SKIP_WAITING' });
  window.location.reload();
}
