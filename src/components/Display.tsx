import React, { useRef, useState } from 'react';
import { Check, ClipboardPaste, Copy, Delete } from 'lucide-react';

interface DisplayProps {
  formattedValue: string;
  rawCopyValue: string;
  expression: string;
  livePreview: string | null;
  error: string | null;
  canBackspace: boolean;
  onBackspace: () => void;
  onPasteValue: (rawText: string) => boolean;
}

function getDynamicFontSize(text: string): string {
  const len = text.length;
  if (len <= 7) return 'text-[3.75rem] sm:text-[4.5rem] leading-[1.05]';
  if (len <= 10) return 'text-[3rem] sm:text-[3.5rem] leading-[1.08]';
  if (len <= 13) return 'text-[2.35rem] sm:text-[2.75rem] leading-[1.1]';
  if (len <= 16) return 'text-[1.95rem] sm:text-[2.25rem] leading-[1.12]';
  return 'text-[1.6rem] sm:text-[1.85rem] leading-[1.15]';
}

export const Display: React.FC<DisplayProps> = ({
  formattedValue,
  rawCopyValue,
  expression,
  livePreview,
  error,
  canBackspace,
  onBackspace,
  onPasteValue,
}) => {
  const [copied, setCopied] = useState(false);
  const [pasteStatus, setPasteStatus] = useState<'idle' | 'pasted' | 'invalid'>('idle');
  const touchStartX = useRef<number | null>(null);

  const handleCopy = async () => {
    if (error) return;
    try {
      await navigator.clipboard.writeText(rawCopyValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = rawCopyValue;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handlePasteClick = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const ok = onPasteValue(text);
      setPasteStatus(ok ? 'pasted' : 'invalid');
      window.setTimeout(() => setPasteStatus('idle'), 1500);
    } catch {
      setPasteStatus('invalid');
      window.setTimeout(() => setPasteStatus('idle'), 1500);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 36 && canBackspace) {
      onBackspace();
    }
  };

  const fontSizeClass = error
    ? 'text-[1.75rem] sm:text-[2rem] leading-tight'
    : getDynamicFontSize(formattedValue);

  return (
    <div
      className="flex flex-col justify-end px-2 pt-2 pb-3 sm:pb-4 min-h-[144px] sm:min-h-[168px] select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top inline display utility strip */}
      <div className="flex items-center justify-between gap-3 mb-2 min-h-[36px]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            disabled={Boolean(error)}
            aria-label={copied ? 'Copied result' : 'Copy calculation result'}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#4B6354] hover:text-[#0D1F14] hover:bg-[#15803D]/[0.07] dark:text-[#8DA696] dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
                <span className="text-[#15803D] dark:text-[#4ADE80]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePasteClick}
            aria-label="Paste number from clipboard"
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#4B6354] hover:text-[#0D1F14] hover:bg-[#15803D]/[0.07] dark:text-[#8DA696] dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] cursor-pointer whitespace-nowrap shrink-0"
          >
            {pasteStatus === 'pasted' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
                <span className="text-[#15803D] dark:text-[#4ADE80]">Pasted</span>
              </>
            ) : pasteStatus === 'invalid' ? (
              <span className="text-[#DC2626] dark:text-[#F87171]">No number</span>
            ) : (
              <>
                <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Paste</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onBackspace}
            disabled={!canBackspace}
            aria-label="Delete last digit"
            title="Backspace"
            className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] px-2 rounded-lg text-[#4B6354] hover:text-[#0D1F14] hover:bg-[#15803D]/[0.07] dark:text-[#8DA696] dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors duration-150 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] cursor-pointer"
          >
            <Delete className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Real-time evaluated preview when typing multi-term expressions */}
        <div className="text-right min-w-0">
          {livePreview && (
            <span
              aria-live="polite"
              className="text-sm font-display font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80] truncate block"
            >
              = {livePreview}
            </span>
          )}
        </div>
      </div>

      {/* Expression line */}
      <div className="min-h-[26px] flex items-center justify-end overflow-x-auto">
        <p
          aria-label="Current mathematical expression"
          className="text-right text-[1rem] sm:text-[1.125rem] font-display font-normal tabular-nums text-[#4B6354] dark:text-[#8DA696] whitespace-nowrap"
        >
          {expression}
        </p>
      </div>

      {/* Primary calculation display */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="mt-1 flex items-end justify-end min-h-[68px] sm:min-h-[82px] overflow-hidden"
      >
        {error ? (
          <div className="text-right">
            <p className="font-display font-medium text-[#DC2626] dark:text-[#F87171] tracking-tight">
              {error}
            </p>
            <p className="text-xs text-[#4B6354] dark:text-[#8DA696] mt-1">
              Press AC or enter a number to continue
            </p>
          </div>
        ) : (
          <p
            className={`font-display font-light tabular-nums tracking-[-0.03em] text-right text-[#0D1F14] dark:text-white whitespace-nowrap transition-[font-size] duration-150 ${fontSizeClass}`}
          >
            {formattedValue}
          </p>
        )}
      </div>
    </div>
  );
};
