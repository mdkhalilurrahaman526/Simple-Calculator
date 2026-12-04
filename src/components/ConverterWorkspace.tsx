import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  Copy,
  Delete,
  RefreshCw,
} from 'lucide-react';
import {
  calculateBmi,
  calculateDiscount,
  convertCurrencyValue,
  convertNumeralBase,
  convertStandardValue,
  CURRENCIES,
  fetchLiveRates,
  isValidDigitForBase,
  loadCachedRates,
  NUMERAL_BASES,
  STANDARD_CATEGORIES,
  type CachedRates,
  type ConverterCategoryId,
  type NumeralBaseId,
} from '../utils/converters';
import { formatDisplayNumber } from '../utils/decimalMath';

interface ConverterWorkspaceProps {
  categoryId: ConverterCategoryId;
  onBack: () => void;
}

const CATEGORY_TITLES: Record<ConverterCategoryId, string> = {
  currency: 'Currency',
  length: 'Length',
  mass: 'Mass',
  area: 'Area',
  time: 'Time',
  data: 'Data',
  discount: 'Discount',
  volume: 'Volume',
  numeral: 'Numeral system',
  speed: 'Speed',
  temperature: 'Temperature',
  bmi: 'BMI',
};

const HEX_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const ConverterWorkspace: React.FC<ConverterWorkspaceProps> = ({
  categoryId,
  onBack,
}) => {
  const [activeField, setActiveField] = useState<'a' | 'b'>('a');
  const [valueA, setValueA] = useState<string>('1');
  const [valueB, setValueB] = useState<string>('0');

  const [fromUnit, setFromUnit] = useState<string>('');
  const [toUnit, setToUnit] = useState<string>('');

  const [fromBase, setFromBase] = useState<NumeralBaseId>('dec');
  const [toBase, setToBase] = useState<NumeralBaseId>('hex');

  const [bmiSystem, setBmiSystem] = useState<'metric' | 'imperial'>('metric');

  const [currencyRates, setCurrencyRates] = useState<CachedRates>(loadCachedRates);
  const [isRefreshingRates, setIsRefreshingRates] = useState(false);

  const [copiedResult, setCopiedResult] = useState(false);

  useEffect(() => {
    setActiveField('a');
    setCopiedResult(false);

    if (categoryId === 'currency') {
      setFromUnit('USD');
      setToUnit('EUR');
      setValueA('100');
      return;
    }

    if (categoryId === 'numeral') {
      setFromBase('dec');
      setToBase('hex');
      setValueA('255');
      return;
    }

    if (categoryId === 'discount') {
      setValueA('100');
      setValueB('20');
      return;
    }

    if (categoryId === 'bmi') {
      setBmiSystem('metric');
      setValueA('70');
      setValueB('175');
      return;
    }

    const cfg = STANDARD_CATEGORIES[categoryId];
    setFromUnit(cfg.defaultFrom);
    setToUnit(cfg.defaultTo);
    setValueA('1');
  }, [categoryId]);

  const refreshRates = useCallback(async () => {
    setIsRefreshingRates(true);
    try {
      const fresh = await fetchLiveRates();
      setCurrencyRates(fresh);
    } catch {
      // Keep cached/reference rates quietly if offline
    } finally {
      setIsRefreshingRates(false);
    }
  }, []);

  useEffect(() => {
    if (categoryId === 'currency') {
      refreshRates();
    }
  }, [categoryId, refreshRates]);

  const isTwoFieldIndependent = categoryId === 'discount' || categoryId === 'bmi';
  const isStandard =
    categoryId !== 'currency' &&
    categoryId !== 'numeral' &&
    categoryId !== 'discount' &&
    categoryId !== 'bmi';

  const getConvertedOutput = (): string => {
    if (categoryId === 'currency') {
      return activeField === 'a'
        ? convertCurrencyValue(valueA, fromUnit, toUnit, currencyRates.rates)
        : convertCurrencyValue(valueB, toUnit, fromUnit, currencyRates.rates);
    }
    if (categoryId === 'numeral') {
      return convertNumeralBase(valueA, fromBase, toBase);
    }
    if (isStandard) {
      return activeField === 'a'
        ? convertStandardValue(categoryId, valueA, fromUnit, toUnit)
        : convertStandardValue(categoryId, valueB, toUnit, fromUnit);
    }
    return '0';
  };

  const convertedDisplay = getConvertedOutput();
  const discountResult =
    categoryId === 'discount' ? calculateDiscount(valueA, valueB) : null;
  const bmiResult =
    categoryId === 'bmi' ? calculateBmi(valueA, valueB, bmiSystem) : null;

  const currentEditableValue =
    isTwoFieldIndependent || activeField === 'a'
      ? activeField === 'b' && isTwoFieldIndependent
        ? valueB
        : valueA
      : valueB;

  const setCurrentEditableValue = useCallback(
    (updater: (prev: string) => string) => {
      if (isTwoFieldIndependent) {
        if (activeField === 'a') {
          setValueA(updater);
        } else {
          setValueB(updater);
        }
        return;
      }
      if (activeField === 'a') {
        setValueA(updater);
      } else {
        setValueB(updater);
      }
    },
    [activeField, isTwoFieldIndependent]
  );

  const handleDigitInput = useCallback(
    (ch: string) => {
      if (categoryId === 'numeral') {
        if (!isValidDigitForBase(ch, fromBase)) return;
        setValueA((prev) => {
          if (prev === '0') return ch.toUpperCase();
          if (prev.length >= 16) return prev;
          return `${prev}${ch.toUpperCase()}`;
        });
        return;
      }

      if (!/^[0-9]$/.test(ch)) return;

      setCurrentEditableValue((prev) => {
        if (prev === '0') return ch;
        if (prev === '-0') return `-${ch}`;
        if (prev.replace(/[^0-9]/g, '').length >= 12) return prev;
        return `${prev}${ch}`;
      });
    },
    [categoryId, fromBase, setCurrentEditableValue]
  );

  const handleDecimalInput = useCallback(() => {
    if (categoryId === 'numeral') return;
    setCurrentEditableValue((prev) => {
      if (prev.includes('.')) return prev;
      return `${prev}.`;
    });
  }, [categoryId, setCurrentEditableValue]);

  const handleToggleNegative = useCallback(() => {
    if (categoryId !== 'temperature') return;
    setCurrentEditableValue((prev) => {
      if (prev === '0') return '-0';
      if (prev === '-0') return '0';
      return prev.startsWith('-') ? prev.slice(1) : `-${prev}`;
    });
  }, [categoryId, setCurrentEditableValue]);

  const handleBackspace = useCallback(() => {
    setCurrentEditableValue((prev) => {
      if (prev.length <= 1 || (prev.startsWith('-') && prev.length === 2)) {
        return '0';
      }
      const next = prev.slice(0, -1);
      return next === '-' ? '0' : next;
    });
  }, [setCurrentEditableValue]);

  const handleClear = useCallback(() => {
    setCurrentEditableValue(() => '0');
  }, [setCurrentEditableValue]);

  const handleSwapUnits = () => {
    if (categoryId === 'numeral') {
      const nextVal = convertNumeralBase(valueA, fromBase, toBase);
      setFromBase(toBase);
      setToBase(fromBase);
      setValueA(nextVal);
      return;
    }

    const prevFrom = fromUnit;
    const prevTo = toUnit;
    setFromUnit(prevTo);
    setToUnit(prevFrom);
    if (activeField === 'b') {
      setValueA(valueB);
      setActiveField('a');
    }
  };

  const handleSwitchEditableField = (target: 'a' | 'b') => {
    if (!isTwoFieldIndependent && categoryId !== 'numeral') {
      if (target === 'b' && activeField === 'a') {
        setValueB(convertedDisplay.replace(/,/g, ''));
      } else if (target === 'a' && activeField === 'b') {
        setValueA(convertedDisplay.replace(/,/g, ''));
      }
    }
    setActiveField(target);
  };

  const handleCopyOutput = async () => {
    const rawToCopy =
      categoryId === 'discount' && discountResult
        ? discountResult.rawFinalPrice.toFixed(2)
        : categoryId === 'bmi' && bmiResult
        ? bmiResult.formattedBmi
        : convertedDisplay.replace(/,/g, '');

    try {
      await navigator.clipboard.writeText(rawToCopy);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = rawToCopy;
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
    setCopiedResult(true);
    window.setTimeout(() => setCopiedResult(false), 1500);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'SELECT') return;

      const { key } = e;
      if (key >= '0' && key <= '9') {
        e.preventDefault();
        handleDigitInput(key);
        return;
      }
      if (categoryId === 'numeral' && /^[a-fA-F]$/.test(key)) {
        e.preventDefault();
        handleDigitInput(key.toUpperCase());
        return;
      }
      if (key === '.' || key === ',') {
        e.preventDefault();
        handleDecimalInput();
        return;
      }
      if (key === '-' && categoryId === 'temperature') {
        e.preventDefault();
        handleToggleNegative();
        return;
      }
      if (key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (key === 'Escape' || key === 'Delete') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    categoryId,
    handleBackspace,
    handleClear,
    handleDecimalInput,
    handleDigitInput,
    handleToggleNegative,
  ]);

  const unitList =
    categoryId === 'currency'
      ? CURRENCIES.map((c) => ({ id: c.code, label: `${c.code} · ${c.name}`, short: c.code }))
      : isStandard
      ? STANDARD_CATEGORIES[categoryId].units
      : [];

  const displayTopValue =
    categoryId === 'numeral'
      ? valueA
      : activeField === 'a'
      ? formatDisplayNumber(valueA)
      : convertedDisplay;

  const displayBottomValue =
    categoryId === 'numeral'
      ? convertedDisplay
      : activeField === 'b'
      ? formatDisplayNumber(valueB)
      : convertedDisplay;

  const getBmiCategoryColor = (cat: string) => {
    if (cat === 'Underweight') return 'text-[#0284C7] dark:text-[#38BDF8]';
    if (cat === 'Normal') return 'text-[#15803D] dark:text-[#4ADE80]';
    if (cat === 'Overweight') return 'text-[#D97706] dark:text-[#FBBF24]';
    return 'text-[#DC2626] dark:text-[#F87171]';
  };

  return (
    <div className="flex-1 flex flex-col justify-between pt-1">
      {/* Sub-header */}
      <div className="flex items-center justify-between gap-2 pb-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to all converters"
          className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 -ml-1 rounded-xl text-xs font-medium text-[#4B6354] dark:text-[#8DA696] hover:text-[#0D1F14] dark:hover:text-white hover:bg-[#15803D]/[0.07] dark:hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Converters</span>
        </button>

        <h2 className="font-display text-sm font-semibold text-[#0D1F14] dark:text-white truncate">
          {CATEGORY_TITLES[categoryId]}
        </h2>

        <div className="flex items-center gap-1 min-w-[72px] justify-end">
          {categoryId === 'currency' && (
            <button
              type="button"
              onClick={refreshRates}
              disabled={isRefreshingRates}
              aria-label="Refresh exchange rates"
              title={currencyRates.isLive ? 'Live rates' : 'Reference rates'}
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-xl text-[#4B6354] dark:text-[#8DA696] hover:text-[#0D1F14] dark:hover:text-white hover:bg-[#15803D]/[0.07] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshingRates ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyOutput}
            aria-label={copiedResult ? 'Copied converted value' : 'Copy converted value'}
            title="Copy result"
            className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-xl text-[#4B6354] dark:text-[#8DA696] hover:text-[#0D1F14] dark:hover:text-white hover:bg-[#15803D]/[0.07] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {copiedResult ? (
              <Check className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Converter Interactive Cards */}
      <div className="space-y-2.5 my-auto pb-3">
        {/* DISCOUNT MODE */}
        {categoryId === 'discount' && discountResult && (
          <>
            <div
              onClick={() => setActiveField('a')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setActiveField('a')}
              className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                activeField === 'a'
                  ? 'bg-[#F0F9F3] dark:bg-[#13251B] border-[#15803D] dark:border-[#22C55E]'
                  : 'bg-[#F6FAF7] dark:bg-[#0F1A14] border-[#15803D]/[0.08] dark:border-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#4B6354] dark:text-[#8DA696]">
                  Original price
                </span>
                <span className="font-display text-2xl font-medium tabular-nums text-[#0D1F14] dark:text-white">
                  {formatDisplayNumber(valueA)}
                </span>
              </div>
            </div>

            <div
              onClick={() => setActiveField('b')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setActiveField('b')}
              className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                activeField === 'b'
                  ? 'bg-[#F0F9F3] dark:bg-[#13251B] border-[#15803D] dark:border-[#22C55E]'
                  : 'bg-[#F6FAF7] dark:bg-[#0F1A14] border-[#15803D]/[0.08] dark:border-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#4B6354] dark:text-[#8DA696]">
                  Discount (% off)
                </span>
                <span className="font-display text-2xl font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                  {formatDisplayNumber(valueB)}%
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#E8F5EC] dark:bg-[#13281C] border border-[#15803D]/20 dark:border-[#22C55E]/25 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#4B6354] dark:text-[#8DA696]">Final price</p>
                <p className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80] mt-0.5 tabular-nums">
                  You save {discountResult.savedAmount}
                </p>
              </div>
              <p className="font-display text-3xl font-semibold tabular-nums text-[#0D1F14] dark:text-white">
                {discountResult.finalPrice}
              </p>
            </div>
          </>
        )}

        {/* BMI MODE */}
        {categoryId === 'bmi' && (
          <>
            <div className="flex items-center justify-end gap-1 pb-1">
              <div className="inline-flex p-0.5 rounded-xl bg-[#15803D]/[0.08] dark:bg-white/[0.07]">
                <button
                  type="button"
                  onClick={() => {
                    setBmiSystem('metric');
                    setValueA('70');
                    setValueB('175');
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    bmiSystem === 'metric'
                      ? 'bg-white dark:bg-[#182920] text-[#0D1F14] dark:text-white shadow-xs'
                      : 'text-[#4B6354] dark:text-[#8DA696]'
                  }`}
                >
                  Metric (kg / cm)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBmiSystem('imperial');
                    setValueA('154');
                    setValueB('69');
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    bmiSystem === 'imperial'
                      ? 'bg-white dark:bg-[#182920] text-[#0D1F14] dark:text-white shadow-xs'
                      : 'text-[#4B6354] dark:text-[#8DA696]'
                  }`}
                >
                  Imperial (lb / in)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveField('a')}
                className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                  activeField === 'a'
                    ? 'bg-[#F0F9F3] dark:bg-[#13251B] border-[#15803D] dark:border-[#22C55E]'
                    : 'bg-[#F6FAF7] dark:bg-[#0F1A14] border-[#15803D]/[0.08] dark:border-white/[0.07]'
                }`}
              >
                <span className="text-[11px] font-medium text-[#4B6354] dark:text-[#8DA696] block">
                  Weight ({bmiSystem === 'metric' ? 'kg' : 'lb'})
                </span>
                <span className="font-display text-2xl font-medium tabular-nums text-[#0D1F14] dark:text-white mt-0.5 block truncate">
                  {formatDisplayNumber(valueA)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveField('b')}
                className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                  activeField === 'b'
                    ? 'bg-[#F0F9F3] dark:bg-[#13251B] border-[#15803D] dark:border-[#22C55E]'
                    : 'bg-[#F6FAF7] dark:bg-[#0F1A14] border-[#15803D]/[0.08] dark:border-white/[0.07]'
                }`}
              >
                <span className="text-[11px] font-medium text-[#4B6354] dark:text-[#8DA696] block">
                  Height ({bmiSystem === 'metric' ? 'cm' : 'in'})
                </span>
                <span className="font-display text-2xl font-medium tabular-nums text-[#0D1F14] dark:text-white mt-0.5 block truncate">
                  {formatDisplayNumber(valueB)}
                </span>
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F6FAF7] dark:bg-[#0F1A14] border border-[#15803D]/[0.08] dark:border-white/[0.07]">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="text-xs text-[#4B6354] dark:text-[#8DA696]">Body Mass Index</span>
                  <p
                    className={`font-display text-sm font-semibold mt-0.5 ${
                      bmiResult ? getBmiCategoryColor(bmiResult.category) : 'text-[#4B6354]'
                    }`}
                  >
                    {bmiResult ? bmiResult.category : 'Enter weight and height'}
                  </p>
                </div>
                <span className="font-display text-3xl font-semibold tabular-nums text-[#0D1F14] dark:text-white">
                  {bmiResult ? bmiResult.formattedBmi : '—'}
                </span>
              </div>
              <div className="relative mt-3 h-2 rounded-full overflow-hidden bg-gradient-to-r from-[#0EA5E9] via-[#16A34A] via-60% to-[#EF4444]">
                {bmiResult && (
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#0D1F14] shadow-sm transition-all duration-150"
                    style={{ left: `${bmiResult.indicatorPercent}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-[10px] text-[#4B6354] dark:text-[#8DA696] mt-1 tabular-nums">
                <span>18.5</span>
                <span>25.0</span>
                <span>30.0</span>
              </div>
            </div>
          </>
        )}

        {/* STANDARD, CURRENCY, AND NUMERAL MODES */}
        {!isTwoFieldIndependent && (
          <>
            {/* Top Row (From) */}
            <div
              onClick={() => handleSwitchEditableField('a')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleSwitchEditableField('a')}
              className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                activeField === 'a' || categoryId === 'numeral'
                  ? 'bg-[#F0F9F3] dark:bg-[#13251B] border-[#15803D] dark:border-[#22C55E]'
                  : 'bg-[#F6FAF7] dark:bg-[#0F1A14] border-[#15803D]/[0.08] dark:border-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                {categoryId === 'numeral' ? (
                  <select
                    aria-label="Source numeral base"
                    value={fromBase}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const nextBase = e.target.value as NumeralBaseId;
                      setValueA((prev) => convertNumeralBase(prev, fromBase, nextBase));
                      setFromBase(nextBase);
                    }}
                    className="bg-transparent font-display text-sm font-semibold text-[#0D1F14] dark:text-white focus:outline-none cursor-pointer"
                  >
                    {NUMERAL_BASES.map((b) => (
                      <option key={b.id} value={b.id} className="bg-white dark:bg-[#0F1A14]">
                        {b.short} · {b.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    aria-label="Source unit"
                    value={fromUnit}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setFromUnit(e.target.value)}
                    className="bg-transparent font-display text-sm font-semibold text-[#0D1F14] dark:text-white focus:outline-none max-w-[165px] truncate cursor-pointer"
                  >
                    {unitList.map((u) => (
                      <option key={u.id} value={u.id} className="bg-white dark:bg-[#0F1A14]">
                        {u.label}
                      </option>
                    ))}
                  </select>
                )}

                <span
                  className={`font-display text-2xl sm:text-[1.75rem] font-medium tabular-nums truncate ${
                    activeField === 'a' || categoryId === 'numeral'
                      ? 'text-[#15803D] dark:text-[#4ADE80]'
                      : 'text-[#0D1F14] dark:text-white'
                  }`}
                >
                  {displayTopValue}
                </span>
              </div>
            </div>

            {/* Swap Button */}
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] text-[#4B6354] dark:text-[#8DA696]">
                {categoryId === 'currency'
                  ? currencyRates.isLive
                    ? 'Live exchange rate'
                    : 'Reference exchange rate'
                  : categoryId === 'numeral'
                  ? `${fromBase.toUpperCase()} → ${toBase.toUpperCase()}`
                  : 'Tap either value to edit'}
              </span>

              <button
                type="button"
                onClick={handleSwapUnits}
                aria-label="Swap units"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#15803D]/[0.09] dark:bg-white/[0.08] text-[#15803D] dark:text-[#4ADE80] hover:bg-[#15803D] hover:text-white dark:hover:bg-[#15803D] dark:hover:text-white transition-colors cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Bottom Row (To) */}
            <div
              onClick={() => categoryId !== 'numeral' && handleSwitchEditableField('b')}
              role={categoryId !== 'numeral' ? 'button' : undefined}
              tabIndex={categoryId !== 'numeral' ? 0 : undefined}
              onKeyDown={(e) =>
                categoryId !== 'numeral' && e.key === 'Enter' && handleSwitchEditableField('b')
              }
              className={`p-3.5 rounded-2xl border transition-colors ${
                categoryId !== 'numeral' ? 'cursor-pointer' : ''
              } ${
                activeField === 'b' && categoryId !== 'numeral'
                  ? 'bg-[#F0F9F3] dark:bg-[#13251B] border-[#15803D] dark:border-[#22C55E]'
                  : 'bg-[#F6FAF7] dark:bg-[#0F1A14] border-[#15803D]/[0.08] dark:border-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                {categoryId === 'numeral' ? (
                  <select
                    aria-label="Target numeral base"
                    value={toBase}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setToBase(e.target.value as NumeralBaseId)}
                    className="bg-transparent font-display text-sm font-semibold text-[#0D1F14] dark:text-white focus:outline-none cursor-pointer"
                  >
                    {NUMERAL_BASES.map((b) => (
                      <option key={b.id} value={b.id} className="bg-white dark:bg-[#0F1A14]">
                        {b.short} · {b.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    aria-label="Target unit"
                    value={toUnit}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setToUnit(e.target.value)}
                    className="bg-transparent font-display text-sm font-semibold text-[#0D1F14] dark:text-white focus:outline-none max-w-[165px] truncate cursor-pointer"
                  >
                    {unitList.map((u) => (
                      <option key={u.id} value={u.id} className="bg-white dark:bg-[#0F1A14]">
                        {u.label}
                      </option>
                    ))}
                  </select>
                )}

                <span
                  className={`font-display text-2xl sm:text-[1.75rem] font-medium tabular-nums truncate ${
                    activeField === 'b' && categoryId !== 'numeral'
                      ? 'text-[#15803D] dark:text-[#4ADE80]'
                      : 'text-[#0D1F14] dark:text-white'
                  }`}
                >
                  {displayBottomValue}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Converter Numeric Keypad */}
      <div className="pt-2">
        {categoryId === 'numeral' && (
          <div className="grid grid-cols-6 gap-2 mb-2.5">
            {HEX_KEYS.map((hexChar) => {
              const allowed = isValidDigitForBase(hexChar, fromBase);
              return (
                <button
                  key={hexChar}
                  type="button"
                  disabled={!allowed}
                  onClick={() => handleDigitInput(hexChar)}
                  className="h-10 rounded-full font-display text-sm font-semibold bg-[#D7E8DC] dark:bg-[#182920] text-[#0D1F14] dark:text-white hover:bg-[#C6DEC9] dark:hover:bg-[#223A2D] active:scale-[0.94] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
                >
                  {hexChar}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {['7', '8', '9'].map((digit) => {
            const disabled =
              categoryId === 'numeral' && !isValidDigitForBase(digit, fromBase);
            return (
              <button
                key={digit}
                type="button"
                disabled={disabled}
                onClick={() => handleDigitInput(digit)}
                className="h-[54px] sm:h-[60px] rounded-full font-display text-2xl font-medium bg-[#EEF4F0] text-[#0D1F14] hover:bg-[#E2EDE6] dark:bg-[#182920] dark:text-white dark:hover:bg-[#223A2D] active:scale-[0.93] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              >
                {digit}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear value"
            className="h-[54px] sm:h-[60px] rounded-full font-display text-lg font-medium bg-[#D7E8DC] text-[#0D1F14] hover:bg-[#C6DEC9] dark:bg-[#9BB5A4] dark:text-[#060D09] dark:hover:bg-[#AEC5B6] active:scale-[0.93] transition-all cursor-pointer"
          >
            AC
          </button>

          {['4', '5', '6'].map((digit) => {
            const disabled =
              categoryId === 'numeral' && !isValidDigitForBase(digit, fromBase);
            return (
              <button
                key={digit}
                type="button"
                disabled={disabled}
                onClick={() => handleDigitInput(digit)}
                className="h-[54px] sm:h-[60px] rounded-full font-display text-2xl font-medium bg-[#EEF4F0] text-[#0D1F14] hover:bg-[#E2EDE6] dark:bg-[#182920] dark:text-white dark:hover:bg-[#223A2D] active:scale-[0.93] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              >
                {digit}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="h-[54px] sm:h-[60px] rounded-full flex items-center justify-center bg-[#D7E8DC] text-[#0D1F14] hover:bg-[#C6DEC9] dark:bg-[#9BB5A4] dark:text-[#060D09] dark:hover:bg-[#AEC5B6] active:scale-[0.93] transition-all cursor-pointer"
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
          </button>

          {['1', '2', '3'].map((digit) => {
            const disabled =
              categoryId === 'numeral' && !isValidDigitForBase(digit, fromBase);
            return (
              <button
                key={digit}
                type="button"
                disabled={disabled}
                onClick={() => handleDigitInput(digit)}
                className="h-[54px] sm:h-[60px] rounded-full font-display text-2xl font-medium bg-[#EEF4F0] text-[#0D1F14] hover:bg-[#E2EDE6] dark:bg-[#182920] dark:text-white dark:hover:bg-[#223A2D] active:scale-[0.93] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              >
                {digit}
              </button>
            );
          })}
          <button
            type="button"
            disabled={categoryId !== 'temperature'}
            onClick={handleToggleNegative}
            aria-label="Toggle negative sign"
            className="h-[54px] sm:h-[60px] rounded-full font-display text-lg font-medium bg-[#15803D] text-white hover:bg-[#16A34A] active:scale-[0.93] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
          >
            +/−
          </button>

          <button
            type="button"
            onClick={() => handleDigitInput('0')}
            className="col-span-2 h-[54px] sm:h-[60px] rounded-full font-display text-2xl font-medium text-left pl-[22%] bg-[#EEF4F0] text-[#0D1F14] hover:bg-[#E2EDE6] dark:bg-[#182920] dark:text-white dark:hover:bg-[#223A2D] active:scale-[0.93] transition-all cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            disabled={categoryId === 'numeral'}
            onClick={handleDecimalInput}
            aria-label="Decimal point"
            className="h-[54px] sm:h-[60px] rounded-full font-display text-2xl font-medium bg-[#EEF4F0] text-[#0D1F14] hover:bg-[#E2EDE6] dark:bg-[#182920] dark:text-white dark:hover:bg-[#223A2D] active:scale-[0.93] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
          >
            .
          </button>
          <button
            type="button"
            onClick={handleCopyOutput}
            aria-label="Copy converted result"
            className="h-[54px] sm:h-[60px] rounded-full font-display text-sm font-semibold bg-[#15803D] text-white hover:bg-[#16A34A] active:scale-[0.93] transition-all cursor-pointer"
          >
            {copiedResult ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {currentEditableValue === '' && <span className="sr-only">Empty</span>}
    </div>
  );
};
