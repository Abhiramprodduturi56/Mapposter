import React from 'react';

interface AppShellProps {
    children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
    return (
        <div className="w-screen h-screen flex flex-col overflow-hidden bg-bg text-text transition-colors duration-700">
            {/* Minimal Studio Header */}
            <header className="h-10 flex items-center px-6 bg-bg border-b border-stroke/10 shrink-0 z-50">
                <div className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-[4px] bg-primary border border-primary flex items-center justify-center font-bold text-[12px] text-primary-foreground">
                        M
                    </div>
                    <h1 className="text-[17px] font-semibold tracking-tight text-text">Map Poster</h1>
                </div>
            </header>

            {/* Main Studio Workspace (2-Zone) */}
            <main className="flex-1 flex overflow-hidden w-full relative">
                {children}
            </main>
        </div>
    );
};
