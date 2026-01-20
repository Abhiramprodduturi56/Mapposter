import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '../../lib/utils';

interface TactileButtonProps extends HTMLMotionProps<"button"> {
    variant?: 'primary' | 'secondary' | 'ghost' | 'icon';
    size?: 'sm' | 'md' | 'lg' | 'icon';
    active?: boolean;
}

export const TactileButton = React.forwardRef<HTMLButtonElement, TactileButtonProps>(
    ({ className, variant = 'primary', size = 'md', active, children, ...props }, ref) => {

        const variants = {
            primary: "bg-text text-bg hover:bg-text/90 shadow-[0_4px_0_var(--stroke)] active:shadow-none active:translate-y-[4px]",
            secondary: "bg-surface text-text border-2 border-stroke hover:border-text/50 shadow-[0_4px_0_var(--stroke)] active:shadow-none active:translate-y-[4px]",
            ghost: "bg-transparent text-text hover:bg-stroke/10 active:bg-stroke/20",
            icon: "bg-surface text-text border border-stroke p-2 aspect-square flex items-center justify-center hover:bg-panel active:bg-stroke/20",
        };

        const sizes = {
            sm: "px-3 py-1 text-sm",
            md: "px-4 py-2 text-base",
            lg: "px-6 py-3 text-lg font-bold",
            icon: "w-10 h-10",
        };

        // If active (e.g. toggle state), appear pressed
        const activeState = active ? "translate-y-[4px] shadow-none bg-stroke/10" : "";

        return (
            <motion.button
                ref={ref}
                whileTap={{ scale: 0.98 }}
                className={cn(
                    "relative inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 disabled:pointer-events-none",
                    variants[variant],
                    sizes[size],
                    activeState,
                    className
                )}
                {...props}
            >
                {children}
            </motion.button>
        );
    }
);

TactileButton.displayName = "TactileButton";
