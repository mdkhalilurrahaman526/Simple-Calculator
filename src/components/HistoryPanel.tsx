import React, { useState } from 'react';
import { Check, Clock, Copy, Trash2, X } from 'lucide-react';
import type { HistoryItem } from '../utils/calculatorEngine';

interface HistoryPanelProps {
  history: HistoryItem[];
  onSelectResult: (rawValue: string) => void;
  onClearHistory: () => void;
  onCloseMobile?: () => void;
  isMobileSheet?: boolean;
}

function formatTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  onSelectResult,
  onClearHistory,
  onCloseMobile,
  isMobileSheet = false,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyItem = async (
    e: React.MouseEvent,
    item: HistoryItem
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(item.result);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = item.result;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopiedId(item.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === item.id ? null : prev));
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-900/[0.07] dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-base font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            History
          </h2>
          {history.length > 0 && (
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              · {history.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearHistory}
            disabled={history.length === 0}
            aria-label="Clear calculation history"
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#DC2626]/[0.08] dark:hover:bg-[#F87171]/[0.12] transition-colors duration-150 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>

          {isMobileSheet && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close history"
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-full bg-slate-900/[0.06] dark:bg-white/[0.1] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.16] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto history-scroll px-5 py-2">
        {history.length === 0 ? (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-6 py-10">
            <div className="w-11 h-11 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.06] flex items-center justify-center mb-3 text-[#64748B] dark:text-[#94A3B8]">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="font-display text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              No calculations yet
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-[220px] leading-relaxed">
              Completed calculations will appear here so you can copy or reuse any result.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
            {history.map((item) => {
              const isCopied = copiedId === item.id;
              return (
                <li key={item.id} className="group py-3 first:pt-2 last:pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={(e) => handleCopyItem(e, item)}
                      aria-label={isCopied ? 'Copied result' : `Copy ${item.formattedResult}`}
                      title="Copy result"
                      className="mt-1 inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] hover:bg-slate-900/[0.05] dark:hover:text-[#F8FAFC] dark:hover:bg-white/[0.08] transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="w-4 h-4 text-[#16A34A] dark:text-[#4ADE80]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectResult(item.result);
                        if (isMobileSheet && onCloseMobile) {
                          onCloseMobile();
                        }
                      }}
                      aria-label={`Use result ${item.formattedResult} from ${item.expression}`}
                      className="flex-1 min-w-0 text-right py-1 px-2 -mr-2 rounded-xl hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.05] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] cursor-pointer"
                    >
                      <div className="flex items-center justify-end gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <span>{formatTime(item.timestamp)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-display tabular-nums truncate">
                          {item.expression}
                        </span>
                      </div>
                      <div className="mt-0.5 font-display text-xl font-medium tabular-nums text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        = {item.formattedResult}
                      </div>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
