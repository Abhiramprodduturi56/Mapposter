import React from 'react';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

export type StepStatus = 'pending' | 'loading' | 'completed' | 'error';

export interface Step {
    id: string;
    label: string;
    status: StepStatus;
    sublabel?: string;
}

interface StepperProps {
    steps: Step[];
}

export const Stepper: React.FC<StepperProps> = ({ steps }) => {
    return (
        <div className="flex flex-col gap-4 w-full">
            {steps.map((step, index) => (
                <div key={step.id} className="relative flex gap-4 group">
                    {/* Vertical Line Connector */}
                    {index !== steps.length - 1 && (
                        <div className="absolute left-[11px] top-7 bottom-[-16px] w-[1px] bg-stroke transition-colors duration-300" />
                    )}

                    <div className="relative shrink-0 pt-0.5">
                        <motion.div
                            initial={false}
                            animate={{
                                scale: step.status === 'loading' ? 1.1 : 1,
                            }}
                            className={cn(
                                "w-6 h-6 rounded-sm flex items-center justify-center border transition-all duration-300",
                                step.status === 'completed' ? "bg-accent-color border-accent-color text-accent-fg shadow-lg shadow-accent-color/20" :
                                    step.status === 'loading' ? "bg-surface border-accent-color" : "bg-panel border-stroke text-muted"
                            )}
                        >
                            <AnimatePresence mode="wait">
                                {step.status === 'completed' && (
                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                                        <Check className="w-3.5 h-3.5" />
                                    </motion.div>
                                )}
                                {step.status === 'loading' && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-color" />
                                    </motion.div>
                                )}
                                {step.status === 'pending' && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <div className="w-1 h-1 rounded-full bg-muted-foreground opacity-30" />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </div>

                    <div className="flex flex-col pt-0.5">
                        <span className={cn(
                            "text-xs font-semibold transition-colors duration-300",
                            step.status === 'completed' ? "text-text" :
                                step.status === 'loading' ? "text-accent-color" : "text-muted"
                        )}>
                            {step.label}
                        </span>
                        {step.sublabel && (
                            <span className="text-[10px] text-muted-foreground font-medium mt-0.5 opacity-70 leading-none">{step.sublabel}</span>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};
