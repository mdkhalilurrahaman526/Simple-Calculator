import React from 'react';
import {
  Binary,
  Box,
  Clock,
  Coins,
  Gauge,
  HardDrive,
  Ruler,
  Scale,
  Square,
  Tag,
  Thermometer,
  Weight,
} from 'lucide-react';
import type { ConverterCategoryId } from '../utils/converters';

interface ConverterTile {
  id: ConverterCategoryId;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const CONVERTER_TILES: ConverterTile[] = [
  { id: 'currency', label: 'Currency', icon: Coins },
  { id: 'length', label: 'Length', icon: Ruler },
  { id: 'mass', label: 'Mass', icon: Weight },
  { id: 'area', label: 'Area', icon: Square },
  { id: 'time', label: 'Time', icon: Clock },
  { id: 'data', label: 'Data', icon: HardDrive },
  { id: 'discount', label: 'Discount', icon: Tag },
  { id: 'volume', label: 'Volume', icon: Box },
  { id: 'numeral', label: 'Numeral system', icon: Binary },
  { id: 'speed', label: 'Speed', icon: Gauge },
  { id: 'temperature', label: 'Temperature', icon: Thermometer },
  { id: 'bmi', label: 'BMI', icon: Scale },
];

interface ConverterGridProps {
  onSelectCategory: (id: ConverterCategoryId) => void;
}

export const ConverterGrid: React.FC<ConverterGridProps> = ({
  onSelectCategory,
}) => {
  return (
    <div className="flex-1 flex flex-col justify-center py-4">
      <div
        role="grid"
        aria-label="Converter tools"
        className="grid grid-cols-3 gap-3 sm:gap-4"
      >
        {CONVERTER_TILES.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectCategory(tile.id)}
              className="group flex flex-col items-center justify-center gap-2.5 py-5 px-2 rounded-2xl bg-[#FBF6F2] dark:bg-[#1B110B] hover:bg-[#F6E8DC] dark:hover:bg-[#271810] active:scale-[0.96] border border-[#C2410C]/[0.1] dark:border-white/[0.06] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] min-h-[96px] cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-white dark:bg-[#2B1B11] group-hover:bg-[#C2410C] dark:group-hover:bg-[#C2410C] text-[#C2410C] dark:text-[#FB923C] group-hover:text-white flex items-center justify-center shadow-xs transition-colors duration-150">
                <Icon className="w-5 h-5" aria-hidden={true} />
              </div>
              <span className="font-display text-xs sm:text-[13px] font-medium text-[#1C120B] dark:text-white text-center leading-tight">
                {tile.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
