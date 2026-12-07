import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[#B91C1C]/25 bg-[#FEF2F2] px-4 py-2 text-center text-xs font-medium text-[#991B1B] dark:border-[#F87171]/25 dark:bg-[#2A1515] dark:text-[#FCA5A5]"
    >
      <span className="inline-flex items-center justify-center gap-2">
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          لا يوجد اتصال بالإنترنت — يتطلب عرض صفحات المصحف والاستماع للتلاوة اتصالاً نشطاً بالإنترنت.
        </span>
      </span>
    </div>
  );
}
