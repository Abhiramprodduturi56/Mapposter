import React from 'react';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

interface SegmentedTabsProps {
    options: { id: string; label: string }[];
    value: string;
    onChange: (val: string) => void;
}

export const SegmentedTabs: React.FC<SegmentedTabsProps> = ({ options, value, onChange }) => {
    return (
        <div className="flex p-1 bg-surface border border-stroke rounded-lg relative isolate">
            {options.map((opt) => {
                const isActive = opt.id === value;
                return (
                    <button
                        key={opt.id}
                        onClick={() => onChange(opt.id)}
                        className={cn(
                            "flex-1 relative py-1.5 text-xs font-medium text-center z-10 transition-colors",
                            isActive ? "text-text" : "text-muted hover:text-text/80"
                        )}
                    >
                        {isActive && (
                            <motion.div
                                layoutId="segmented-bg"
                                className="absolute inset-0 bg-panel border-stroke border rounded shadow-sm -z-10"
                                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                            />
                        )}
                        {opt.label}
                    </button>
                );
            })}
        </div>
    );
};
