import React from 'react';
import { ArrowDownToLine, X } from 'lucide-react';
import { APK_FILE_NAME, type AppUpdateInfo } from '../utils/appUpdater';

interface UpdateNotificationPopupProps {
  update: AppUpdateInfo;
  onDismiss: () => void;
}

export const UpdateNotificationPopup: React.FC<UpdateNotificationPopupProps> = ({
  update,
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
      <div className="bg-[#FFFFFF] dark:bg-[#0F1A14] border border-[#15803D]/25 dark:border-[#22C55E]/30 rounded-2xl shadow-[0_18px_42px_-12px_rgba(13,31,20,0.22)] dark:shadow-[0_18px_42px_-12px_rgba(0,0,0,0.65)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#E8F5EC] dark:bg-[#182920] text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
              <ArrowDownToLine className="w-5 h-5" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2
                id="app-update-title"
                className="font-display text-sm font-semibold text-[#0D1F14] dark:text-white"
              >
                App update available
              </h2>
              <p className="text-xs text-[#4B6354] dark:text-[#8DA696] tabular-nums mt-0.5">
                {update.latestVersionLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss update notification"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mt-2 -mr-2 rounded-full text-[#4B6354] dark:text-[#8DA696] hover:text-[#0D1F14] dark:hover:text-white hover:bg-[#15803D]/[0.07] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p
          id="app-update-desc"
          className="mt-2 text-xs text-[#4B6354] dark:text-[#8DA696] leading-relaxed"
        >
          A newer build is ready on GitHub (installed: {update.currentVersionLabel}).
          Download <span className="font-medium text-[#0D1F14] dark:text-white">{APK_FILE_NAME}</span> to update.
        </p>

        <div className="mt-3.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium text-[#4B6354] dark:text-[#8DA696] hover:text-[#0D1F14] dark:hover:text-white hover:bg-[#15803D]/[0.07] dark:hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Later
          </button>

          <a
            href={update.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={APK_FILE_NAME}
            onClick={onDismiss}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-display font-semibold bg-[#15803D] hover:bg-[#16A34A] text-white shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] whitespace-nowrap shrink-0"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Update</span>
          </a>
        </div>
      </div>
    </div>
  );
};
