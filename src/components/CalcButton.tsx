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
    'relative select-none font-display font-medium rounded-full flex items-center transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] dark:focus-visible:ring-offset-[#120B07] min-h-[44px] min-w-[44px] cursor-pointer active:scale-[0.93]';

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
        'bg-[#FFFFFF] text-[#C2410C] shadow-sm ring-2 ring-[#C2410C]/35 dark:ring-0 dark:shadow-none';
    } else {
      colorClasses = isPressed
        ? 'bg-[#F97316] text-white scale-[0.93]'
        : 'bg-[#C2410C] text-white hover:bg-[#EA580C] active:bg-[#F97316] shadow-sm shadow-[#C2410C]/25 dark:shadow-none';
    }
  } else if (variant === 'function') {
    colorClasses = isPressed
      ? 'bg-[#D1AF93] text-[#1C120B] dark:bg-[#E5D6CA] dark:text-[#0A0604] scale-[0.93]'
      : 'bg-[#EBD8C8] text-[#1C120B] hover:bg-[#DFC5AF] active:bg-[#D1AF93] dark:bg-[#C9B2A0] dark:text-[#0A0604] dark:hover:bg-[#D8C5B6] dark:active:bg-[#E5D6CA]';
  } else {
    colorClasses = isPressed
      ? 'bg-[#E5D0BE] text-[#1C120B] dark:bg-[#3F2A1D] dark:text-white scale-[0.93]'
      : 'bg-[#F7EFE8] text-[#1C120B] hover:bg-[#EFE2D6] active:bg-[#E5D0BE] dark:bg-[#241710] dark:text-white dark:hover:bg-[#312016] dark:active:bg-[#3F2A1D]';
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
