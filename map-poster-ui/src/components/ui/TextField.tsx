import React from 'react';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
}

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
    ({ className, label, error, disabled, ...props }, ref) => {
        return (
            <div className="flex flex-col gap-1.5 w-full">
                <label className="text-xs font-semibold text-muted ml-0.5">
                    {label}
                </label>
                <motion.div
                    className={cn(
                        "relative group rounded bg-surface border border-stroke shadow-sm transition-all duration-200",
                        "focus-within:border-accent-color focus-within:ring-1 focus-within:ring-accent-color",
                        error ? "border-destructive" : "",
                        disabled ? "opacity-60 bg-panel cursor-not-allowed" : ""
                    )}
                >
                    <input
                        ref={ref}
                        disabled={disabled}
                        className={cn(
                            "w-full bg-transparent px-4 py-2.5 outline-none text-text placeholder:text-muted/50",
                            "text-sm font-medium",
                            className
                        )}
                        {...props}
                    />
                </motion.div>
                {error && (
                    <motion.span
                        initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                        className="text-[11px] font-medium text-destructive ml-0.5"
                    >
                        {error}
                    </motion.span>
                )}
            </div>
        );
    }
);

TextField.displayName = "TextField";
