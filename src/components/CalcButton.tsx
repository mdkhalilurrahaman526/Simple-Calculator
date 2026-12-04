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
    'relative select-none font-display font-medium rounded-full flex items-center transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] dark:focus-visible:ring-offset-[#0B140F] min-h-[44px] min-w-[44px] cursor-pointer active:scale-[0.93]';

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
        'bg-[#FFFFFF] text-[#15803D] shadow-sm ring-2 ring-[#15803D]/35 dark:ring-0 dark:shadow-none';
    } else {
      colorClasses = isPressed
        ? 'bg-[#22C55E] text-white scale-[0.93]'
        : 'bg-[#15803D] text-white hover:bg-[#16A34A] active:bg-[#22C55E] shadow-sm shadow-[#15803D]/25 dark:shadow-none';
    }
  } else if (variant === 'function') {
    colorClasses = isPressed
      ? 'bg-[#B2D0B9] text-[#0D1F14] dark:bg-[#C2D5C9] dark:text-[#060D09] scale-[0.93]'
      : 'bg-[#D7E8DC] text-[#0D1F14] hover:bg-[#C6DEC9] active:bg-[#B2D0B9] dark:bg-[#9BB5A4] dark:text-[#060D09] dark:hover:bg-[#AEC5B6] dark:active:bg-[#C2D5C9]';
  } else {
    colorClasses = isPressed
      ? 'bg-[#D0E2D6] text-[#0D1F14] dark:bg-[#2E4E3D] dark:text-white scale-[0.93]'
      : 'bg-[#EEF4F0] text-[#0D1F14] hover:bg-[#E2EDE6] active:bg-[#D0E2D6] dark:bg-[#182920] dark:text-white dark:hover:bg-[#223A2D] dark:active:bg-[#2E4E3D]';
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
