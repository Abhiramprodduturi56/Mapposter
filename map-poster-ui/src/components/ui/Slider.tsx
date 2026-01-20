import React from 'react';
import { cn } from '../../lib/utils';

interface SliderProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    formatValue?: (val: number) => React.ReactNode;
}

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
    ({ className, label, formatValue, value, ...props }, ref) => {
        // If value is undefined, default to middle or min? Let's assume controlled for now or use internal state if needed.
        // For this UI, we treat it as controlled mostly.
        const displayValue = formatValue && (value !== undefined) ? formatValue(Number(value)) : value;

        return (
            <div className="flex flex-col gap-3 w-full">
                <div className="flex justify-between items-center">
                    {label && (
                        <label className="text-xs font-semibold text-muted ml-0.5">
                            {label}
                        </label>
                    )}
                    {displayValue !== undefined && (
                        <span className="text-[11px] font-medium bg-panel px-2 py-0.5 rounded text-text border border-stroke shadow-sm font-bold">
                            {displayValue}
                        </span>
                    )}
                </div>
                <div className="relative h-6 flex items-center group">
                    {/* Track background */}
                    <div className="absolute w-full h-1 bg-stroke rounded-full overflow-hidden">
                        <div
                            className="h-full bg-accent-color transition-all duration-100"
                            style={{ width: `${((Number(value) - Number(props.min || 0)) * 100) / (Number(props.max || 100) - Number(props.min || 0))}%` }}
                        />
                    </div>

                    <input
                        type="range"
                        ref={ref}
                        value={value}
                        className={cn(
                            "absolute w-full h-full opacity-0 cursor-pointer z-10",
                            className
                        )}
                        {...props}
                    />

                    {/* Custom Thumb (Pseudo-element visualization via div) */}
                    <div
                        className="absolute h-4 w-4 bg-accent-color border-[2px] border-surface rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.2)] pointer-events-none transition-all duration-75 group-active:scale-110"
                        style={{
                            left: `${((Number(value) - Number(props.min || 0)) * 100) / (Number(props.max || 100) - Number(props.min || 0))}%`,
                            transform: 'translateX(-50%)'
                        }}
                    />
                </div>
            </div>
        );
    }
);

Slider.displayName = "Slider";
