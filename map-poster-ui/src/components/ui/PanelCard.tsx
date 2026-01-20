import React from 'react';
import { cn } from '../../lib/utils';
// import { motion } from 'framer-motion'; // Removed to fix build issues

interface PanelCardProps extends React.HTMLAttributes<HTMLDivElement> {
    title?: string;
    headerAction?: React.ReactNode;
    allowOverflow?: boolean;
}

export const PanelCard = React.forwardRef<HTMLDivElement, PanelCardProps>(
    ({ className, title, headerAction, children, allowOverflow = false, ...props }, ref) => {
        return (
            <div
                ref={ref}
                className={cn(
                    "flex flex-col bg-panel/40 backdrop-blur-sm border border-stroke rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)]",
                    !allowOverflow && "overflow-hidden",
                    className
                )}
                {...props}
            >
                {(title || headerAction) && (
                    <div className="flex items-center justify-between px-4 py-3 border-b border-stroke bg-surface/80 backdrop-blur-md">
                        {title && <h3 className="font-bold text-[11px] text-text/80 tracking-widest uppercase">{title}</h3>}
                        {headerAction && <div>{headerAction}</div>}
                    </div>
                )}
                <div className={cn(
                    "flex-1 p-4 scrollbar-hide",
                    allowOverflow ? "overflow-visible" : "overflow-y-auto"
                )}>
                    {children}
                </div>
            </div>
        );
    }
);

PanelCard.displayName = "PanelCard";
