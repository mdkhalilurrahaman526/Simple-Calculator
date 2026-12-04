import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import type { AppUpdateInfo } from '../utils/appUpdater';

interface UpdateNotificationPopupProps {
  update: AppUpdateInfo;
  isUpdating: boolean;
  errorMessage: string | null;
  onUpdateNow: () => void;
  onDismiss: () => void;
}

export const UpdateNotificationPopup: React.FC<UpdateNotificationPopupProps> = ({
  update,
  isUpdating,
  errorMessage,
  onUpdateNow,
  onDismiss,
}) => {
  return (
    <div
      role="alertdialog"
      aria-modal="false"
      aria-labelledby="app-update-title"
      aria-describedby="app-update-desc"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-[410px]"
    >
      <div className="bg-[#FFFFFF] dark:bg-[#18100A] border border-[#C2410C]/25 dark:border-[#FB923C]/30 rounded-2xl shadow-[0_18px_42px_-12px_rgba(28,18,11,0.24)] dark:shadow-[0_18px_42px_-12px_rgba(0,0,0,0.65)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {isUpdating ? (
              <div className="w-10 h-10 rounded-xl bg-[#FDF2E9] dark:bg-[#2B1B11] text-[#C2410C] dark:text-[#FB923C] flex items-center justify-center shrink-0 mt-0.5">
                <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
              </div>
            ) : (
              <img
                src="/calculator-icon.svg"
                alt="Simple Calculator logo"
                className="w-10 h-10 rounded-xl shrink-0 mt-0.5 shadow-xs"
              />
            )}

            <div className="min-w-0">
              <h2
                id="app-update-title"
                className="font-display text-sm font-semibold text-[#1C120B] dark:text-white"
              >
                App update available
              </h2>
              <p className="text-xs text-[#6E5340] dark:text-[#BFA594] tabular-nums mt-0.5">
                {update.latestVersionLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            disabled={isUpdating}
            aria-label="Dismiss update notification"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mt-2 -mr-2 rounded-full text-[#6E5340] dark:text-[#BFA594] hover:text-[#1C120B] dark:hover:text-white hover:bg-[#C2410C]/[0.08] dark:hover:bg-white/[0.08] transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p
          id="app-update-desc"
          className="mt-2 text-xs text-[#6E5340] dark:text-[#BFA594] leading-relaxed"
        >
          A newer version is ready (installed: {update.currentVersionLabel}). Tap{' '}
          <span className="font-medium text-[#1C120B] dark:text-white">Update Now</span> to
          update directly inside the app.
        </p>

        {errorMessage && (
          <p
            role="status"
            className="mt-2 text-xs text-[#DC2626] dark:text-[#F87171] leading-snug"
          >
            {errorMessage}
          </p>
        )}

        <div className="mt-3.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            disabled={isUpdating}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium text-[#6E5340] dark:text-[#BFA594] hover:text-[#1C120B] dark:hover:text-white hover:bg-[#C2410C]/[0.08] dark:hover:bg-white/[0.08] transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer whitespace-nowrap shrink-0"
          >
            Later
          </button>

          <button
            type="button"
            onClick={onUpdateNow}
            disabled={isUpdating}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-display font-semibold bg-[#C2410C] hover:bg-[#EA580C] disabled:opacity-75 text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isUpdating ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isUpdating ? 'Updating…' : 'Update Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
