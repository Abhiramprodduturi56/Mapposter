import React from 'react';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

interface ChipGroupProps {
    options: { label: string; value: string | number }[];
    value: string | number;
    onChange: (val: string | number) => void;
    label?: string;
}

export const ChipGroup: React.FC<ChipGroupProps> = ({ options, value, onChange, label }) => {
    return (
        <div className="flex flex-col gap-2 w-full">
            {label && (
                <label className="text-xs font-semibold text-muted ml-0.5">
                    {label}
                </label>
            )}
            <div className="flex flex-wrap gap-2">
                {options.map((opt) => {
                    const isActive = opt.value === value;
                    return (
                        <motion.button
                            key={opt.value}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onChange(opt.value)}
                            className={cn(
                                "px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-full border transition-colors",
                                isActive
                                    ? "bg-text text-surface border-text shadow-[0_2px_0_rgba(0,0,0,0.1)]"
                                    : "bg-surface text-text border-stroke hover:border-text/30 shadow-sm"
                            )}
                        >
                            {opt.label}
                        </motion.button>
                    );
                })}
            </div>
        </div>
    );
};
