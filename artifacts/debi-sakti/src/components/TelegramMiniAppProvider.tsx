import { createContext, useContext, useEffect, useState } from 'react';
import { VerifyTelegramMiniAppInitDataResponse } from '@workspace/api-zod';

type TelegramMiniAppStatus = 'checking' | 'browser' | 'verifying' | 'verified' | 'unavailable';
type TelegramMiniAppContextValue = { status: TelegramMiniAppStatus };

type TelegramWebApp = {
  initData: string;
  ready: () => void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

const TelegramMiniAppContext = createContext<TelegramMiniAppContextValue>({ status: 'checking' });

export function useTelegramMiniApp() {
  return useContext(TelegramMiniAppContext);
}

export function TelegramMiniAppProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<TelegramMiniAppStatus>('checking');

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    const initData = webApp?.initData;
    if (!webApp || typeof initData !== 'string' || initData.length === 0) {
      setStatus('browser');
      return;
    }

    try {
      webApp.ready();
    } catch {
      // A failing Telegram bridge must not prevent the normal app from rendering.
    }

    let active = true;
    setStatus('verifying');
    void fetch('/api/telegram/verify-init-data', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData }),
    }).then(async response => {
      const payload: unknown = await response.json().catch(() => null);
      const verification = VerifyTelegramMiniAppInitDataResponse.safeParse(payload);
      if (!active) return;
      setStatus(response.ok && verification.success && verification.data.verified ? 'verified' : 'unavailable');
    }).catch(() => {
      if (active) setStatus('unavailable');
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <TelegramMiniAppContext.Provider value={{ status }}>
      {children}
    </TelegramMiniAppContext.Provider>
  );
}
