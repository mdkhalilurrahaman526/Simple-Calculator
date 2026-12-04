import React, { useState } from 'react';
import { Info, X } from 'lucide-react';

/**
 * Official Google AdMob Test Banner Ad Unit IDs (public Google Mobile Ads test constants).
 * When packaged in a native container (e.g. Capacitor / WebView bridge), bind
 * @capacitor-community/admob or native MobileAds SDK to these IDs.
 */
export const ADMOB_TEST_BANNER_IDS = {
  android: 'ca-app-pub-3940256099942544/6300978111',
  ios: 'ca-app-pub-3940256099942544/2934735716',
} as const;

export const AdMobTestBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="AdMob test banner advertisement"
      className="w-full flex flex-col items-center justify-center pt-2 pb-1 shrink-0"
    >
      <div className="relative w-full max-w-[360px] h-[52px] bg-[#FFFFFF] dark:bg-[#0E1726] border border-[#1D4ED8]/[0.14] dark:border-white/[0.1] rounded-xl px-3 flex items-center justify-between gap-2.5 overflow-hidden">
        {/* Left: Official AdMob Test Ad Mark + Sample Banner Content */}
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-tight bg-[#1D4ED8] text-white shrink-0">
            Test Ad
          </span>
          <div className="min-w-0">
            <p className="font-display text-xs font-medium text-[#0F172A] dark:text-white truncate">
              AdMob Banner (320×50)
            </p>
            <p className="text-[10px] text-[#475B75] dark:text-[#8EA4C2] tabular-nums truncate">
              {ADMOB_TEST_BANNER_IDS.android}
            </p>
          </div>
        </div>

        {/* Right: AdChoices Info & Close Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowInfo((prev) => !prev)}
            aria-label="About AdMob test banner"
            title="Test ad unit details"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#475B75] dark:text-[#8EA4C2] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#1D4ED8]/[0.07] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Close test ad banner"
            title="Hide banner"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#475B75] dark:text-[#8EA4C2] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#1D4ED8]/[0.07] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {showInfo && (
        <p className="mt-1.5 text-[11px] text-center text-[#475B75] dark:text-[#8EA4C2] max-w-[360px] px-2">
          Web preview of Google&apos;s official AdMob Test Banner slot (iOS:{' '}
          <span className="tabular-nums">{ADMOB_TEST_BANNER_IDS.ios}</span>). Native AdMob SDK
          renders inside Android/iOS builds.
        </p>
      )}
    </div>
  );
};
