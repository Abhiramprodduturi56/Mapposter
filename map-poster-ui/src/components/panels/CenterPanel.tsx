import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Folder, Copy, ChevronDown, ChevronUp, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { type GenerationStatus, GenerationStage } from '../../App';

interface CenterPanelProps {
    status: GenerationStatus;
    stage: GenerationStage;
    progress: number;
    logs: string[];
    outputPath?: string;
    previewUrl?: string;
    metadata?: {
        city: string;
        country: string;
        theme: string;
    };
    isTyping?: boolean;
}

const STAGE_TEXT: Record<string, string> = {
    RESOLVING_COORDS: "Downloading location data...",
    DOWNLOADING_STREETS: "Downloading street networks...",
    DOWNLOADING_WATER: "Downloading water systems...",
    DOWNLOADING_PARKS: "Mapping green spaces...",
    RENDERING: "Rendering vector image...",
    SAVING: "Saving high-res print...",
};

const ENCOURAGEMENTS = [
    "Choose a place, then make it yours.",
    "Pick a city. We’ll turn it into a print.",
    "Select a style — create a poster in one click.",
    "Find a place you love. Frame it.",
    "Start with a city. End with a wall piece.",
    "Try ‘City Center’ for the best detail.",
    "Choose a palette — then press Create."
];

const POETIC_PHRASES = [
    "Tracing streets and intersections...",
    "Mapping water and coastlines...",
    "Layering parks and green spaces...",
    "Balancing density and openness...",
    "Composing the city’s structure...",
    "Refining geographic detail..."
];

export const CenterPanel: React.FC<CenterPanelProps> = ({
    status, stage, progress, logs, outputPath, previewUrl, metadata, isTyping
}) => {
    const [showDetails, setShowDetails] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const [encouragementIndex, setEncouragementIndex] = useState(0);
    const [poeticIndex, setPoeticIndex] = useState(0);
    const [zoom, setZoom] = useState(100);
    const [showFinalPoster, setShowFinalPoster] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);

    const viewportRef = React.useRef<HTMLDivElement>(null);
    const paperRef = React.useRef<HTMLDivElement>(null);
    const [paperSize, setPaperSize] = useState({ width: 0, height: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const panStartRef = React.useRef({ x: 0, y: 0 });
    const panOriginRef = React.useRef({ x: 0, y: 0 });

    // Sequence for completion
    useEffect(() => {
        let resetRaf: number | undefined;
        let timer: ReturnType<typeof setTimeout> | undefined;

        if (status === 'success') {
            timer = setTimeout(() => {
                setShowFinalPoster(true);
            }, 600); // 400ms pause + buffer
        } else {
            resetRaf = requestAnimationFrame(() => setShowFinalPoster(false));
        }

        return () => {
            if (timer) clearTimeout(timer);
            if (resetRaf) cancelAnimationFrame(resetRaf);
        };
    }, [status]);

    useEffect(() => {
        const raf = requestAnimationFrame(() => {
            if (status === 'idle') {
                setDrawerOpen(false);
                setShowDetails(false);
                return;
            }

            if (status === 'success' || status === 'error') {
                setDrawerOpen(true);
            }
        });
        return () => cancelAnimationFrame(raf);
    }, [status]);

    useEffect(() => {
        let intervalId: ReturnType<typeof setInterval> | undefined;
        let resetRaf: number | undefined;

        if (status === 'running') {
            resetRaf = requestAnimationFrame(() => setElapsed(0));
            const start = Date.now();
            intervalId = setInterval(() => {
                setElapsed(Math.floor((Date.now() - start) / 1000));
            }, 1000);
        }

        return () => {
            if (resetRaf) cancelAnimationFrame(resetRaf);
            if (intervalId) clearInterval(intervalId);
        };
    }, [status]);

    // Rotating encouragement text (Idle)
    useEffect(() => {
        if (status !== 'idle' || isTyping) return;

        const interval = setInterval(() => {
            setEncouragementIndex(prev => (prev + 1) % ENCOURAGEMENTS.length);
        }, 6000);

        return () => clearInterval(interval);
    }, [status, isTyping]);

    // Rotating poetic phrases (Generating) - 10s interval
    useEffect(() => {
        let intervalId: ReturnType<typeof setInterval> | undefined;
        let resetRaf: number | undefined;

        if (status !== 'running') {
            resetRaf = requestAnimationFrame(() => setPoeticIndex(0));
        } else {
            intervalId = setInterval(() => {
                setPoeticIndex(prev => (prev + 1) % POETIC_PHRASES.length);
            }, 10000);
        }

        return () => {
            if (resetRaf) cancelAnimationFrame(resetRaf);
            if (intervalId) clearInterval(intervalId);
        };
    }, [status]);

    useEffect(() => {
        if (!paperRef.current) return;

        const el = paperRef.current;
        const update = () => {
            const rect = el.getBoundingClientRect();
            setPaperSize({ width: rect.width, height: rect.height });
        };

        const initialRaf = requestAnimationFrame(update);
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => {
            cancelAnimationFrame(initialRaf);
            ro.disconnect();
        };
    }, []);

    const zoomScale = zoom / 100;
    const maxPanX = Math.max(0, (paperSize.width * (zoomScale - 1)) / 2);
    const maxPanY = Math.max(0, (paperSize.height * (zoomScale - 1)) / 2);
    const clampedPan =
        zoomScale <= 1
            ? { x: 0, y: 0 }
            : {
                x: Math.min(maxPanX, Math.max(-maxPanX, pan.x)),
                y: Math.min(maxPanY, Math.max(-maxPanY, pan.y))
            };

    // Auto-open details on error
    useEffect(() => {
        if (status !== 'error') return;
        const raf = requestAnimationFrame(() => setShowDetails(true));
        return () => cancelAnimationFrame(raf);
    }, [status]);

    const formatTime = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;

    const copyToClipboard = () => {
        if (outputPath) {
            navigator.clipboard.writeText(outputPath);
        }
    };

    const handleDownload = async () => {
        if (!previewUrl) return;
        try {
            const response = await fetch(previewUrl);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = outputPath?.split('\\').pop()?.split('/').pop() || 'map-poster.png';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            console.error("Download failed", err);
        }
    };

    // Drag to Pan Logic (only when zoomed in)
    const handlePointerDown = (e: React.PointerEvent) => {
        if (zoom <= 100 || !viewportRef.current) return;

        setIsPanning(true);
        panStartRef.current = { x: e.clientX, y: e.clientY };
        panOriginRef.current = clampedPan;

        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isPanning) return;

        const dx = e.clientX - panStartRef.current.x;
        const dy = e.clientY - panStartRef.current.y;

        setPan({
            x: Math.min(maxPanX, Math.max(-maxPanX, panOriginRef.current.x + dx)),
            y: Math.min(maxPanY, Math.max(-maxPanY, panOriginRef.current.y + dy))
        });
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        setIsPanning(false);
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    };

    return (
        <div className="w-full h-full flex flex-col items-center p-8 relative overflow-hidden bg-muted/5">

            {/* ZOOM CONTROLS */}
            <div className="absolute top-8 right-12 z-40 flex items-center gap-1.5 p-1 bg-[#fdfbf7]/80 backdrop-blur-md rounded-lg border border-stroke/20 shadow-sm opacity-60 hover:opacity-100 transition-opacity">
                <button
                    onClick={() => {
                        const nextZoom = Math.max(70, zoom - 10);
                        setZoom(nextZoom);
                        if (nextZoom <= 100) setPan({ x: 0, y: 0 });
                    }}
                    className="w-7 h-7 flex items-center justify-center hover:bg-black/5 rounded-md transition-colors text-gray-500"
                    title="Zoom Out"
                >
                    <span className="text-lg leading-none">−</span>
                </button>
                <span className="text-[10px] font-mono font-semibold text-gray-400 w-10 text-center tracking-tighter">
                    {zoom}%
                </span>
                <button
                    onClick={() => setZoom(Math.min(160, zoom + 10))}
                    className="w-7 h-7 flex items-center justify-center hover:bg-black/5 rounded-md transition-colors text-gray-500"
                    title="Zoom In"
                >
                    <span className="text-lg leading-none">+</span>
                </button>
            </div>


            {/* POSTER STAGE (Fixed Viewport; zoom happens inside) */}
            <div className="w-full flex items-center justify-center" style={{ height: "min(82vh, 900px)" }}>
                <div
                    ref={viewportRef}
                    className={cn(
                        "relative overflow-hidden flex items-center justify-center w-full h-full max-w-[980px] touch-none",
                        isPanning ? "cursor-grabbing" : (zoom > 100 ? "cursor-grab" : "cursor-default")
                    )}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                >
                    {/* PAPER (layout box stays fixed; no scrollbars) */}
                    <div ref={paperRef} className="relative bg-[#fdfbf7] shadow-xl rounded-[2px] aspect-[1/1.414] h-full">
                        {/* pan wrapper (subtle, only active when zoom > 100) */}
                        <div
                            className="absolute inset-0 will-change-transform"
                            style={{
                                transform: `translate(${clampedPan.x}px, ${clampedPan.y}px)`,
                                transition: isPanning ? 'none' : 'transform 0.15s ease'
                            }}
                        >
                            {/* zoom wrapper (scale only; never affects layout) */}
                            <div
                                className="absolute inset-0 will-change-transform"
                                style={{
                                    transform: `scale(${zoomScale})`,
                                    transformOrigin: "center",
                                    transition: isPanning ? 'none' : 'transform 0.2s ease'
                                }}
                            >
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={status === 'idle' ? 'idle' : 'active'}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.8 }}
                                className={cn(
                                    "w-full h-full relative overflow-hidden text-center",
                                    status === 'running' ? "cursor-wait" : ""
                                )}
                            >
                                {/* 1. GRAPHICS LAYER (Image + Soft Focus Dim) */}
                                <div className="absolute inset-0 z-0 overflow-hidden">
                                    {(status === 'running' || status === 'success') && previewUrl && (
                                        <motion.img
                                            src={previewUrl}
                                            alt="Map Preview"
                                            className={cn(
                                                "w-full h-full object-cover transition-all duration-[1200ms]",
                                                (status === 'running' || !showFinalPoster) ? "opacity-0 scale-105" : "opacity-100 scale-100"
                                            )}
                                            initial={false}
                                            animate={{
                                                opacity: status === 'success' && showFinalPoster ? 1 : 0,
                                                scale: status === 'success' && showFinalPoster ? 1 : 1.05
                                            }}
                                        />
                                    )}
                                    {status === 'running' && (
                                        <div className="absolute inset-0 bg-[#fdfbf7]/40" />
                                    )}
                                </div>

                                {/* 2. POETIC TEXT LAYER (Nested inside poster, faint and poetic) */}
                                {status === 'running' && (
                                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-12 text-center pointer-events-none">
                                        <AnimatePresence mode="wait">
                                            <motion.span
                                                key={poeticIndex}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 0.3 }}
                                                exit={{ opacity: 0 }}
                                                transition={{ duration: 1.5, ease: "easeInOut" }}
                                                className="text-[14px] font-serif italic text-primary tracking-[0.2em] leading-relaxed"
                                            >
                                                {POETIC_PHRASES[poeticIndex]}
                                            </motion.span>
                                        </AnimatePresence>
                                    </div>
                                )}

                                {/* 3. IDLE STATE UI */}
                                {status === 'idle' && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-12 px-12 text-center text-balance z-20">
                                        {/* CALM GEO-FIGURE CYCLING SYSTEM (5-FIGURES) */}
                                        <div className="relative w-24 h-24 flex items-center justify-center">
                                            <AnimatePresence mode="wait">
                                                {encouragementIndex % 5 === 0 && (
                                                    <motion.div
                                                        key="dot"
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1.05 }}
                                                        transition={{ duration: 0.8 }}
                                                        className="w-1.5 h-1.5 bg-gray-400 rounded-full opacity-40"
                                                    />
                                                )}
                                                {encouragementIndex % 5 === 1 && (
                                                    <motion.div
                                                        key="circle"
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1.05 }}
                                                        transition={{ duration: 0.8 }}
                                                        className="w-8 h-8 border border-gray-400 rounded-full opacity-30"
                                                    />
                                                )}
                                                {encouragementIndex % 5 === 2 && (
                                                    <motion.div
                                                        key="rings"
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1.05 }}
                                                        transition={{ duration: 0.8 }}
                                                        className="relative w-12 h-12 flex items-center justify-center"
                                                    >
                                                        <div className="absolute inset-0 border border-gray-400 rounded-full opacity-10" />
                                                        <div className="w-6 h-6 border border-gray-400 rounded-full opacity-20" />
                                                    </motion.div>
                                                )}
                                                {encouragementIndex % 5 === 3 && (
                                                    <motion.div
                                                        key="grid"
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1.05 }}
                                                        transition={{ duration: 0.8 }}
                                                        className="w-10 h-10 border border-t-gray-400 border-l-gray-400 border-r-transparent border-b-transparent opacity-20 relative"
                                                    >
                                                        <div className="absolute top-1/2 left-0 w-full h-[0.5px] bg-gray-400/20" />
                                                        <div className="absolute top-0 left-1/2 h-full w-[0.5px] bg-gray-400/20" />
                                                    </motion.div>
                                                )}
                                                {encouragementIndex % 5 === 4 && (
                                                    <motion.div
                                                        key="arc"
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1.05 }}
                                                        transition={{ duration: 0.8 }}
                                                        className="w-10 h-10 border-t border-r border-gray-400 rounded-tr-full opacity-30"
                                                    />
                                                )}
                                            </AnimatePresence>
                                        </div>
                                        <div className="h-12 flex items-center justify-center px-4">
                                            <AnimatePresence mode="wait">
                                                <motion.p
                                                    key={encouragementIndex}
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: 1.2, ease: "easeOut" }}
                                                    className="text-[13px] font-serif italic text-gray-400 tracking-wide max-w-[280px] whitespace-normal"
                                                >
                                                    {ENCOURAGEMENTS[encouragementIndex % ENCOURAGEMENTS.length]}
                                                </motion.p>
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* OUTPUT DRAWER (floats; does not steal poster height) */}
            {status !== 'idle' && (
                <div className="absolute bottom-7 right-7 z-40 flex flex-col items-end gap-3">
                    <button
                        onClick={() => setDrawerOpen(o => !o)}
                        className="flex items-center gap-2 px-3 py-2 rounded-full border border-stroke/30 shadow-sm backdrop-blur-sm transition-all bg-[#fdfbf7]/90 hover:bg-[#fdfbf7] text-gray-600"
                        title={drawerOpen ? "Collapse" : "Expand"}
                    >
                        {status === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 text-green-600/70" />
                        ) : status === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-destructive/60" />
                        ) : status === 'running' ? (
                            <Clock className="w-4 h-4 text-gray-500/70" />
                        ) : (
                            <Folder className="w-4 h-4 text-gray-500/70" />
                        )}
                        <span className="text-[11px] font-semibold uppercase tracking-widest">
                            {status === 'success' ? "Saved" : "Output"}
                        </span>
                        {drawerOpen ? <ChevronDown className="w-4 h-4 opacity-60" /> : <ChevronUp className="w-4 h-4 opacity-60" />}
                    </button>

                    <AnimatePresence>
                        {drawerOpen && (
                            <motion.div
                                key="drawer"
                                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                                transition={{ duration: 0.2, ease: "easeOut" }}
                                className="w-[380px] max-w-[calc(100vw-56px)] bg-[#fdfbf7] rounded-2xl border border-stroke/30 shadow-lg overflow-hidden"
                            >
                                <div className="p-4 flex flex-col gap-4">
                                    <AnimatePresence mode="wait">

                    {/* PROGRESS UI */}
                    {status === 'running' && (
                        <motion.div
                            key="progress"
                            initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="w-full flex flex-col items-center gap-3"
                        >
                            <div className="w-full h-[2.5px] bg-black/5 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full bg-primary rounded-r-full"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progress}%` }}
                                    transition={{ duration: 0.8, ease: "easeOut" }}
                                />
                            </div>
                            <div className="w-full flex justify-between items-center px-1">
                                <span className="text-[13px] font-serif italic text-gray-600/90">
                                    {STAGE_TEXT[stage] || "Curating details..."}
                                </span>
                                <div className="flex items-center gap-4 opacity-40">
                                    <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">
                                        {Math.round(progress)}%
                                    </span>
                                    <div className="flex items-center gap-1.5 text-gray-500">
                                        <Clock className="w-3 h-3" />
                                        <span className="text-[10px] font-mono">{formatTime(elapsed)}</span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* RESULT BAR */}
                    {status === 'success' && showFinalPoster && (
                        <motion.div
                            key="result"
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                            className="w-full flex flex-col items-center gap-3"
                        >
                            {metadata && (
                                <p className="text-[11px] font-serif italic text-gray-400 mb-1">
                                    {metadata.city}, {metadata.country} — {metadata.theme}
                                </p>
                            )}
                            <div className="w-full p-4 bg-[#fdfbf7] rounded-xl border border-stroke shadow-sm flex items-center justify-between gap-6">
                                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-green-600/60" />
                                        <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">Saved as</span>
                                    </div>
                                    <div className="flex items-center gap-2 group cursor-pointer" onClick={copyToClipboard}>
                                        <code className="text-xs font-mono text-gray-600 truncate flex-1 leading-none">
                                            {outputPath}
                                        </code>
                                        <Copy className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                    <button
                                        onClick={handleDownload}
                                        className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-gray-500 hover:text-black hover:bg-black/[0.03] rounded-lg transition-all"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Download</span>
                                    </button>
                                    <button className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-gray-500 hover:text-black hover:bg-black/[0.03] rounded-lg transition-all">
                                        <Folder className="w-3.5 h-3.5" />
                                        <span>Show Folder</span>
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* ERROR STATE */}
                    {status === 'error' && (
                        <motion.div
                            key="error"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                            className="flex flex-col items-center gap-2"
                        >
                            <div className="flex items-center gap-2 text-gray-400">
                                <AlertCircle className="w-4 h-4 opacity-50" />
                                <span className="text-sm font-serif italic">We couldn’t generate this poster. Try adjusting the scale.</span>
                            </div>
                        </motion.div>
                    )}

                    {/* CANCELLED STATE */}
                    {status === 'cancelled' && (
                        <motion.div
                            key="cancelled"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="text-sm font-medium text-gray-400 font-serif italic"
                        >
                            Generation was cancelled.
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* DETAILS */}
                <div className="pt-2 border-t border-stroke/20">
                    <button
                        onClick={() => setShowDetails(!showDetails)}
                        className="w-full flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors py-2"
                    >
                        <span>Details</span>
                        {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>

                    <AnimatePresence>
                        {showDetails && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                            >
                                <div className="mt-1 w-full p-3 bg-black/[0.01] border border-stroke/30 rounded-xl max-h-[280px] overflow-auto no-scrollbar">
                                    <div className="flex flex-col gap-1.5">
                                        {logs.map((log, i) => (
                                            <div key={i} className="flex gap-3 text-[10px] font-mono leading-relaxed">
                                                <span className="text-gray-300 shrink-0">[{i + 1}]</span>
                                                <span className={cn(
                                                    log.startsWith('ERROR') ? "text-destructive/60" : "text-gray-400"
                                                )}>
                                                    {log}
                                                </span>
                                            </div>
                                        ))}
                                        {logs.length === 0 && <span className="text-[10px] font-mono text-gray-300 italic">No logs available.</span>}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </div>
    );
};
