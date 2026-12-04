import React, { useCallback, useEffect, useRef, useState } from 'react';
import { History, Moon, Sun } from 'lucide-react';
import { AdMobTestBanner } from './components/AdMobTestBanner';
import { CalcButton } from './components/CalcButton';
import { ConverterGrid } from './components/ConverterGrid';
import { ConverterWorkspace } from './components/ConverterWorkspace';
import { Display } from './components/Display';
import { HistoryPanel } from './components/HistoryPanel';
import { UpdateNotificationPopup } from './components/UpdateNotificationPopup';
import {
  applyInAppUpdate,
  type AppUpdateInfo,
  checkForAppUpdate,
} from './utils/appUpdater';
import {
  applyPercentage,
  backspace,
  type CalcState,
  clearEntryOrAll,
  createInitialState,
  evaluateEquals,
  getActiveOperator,
  getLiveExpressionDisplay,
  getLivePreviewResult,
  type HistoryItem,
  inputDecimal,
  inputDigit,
  inputOperator,
  type Operator,
  pasteNumber,
  shouldShowClearEntry,
  toggleSign,
} from './utils/calculatorEngine';
import type { ConverterCategoryId } from './utils/converters';
import { formatDisplayNumber } from './utils/decimalMath';

type AppMode = 'calculator' | 'converter';

const HISTORY_STORAGE_KEY = 'calc_history_v1';
const THEME_STORAGE_KEY = 'calc_theme_v2';
const MAX_HISTORY_ITEMS = 50;

function loadInitialHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('calculator');
  const [selectedConverter, setSelectedConverter] =
    useState<ConverterCategoryId | null>(null);
  const [state, setState] = useState<CalcState>(createInitialState);
  const [history, setHistory] = useState<HistoryItem[]>(loadInitialHistory);
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [isUpdatingApp, setIsUpdatingApp] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const lastUpdateCheckRef = useRef<number>(0);

  const runUpdateCheck = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastUpdateCheckRef.current < 30000) {
      return;
    }
    lastUpdateCheckRef.current = now;
    const info = await checkForAppUpdate();
    if (info) {
      setUpdateInfo(info);
      setUpdateError(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) {
        void runUpdateCheck(true);
      }
    }, 900);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !isUpdatingApp) {
        void runUpdateCheck(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isUpdatingApp, runUpdateCheck]);

  const handleUpdateNow = useCallback(async () => {
    if (!updateInfo || isUpdatingApp) return;
    setIsUpdatingApp(true);
    setUpdateError(null);
    try {
      await applyInAppUpdate(updateInfo);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Could not apply update right now. Please check your connection and try again.';
      setUpdateError(msg);
      setIsUpdatingApp(false);
    }
  }, [isUpdatingApp, updateInfo]);

  const handleDismissUpdate = useCallback(() => {
    if (isUpdatingApp) return;
    setUpdateError(null);
    setUpdateInfo(null);
  }, [isUpdatingApp]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const flashKey = useCallback((keyId: string) => {
    setPressedKey(keyId);
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
    }
    pressTimerRef.current = window.setTimeout(() => {
      setPressedKey(null);
    }, 130);
  }, []);

  const handleDigit = useCallback((digit: string) => {
    setState((prev) => inputDigit(prev, digit));
  }, []);

  const handleDecimal = useCallback(() => {
    setState((prev) => inputDecimal(prev));
  }, []);

  const handleOperator = useCallback((op: Operator) => {
    setState((prev) => inputOperator(prev, op));
  }, []);

  const handleToggleSign = useCallback(() => {
    setState((prev) => toggleSign(prev));
  }, []);

  const handlePercentage = useCallback(() => {
    setState((prev) => applyPercentage(prev));
  }, []);

  const handleBackspace = useCallback(() => {
    setState((prev) => backspace(prev));
  }, []);

  const handleClear = useCallback((forceAll = false) => {
    setState((prev) => clearEntryOrAll(prev, forceAll));
  }, []);

  const handleEquals = useCallback(() => {
    setState((prev) => {
      const { nextState, historyEntry } = evaluateEquals(prev);
      if (historyEntry) {
        setHistory((prevHistory) => [
          historyEntry,
          ...prevHistory.slice(0, MAX_HISTORY_ITEMS - 1),
        ]);
      }
      return nextState;
    });
  }, []);

  const handleSelectHistoryResult = useCallback((rawValue: string) => {
    setMode('calculator');
    setState((prev) => {
      if (prev.awaitingOperand && prev.tokens.length > 0) {
        return {
          ...prev,
          currentInput: rawValue,
          awaitingOperand: false,
          completedExpression: null,
          error: null,
        };
      }
      return {
        ...createInitialState(),
        currentInput: rawValue,
      };
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handlePasteValue = useCallback((rawText: string): boolean => {
    const cleaned = rawText.trim().replace(/,/g, '').replace(/−/g, '-');
    if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) {
      return false;
    }
    setState((prev) => pasteNumber(prev, rawText) ?? prev);
    return true;
  }, []);

  useEffect(() => {
    if (mode !== 'calculator') return;
    const onPaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData('text');
      if (text && handlePasteValue(text)) {
        e.preventDefault();
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handlePasteValue, mode]);

  useEffect(() => {
    if (mode !== 'calculator') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const { key } = e;

      if (key >= '0' && key <= '9') {
        e.preventDefault();
        flashKey(key);
        handleDigit(key);
        return;
      }

      if (key === '.' || key === ',') {
        e.preventDefault();
        flashKey('.');
        handleDecimal();
        return;
      }

      if (key === '+') {
        e.preventDefault();
        flashKey('+');
        handleOperator('+');
        return;
      }

      if (key === '-') {
        e.preventDefault();
        flashKey('−');
        handleOperator('−');
        return;
      }

      if (key === '*' || key === 'x' || key === 'X') {
        e.preventDefault();
        flashKey('×');
        handleOperator('×');
        return;
      }

      if (key === '/') {
        e.preventDefault();
        flashKey('÷');
        handleOperator('÷');
        return;
      }

      if (key === '%') {
        e.preventDefault();
        flashKey('%');
        handlePercentage();
        return;
      }

      if (key === 'Enter' || key === '=') {
        e.preventDefault();
        flashKey('=');
        handleEquals();
        return;
      }

      if (key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }

      if (key === 'Escape' || key === 'Delete') {
        e.preventDefault();
        flashKey('AC');
        handleClear(true);
        return;
      }

      if (key === 'c' || key === 'C') {
        e.preventDefault();
        flashKey('AC');
        handleClear(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    flashKey,
    handleBackspace,
    handleClear,
    handleDecimal,
    handleDigit,
    handleEquals,
    handleOperator,
    handlePercentage,
    mode,
  ]);

  useEffect(() => {
    if (!mobileHistoryOpen) return;
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileHistoryOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [mobileHistoryOpen]);

  const activeOperator = getActiveOperator(state);
  const showClearEntry = shouldShowClearEntry(state);
  const clearLabel = showClearEntry ? 'C' : 'AC';
  const formattedDisplay = formatDisplayNumber(state.currentInput);
  const expressionDisplay = getLiveExpressionDisplay(state);
  const livePreview = getLivePreviewResult(state);
  const canBackspace =
    Boolean(state.error) ||
    state.isFreshResult ||
    state.awaitingOperand ||
    state.currentInput !== '0' ||
    state.tokens.length > 0;

  return (
    <div className="min-h-[100dvh] bg-[#FFFFFF] dark:bg-[#120B07] lg:bg-[#FAF5F0] lg:dark:bg-[#0A0604] text-[#1C120B] dark:text-white transition-colors duration-200 flex flex-col justify-center lg:px-8 lg:py-8">
      <main className="w-full max-w-md mx-auto lg:max-w-5xl flex-1 lg:flex-none flex flex-col lg:grid lg:grid-cols-[410px_1fr] lg:gap-6 lg:items-stretch">
        {/* Main Calculator & Converter Housing */}
        <section
          aria-label={mode === 'calculator' ? 'Calculator' : 'Converter'}
          className="flex-1 flex flex-col justify-between bg-[#FFFFFF] dark:bg-[#120B07] px-4 pt-3 pb-6 sm:px-6 sm:pt-5 sm:pb-7 lg:rounded-[38px] lg:border lg:border-[#C2410C]/[0.12] lg:dark:border-white/[0.08] lg:shadow-[0_24px_60px_-15px_rgba(194,65,12,0.1)] lg:dark:shadow-none min-h-[640px]"
        >
          {/* Minimalist Top Bar: History (mobile) | Calculator / Converter Tabs | Theme Toggle */}
          <div className="flex items-center justify-between gap-2 pb-2">
            <div className="flex items-center min-w-[44px]">
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(true)}
                aria-label="Open calculation history"
                className="lg:hidden inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full text-[#1C120B] dark:text-white hover:bg-[#C2410C]/[0.08] dark:hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] cursor-pointer"
              >
                <History className="w-[18px] h-[18px] text-[#C2410C] dark:text-[#FB923C]" aria-hidden="true" />
              </button>
            </div>

            {/* Calculator | Converter Switch */}
            <nav
              aria-label="Workspace mode"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F7EFE8] dark:bg-white/[0.07]"
            >
              <button
                type="button"
                aria-pressed={mode === 'calculator'}
                onClick={() => setMode('calculator')}
                className={`px-3.5 py-1.5 min-h-[34px] text-xs sm:text-sm font-display font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
                  mode === 'calculator'
                    ? 'bg-[#C2410C] text-white shadow-xs'
                    : 'text-[#6E5340] dark:text-[#BFA594] hover:text-[#1C120B] dark:hover:text-white'
                }`}
              >
                Calculator
              </button>
              <button
                type="button"
                aria-pressed={mode === 'converter'}
                onClick={() => {
                  setMode('converter');
                  setSelectedConverter(null);
                }}
                className={`px-3.5 py-1.5 min-h-[34px] text-xs sm:text-sm font-display font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
                  mode === 'converter'
                    ? 'bg-[#C2410C] text-white shadow-xs'
                    : 'text-[#6E5340] dark:text-[#BFA594] hover:text-[#1C120B] dark:hover:text-white'
                }`}
              >
                Converter
              </button>
            </nav>

            <div className="flex items-center justify-end min-w-[44px]">
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full text-[#1C120B] dark:text-white hover:bg-[#C2410C]/[0.08] dark:hover:bg-white/[0.1] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px] text-[#FB923C]" aria-hidden="true" />
                ) : (
                  <Moon className="w-[18px] h-[18px] text-[#C2410C]" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {mode === 'calculator' ? (
            <div className="flex flex-col justify-end mt-auto">
              <Display
                formattedValue={formattedDisplay}
                rawCopyValue={state.currentInput}
                expression={expressionDisplay}
                livePreview={livePreview}
                error={state.error}
                canBackspace={canBackspace}
                onBackspace={handleBackspace}
                onPasteValue={handlePasteValue}
              />

              <div
                role="group"
                aria-label="Calculator keypad"
                className="grid grid-cols-4 gap-3 sm:gap-3.5 pt-2"
              >
                <CalcButton
                  label={clearLabel}
                  ariaLabel={showClearEntry ? 'Clear current entry' : 'All clear'}
                  variant="function"
                  onClick={() => handleClear(false)}
                  isPressed={pressedKey === 'AC'}
                />
                <CalcButton
                  label="+/−"
                  ariaLabel="Toggle positive or negative sign"
                  variant="function"
                  onClick={handleToggleSign}
                />
                <CalcButton
                  label="%"
                  ariaLabel="Percentage"
                  variant="function"
                  onClick={handlePercentage}
                  isPressed={pressedKey === '%'}
                />
                <CalcButton
                  label="÷"
                  ariaLabel="Divide"
                  variant="operator"
                  onClick={() => handleOperator('÷')}
                  isActive={activeOperator === '÷'}
                  isPressed={pressedKey === '÷'}
                />

                <CalcButton
                  label="7"
                  ariaLabel="7"
                  variant="number"
                  onClick={() => handleDigit('7')}
                  isPressed={pressedKey === '7'}
                />
                <CalcButton
                  label="8"
                  ariaLabel="8"
                  variant="number"
                  onClick={() => handleDigit('8')}
                  isPressed={pressedKey === '8'}
                />
                <CalcButton
                  label="9"
                  ariaLabel="9"
                  variant="number"
                  onClick={() => handleDigit('9')}
                  isPressed={pressedKey === '9'}
                />
                <CalcButton
                  label="×"
                  ariaLabel="Multiply"
                  variant="operator"
                  onClick={() => handleOperator('×')}
                  isActive={activeOperator === '×'}
                  isPressed={pressedKey === '×'}
                />

                <CalcButton
                  label="4"
                  ariaLabel="4"
                  variant="number"
                  onClick={() => handleDigit('4')}
                  isPressed={pressedKey === '4'}
                />
                <CalcButton
                  label="5"
                  ariaLabel="5"
                  variant="number"
                  onClick={() => handleDigit('5')}
                  isPressed={pressedKey === '5'}
                />
                <CalcButton
                  label="6"
                  ariaLabel="6"
                  variant="number"
                  onClick={() => handleDigit('6')}
                  isPressed={pressedKey === '6'}
                />
                <CalcButton
                  label="−"
                  ariaLabel="Subtract"
                  variant="operator"
                  onClick={() => handleOperator('−')}
                  isActive={activeOperator === '−'}
                  isPressed={pressedKey === '−'}
                />

                <CalcButton
                  label="1"
                  ariaLabel="1"
                  variant="number"
                  onClick={() => handleDigit('1')}
                  isPressed={pressedKey === '1'}
                />
                <CalcButton
                  label="2"
                  ariaLabel="2"
                  variant="number"
                  onClick={() => handleDigit('2')}
                  isPressed={pressedKey === '2'}
                />
                <CalcButton
                  label="3"
                  ariaLabel="3"
                  variant="number"
                  onClick={() => handleDigit('3')}
                  isPressed={pressedKey === '3'}
                />
                <CalcButton
                  label="+"
                  ariaLabel="Add"
                  variant="operator"
                  onClick={() => handleOperator('+')}
                  isActive={activeOperator === '+'}
                  isPressed={pressedKey === '+'}
                />

                <CalcButton
                  label="0"
                  ariaLabel="0"
                  variant="number"
                  isWide
                  onClick={() => handleDigit('0')}
                  isPressed={pressedKey === '0'}
                />
                <CalcButton
                  label="."
                  ariaLabel="Decimal point"
                  variant="number"
                  onClick={handleDecimal}
                  isPressed={pressedKey === '.'}
                />
                <CalcButton
                  label="="
                  ariaLabel="Equals"
                  variant="operator"
                  onClick={handleEquals}
                  isPressed={pressedKey === '='}
                />
              </div>
            </div>
          ) : selectedConverter === null ? (
            <ConverterGrid
              onSelectCategory={(id) => setSelectedConverter(id)}
            />
          ) : (
            <ConverterWorkspace
              categoryId={selectedConverter}
              onBack={() => setSelectedConverter(null)}
            />
          )}
        </section>

        {/* Desktop Calculation History Sidebar */}
        <aside
          aria-label="Calculation history"
          className="hidden lg:flex flex-col bg-[#FFFFFF] dark:bg-[#18100A] rounded-[32px] border border-[#C2410C]/[0.12] dark:border-white/[0.08] shadow-[0_24px_60px_-15px_rgba(194,65,12,0.07)] dark:shadow-none overflow-hidden max-h-[700px]"
        >
          <div className="flex-1 min-h-0">
            <HistoryPanel
              history={history}
              onSelectResult={handleSelectHistoryResult}
              onClearHistory={handleClearHistory}
            />
          </div>

          <div className="px-5 py-3.5 border-t border-[#C2410C]/[0.1] dark:border-white/[0.08] text-xs text-[#6E5340] dark:text-[#BFA594] flex items-center justify-between gap-4">
            <span>Keyboard supported</span>
            <span className="font-display tabular-nums">
              0–9 · + − × ÷ · Enter · Backspace · Esc
            </span>
          </div>
        </aside>
      </main>

      {/* Bottom AdMob Test Banner Slot */}
      <div className="w-full max-w-md mx-auto lg:max-w-5xl px-4 pb-3 lg:px-0 lg:pt-4 lg:pb-0">
        <AdMobTestBanner />
      </div>

      {/* Mobile Bottom Sheet for History */}
      {mobileHistoryOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Calculation history"
        >
          <div
            onClick={() => setMobileHistoryOpen(false)}
            className="absolute inset-0 bg-[#0A0604]/60 backdrop-blur-sm transition-opacity"
          />
          <div className="relative z-10 bg-[#FFFFFF] dark:bg-[#18100A] rounded-t-3xl border-t border-[#C2410C]/[0.12] dark:border-white/[0.1] h-[72dvh] max-h-[600px] flex flex-col shadow-2xl">
            <div className="pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#C2410C]/20 dark:bg-white/20" />
            </div>
            <div className="flex-1 min-h-0">
              <HistoryPanel
                history={history}
                onSelectResult={handleSelectHistoryResult}
                onClearHistory={handleClearHistory}
                onCloseMobile={() => setMobileHistoryOpen(false)}
                isMobileSheet
              />
            </div>
          </div>
        </div>
      )}
      {updateInfo && (
        <UpdateNotificationPopup
          update={updateInfo}
          isUpdating={isUpdatingApp}
          errorMessage={updateError}
          onUpdateNow={handleUpdateNow}
          onDismiss={handleDismissUpdate}
        />
      )}
    </div>
  );
}
