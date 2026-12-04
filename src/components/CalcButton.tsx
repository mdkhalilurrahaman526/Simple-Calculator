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
    'relative select-none font-display font-medium rounded-full flex items-center transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] dark:focus-visible:ring-offset-[#11141C] min-h-[44px] min-w-[44px] cursor-pointer active:scale-[0.93]';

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
        'bg-[#F8FAFC] text-[#1D4ED8] shadow-sm ring-2 ring-[#2563EB]/30 dark:ring-0 dark:shadow-none';
    } else {
      colorClasses = isPressed
        ? 'bg-[#60A5FA] text-white scale-[0.93]'
        : 'bg-[#2563EB] text-white hover:bg-[#3B82F6] active:bg-[#60A5FA] shadow-sm shadow-[#2563EB]/25 dark:shadow-none';
    }
  } else if (variant === 'function') {
    colorClasses = isPressed
      ? 'bg-[#94A3B8] text-[#0F172A] dark:bg-[#B6C2D6] dark:text-[#0B0E14] scale-[0.93]'
      : 'bg-[#CBD5E1] text-[#0F172A] hover:bg-[#BDC9D8] active:bg-[#94A3B8] dark:bg-[#8E9AB0] dark:text-[#0B0E14] dark:hover:bg-[#A2AEC2] dark:active:bg-[#B6C2D6]';
  } else {
    colorClasses = isPressed
      ? 'bg-[#CBD5E1] text-[#0F172A] dark:bg-[#3A435B] dark:text-[#F8FAFC] scale-[0.93]'
      : 'bg-[#E8EDF5] text-[#0F172A] hover:bg-[#DCE3EE] active:bg-[#CBD5E1] dark:bg-[#232938] dark:text-[#F8FAFC] dark:hover:bg-[#2E364A] dark:active:bg-[#3A435B]';
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={variant === 'operator' && isActive ? true : undefined}
      onClick={onClick}
      className={`${baseClasses} ${shapeClasses} ${textSizeClasses} ${colorClasses} ${className}`}
    >
      <span className="tabular-nums">{label}</span>
    </button>
  );
};
