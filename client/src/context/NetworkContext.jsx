import { createContext, useContext, useEffect, useState } from 'react';

const LITE_STORAGE_KEY = 'railsaathi_lite_mode';

function readConnectionInfo() {
  if (typeof navigator === 'undefined') {
    return { effectiveType: '4g', saveData: false, isSlow: false };
  }
  const conn =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;
  const effectiveType = conn?.effectiveType || '4g';
  const saveData = Boolean(conn?.saveData);
  const isSlow =
    saveData || effectiveType === 'slow-2g' || effectiveType === '2g' || effectiveType === '3g';
  return { effectiveType, saveData, isSlow };
}

const NetworkContext = createContext(null);

export function NetworkProvider({ children }) {
  const [connInfo, setConnInfo] = useState(readConnectionInfo);
  const [manualLite, setManualLite] = useState(() => {
    if (typeof localStorage === 'undefined') return null;
    const saved = localStorage.getItem(LITE_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
    return null;
  });
  const [servingCachedData, setServingCachedData] = useState(false);

  useEffect(() => {
    const conn =
      typeof navigator !== 'undefined'
        ? navigator.connection || navigator.mozConnection || navigator.webkitConnection
        : null;
    if (!conn?.addEventListener) return undefined;
    const onChange = () => setConnInfo(readConnectionInfo());
    conn.addEventListener('change', onChange);
    return () => conn.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onCacheHit = () => setServingCachedData(true);
    const onLiveHit = () => setServingCachedData(false);
    window.addEventListener('railsaathi:cache-hit', onCacheHit);
    window.addEventListener('railsaathi:live-hit', onLiveHit);
    return () => {
      window.removeEventListener('railsaathi:cache-hit', onCacheHit);
      window.removeEventListener('railsaathi:live-hit', onLiveHit);
    };
  }, []);

  const liteMode = manualLite === true;

  function toggleLiteMode() {
    const next = !liteMode;
    setManualLite(next);
    try {
      localStorage.setItem(LITE_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage quota failure
    }
  }

  return (
    <NetworkContext.Provider
      value={{
        effectiveType: connInfo.effectiveType,
        saveData: connInfo.saveData,
        isSlowConnection: connInfo.isSlow,
        liteMode,
        toggleLiteMode,
        servingCachedData,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetworkStatus() {
  const ctx = useContext(NetworkContext);
  if (!ctx) {
    throw new Error('useNetworkStatus must be used inside NetworkProvider');
  }
  return ctx;
}
