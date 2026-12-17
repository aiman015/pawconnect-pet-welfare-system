import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import api from '../../api/axios';

const OfflineBanner = () => {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = async () => {
    setChecking(true);
    try {
      await api.get('/health');
      setIsOffline(false);
    } catch {
      setIsOffline(!navigator.onLine);
    } finally {
      setChecking(false);
    }
  };

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 bg-danger px-4 py-2 text-xs font-bold text-white shadow-soft-sm"
    >
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="h-4 w-4" />
        You appear to be offline. Emergency checklists remain cached locally.
      </span>
      <button
        type="button"
        onClick={handleRetry}
        disabled={checking}
        className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-white/30 disabled:opacity-60"
      >
        <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} />
        {checking ? 'Checking…' : 'Retry'}
      </button>
    </div>
  );
};

export default OfflineBanner;
