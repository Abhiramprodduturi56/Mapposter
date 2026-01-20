import React from 'react';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

export interface ThemeOption {
    id: string;
    name: string;
    description?: string; // Added description
    colors: {
        bg: string;
        road: string;
        water: string;
        park: string;
    };
}

interface ThemeSelectProps {
    options: ThemeOption[];
    value: string;
    onChange: (value: string) => void;
}

export const ThemeSelect: React.FC<ThemeSelectProps> = ({ options, value, onChange }) => {
    return (
        <div className="flex flex-col gap-2.5 w-full">
            {options.map((option) => {
                const isSelected = option.id === value;
                return (
                    <button
                        key={option.id}
                        onClick={() => onChange(option.id)}
                        className={cn(
                            "group relative w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300 outline-none",
                            isSelected
                                ? "border-primary/60 bg-primary/[0.03] shadow-inner"
                                : "border-gray-100 hover:border-gray-200 bg-transparent active:scale-[0.98]"
                        )}
                    >
                        <div className="flex flex-col gap-0.5 z-10">
                            <span className={cn(
                                "text-[13px] font-semibold transition-colors tracking-tight",
                                isSelected ? "text-primary" : "text-gray-700"
                            )}>
                                {option.name}
                            </span>
                            {option.description && (
                                <span className="text-[10px] text-gray-400 font-medium leading-tight">{option.description}</span>
                            )}
                        </div>

                        <div className="flex items-center gap-4 z-10">
                            {/* Color Swatch */}
                            <div className="flex -space-x-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                                <div className="w-3.5 h-3.5 rounded-full border border-white shadow-sm" style={{ background: option.colors.bg }} />
                                <div className="w-3.5 h-3.5 rounded-full border border-white shadow-sm" style={{ background: option.colors.water }} />
                                <div className="w-3.5 h-3.5 rounded-full border border-white shadow-sm" style={{ background: option.colors.road }} />
                            </div>

                            {/* Selection Mark - Small Check Dot */}
                            <div className={cn(
                                "w-4 h-4 rounded-full border flex items-center justify-center transition-all duration-500",
                                isSelected
                                    ? "border-primary bg-primary"
                                    : "border-gray-200 bg-white opacity-0 group-hover:opacity-100"
                            )}>
                                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white shadow-sm" />}
                            </div>
                        </div>

                        {/* Layout animation for selection indicator */}
                        {isSelected && (
                            <motion.div
                                layoutId="theme-active"
                                className="absolute inset-0 rounded-xl bg-primary/[0.02]"
                                initial={false}
                                transition={{ type: "spring", stiffness: 300, damping: 35 }}
                            />
                        )}
                    </button>
                );
            })}
        </div>
    );
};
