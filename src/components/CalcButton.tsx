import React from 'react';

export type CalcButtonVariant = 'number' | 'function' | 'operator';

interface CalcButtonProps {
  label: string;
  ariaLabel: string;
  variant: CalcButtonVariant;
  onClick: () => void;
  isWide?: boolean;
  isActive?: boolean;
  isPressed?: boolean;
  className?: string;
}

export const CalcButton: React.FC<CalcButtonProps> = ({
  label,
  ariaLabel,
  variant,
  onClick,
  isWide = false,
  isActive = false,
  isPressed = false,
  className = '',
}) => {
  const baseClasses =
    'relative select-none font-display font-medium rounded-full flex items-center transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] dark:focus-visible:ring-offset-[#0A111D] min-h-[44px] min-w-[44px] cursor-pointer active:scale-[0.93]';

  const shapeClasses = isWide
    ? 'col-span-2 justify-start pl-[22%] sm:pl-[21%] aspect-[2.15/1]'
    : 'justify-center aspect-square';

  const textSizeClasses =
    variant === 'operator'
      ? 'text-[1.75rem] sm:text-[2rem] leading-none pb-[2px]'
      : variant === 'function'
      ? 'text-[1.25rem] sm:text-[1.4rem] leading-none tracking-tight'
      : 'text-[1.65rem] sm:text-[1.85rem] leading-none';

  let colorClasses = '';
  if (variant === 'operator') {
    if (isActive) {
      colorClasses =
        'bg-[#FFFFFF] text-[#1D4ED8] shadow-sm ring-2 ring-[#1D4ED8]/35 dark:ring-0 dark:shadow-none';
    } else {
      colorClasses = isPressed
        ? 'bg-[#3B82F6] text-white scale-[0.93]'
        : 'bg-[#1D4ED8] text-white hover:bg-[#2563EB] active:bg-[#3B82F6] shadow-sm shadow-[#1D4ED8]/25 dark:shadow-none';
    }
  } else if (variant === 'function') {
    colorClasses = isPressed
      ? 'bg-[#B0C8EB] text-[#0F172A] dark:bg-[#BCCCE0] dark:text-[#060B14] scale-[0.93]'
      : 'bg-[#D7E3F4] text-[#0F172A] hover:bg-[#C5D7F0] active:bg-[#B0C8EB] dark:bg-[#94A8C4] dark:text-[#060B14] dark:hover:bg-[#A8BAD2] dark:active:bg-[#BCCCE0]';
  } else {
    colorClasses = isPressed
      ? 'bg-[#CEDCED] text-[#0F172A] dark:bg-[#283D5E] dark:text-white scale-[0.93]'
      : 'bg-[#EDF2F9] text-[#0F172A] hover:bg-[#E0E9F5] active:bg-[#CEDCED] dark:bg-[#162235] dark:text-white dark:hover:bg-[#1E2E47] dark:active:bg-[#283D5E]';
  }

  const handleClick = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
    onClick();
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={variant === 'operator' && isActive ? true : undefined}
      onClick={handleClick}
      className={`${baseClasses} ${shapeClasses} ${textSizeClasses} ${colorClasses} ${className}`}
    >
      <span className="tabular-nums">{label}</span>
    </button>
  );
};
