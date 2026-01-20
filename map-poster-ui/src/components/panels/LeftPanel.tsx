import React, { useState, useEffect } from 'react';
import { ThemeSelect, type ThemeOption } from '../ui/ThemeSelect';
import { MapPin, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';

interface GenerateParams {
    city: string;
    country: string;
    theme: string;
    distance: number;
    lat?: string;
    lon?: string;
}

interface LeftPanelProps {
    isGenerating: boolean;
    onGenerate: (params: GenerateParams) => void;
    onCancel: () => void;
    onTypingChange?: (isTyping: boolean) => void;
}

export const LeftPanel: React.FC<LeftPanelProps> = ({ isGenerating, onGenerate, onCancel, onTypingChange }) => {
    // State
    const [place, setPlace] = useState('');
    const [useCoords, setUseCoords] = useState(false);
    const [lat, setLat] = useState('');
    const [lon, setLon] = useState('');

    // Scale: 0 = Neighborhood, 1 = City, 2 = Metro
    const [scaleIndex, setScaleIndex] = useState(1);
    const SCALE_OPTIONS = [
        { label: "Neighborhood", dist: 6000 },
        { label: "City Center", dist: 12000 },
        { label: "Metropolitan", dist: 25000 }
    ];

    const [themeId, setThemeId] = useState('terracotta');
    const [themes, setThemes] = useState<ThemeOption[]>([]);
    const [isLoadingThemes, setIsLoadingThemes] = useState(true);

    useEffect(() => {
        fetch('http://localhost:3001/api/themes')
            .then(res => res.json())
            .then((data: ThemeOption[]) => {
                setThemes(data);
                setIsLoadingThemes(false);
                setThemeId(prev => (data.length > 0 && !data.find(t => t.id === prev) ? data[0].id : prev));
            })
            .catch(err => {
                console.error("Failed to fetch themes", err);
                setIsLoadingThemes(false);
            });
    }, []);

    // Validation
    const canGenerate = (useCoords ? (lat && lon) : place.length > 2) && themeId && !isGenerating;

    const handleGenerate = () => {
        // Parse "City, Country" safely (split on first comma ONLY)
        const commaIndex = place.indexOf(',');
        let city = place.trim();
        let country = 'Place';

        if (commaIndex !== -1) {
            city = place.substring(0, commaIndex).trim();
            country = place.substring(commaIndex + 1).trim() || 'Place';
        }

        onGenerate({
            city: city || 'Unknown',
            country: country,
            theme: themeId,
            distance: SCALE_OPTIONS[scaleIndex].dist,
            lat: useCoords ? lat : undefined,
            lon: useCoords ? lon : undefined
        });
    };

    return (
        <div className="flex flex-col h-full bg-bg">
            <div className="flex-1 overflow-y-auto pb-28 scrollbar-hide">
                {/* 1. PLACE */}
                <section className="px-8 pt-12 pb-8">
                    <span className="studio-label">Place</span>

                    {!useCoords ? (
                        <div className="relative group">
                            <MapPin className="absolute left-0 top-3 w-5 h-5 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                            <input
                                className="studio-input pl-8"
                                placeholder="City, Country"
                                value={place}
                                onChange={(e) => setPlace(e.target.value)}
                                onFocus={() => onTypingChange?.(true)}
                                onBlur={() => onTypingChange?.(false)}
                                disabled={isGenerating}
                                autoFocus
                            />
                            <div className="mt-2 text-xs text-muted-foreground flex justify-between">
                                <span>e.g. Kyoto, Japan</span>
                                <button onClick={() => setUseCoords(true)} className="hover:text-primary transition-colors">
                                    Use coordinates
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            <div className="flex gap-4">
                                <input
                                    className="studio-input"
                                    placeholder="Latitude"
                                    value={lat} onChange={e => setLat(e.target.value)}
                                    onFocus={() => onTypingChange?.(true)}
                                    onBlur={() => onTypingChange?.(false)}
                                />
                                <input
                                    className="studio-input"
                                    placeholder="Longitude"
                                    value={lon} onChange={e => setLon(e.target.value)}
                                    onFocus={() => onTypingChange?.(true)}
                                    onBlur={() => onTypingChange?.(false)}
                                />
                            </div>
                            <button onClick={() => setUseCoords(false)} className="text-xs text-muted-foreground hover:text-primary text-right transition-colors">
                                Back to search
                            </button>
                        </div>
                    )}
                </section>

                {/* 2. SCALE */}
                <section className="px-8 py-8">
                    <span className="studio-label text-[11px] uppercase tracking-widest text-muted-foreground/50">Scale</span>
                    <div className="mt-4 px-1 flex flex-col gap-4">
                        <div className="flex items-center gap-4">
                            <input
                                type="range"
                                min={0}
                                max={2}
                                step={1}
                                value={scaleIndex}
                                onChange={(e) => setScaleIndex(Number(e.target.value))}
                                className="flex-1"
                                disabled={isGenerating}
                            />
                        </div>
                        <div className="px-2 py-0.5 rounded-full border border-stroke/20 bg-muted/5 shrink-0 w-fit self-end">
                            <span className="text-[10px] uppercase tracking-widest text-primary font-semibold tabular-nums">
                                {Math.round(SCALE_OPTIONS[scaleIndex].dist / 1000)} km
                            </span>
                        </div>
                        <div className="flex justify-between mt-1">
                            {SCALE_OPTIONS.map((opt, i) => (
                                <button
                                    key={i}
                                    onClick={() => setScaleIndex(i)}
                                    className={cn(
                                        "text-xs uppercase tracking-wider transition-colors",
                                        i === scaleIndex ? "text-primary font-semibold" : "text-muted-foreground/40 hover:text-muted-foreground"
                                    )}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 3. STYLE */}
                <section className="px-6 py-6 border-t border-stroke/50">
                    <div className="flex items-center justify-between mb-4 pl-2">
                        <span className="studio-label">Style</span>
                        {!isLoadingThemes && (
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/40 font-semibold px-2">
                                {themes.length} Palettes
                            </span>
                        )}
                    </div>
                    {isLoadingThemes ? (
                        <div className="h-48 flex flex-col items-center justify-center gap-3 bg-muted/20 rounded-xl border border-dashed border-stroke/50">
                            <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/30 font-semibold">
                                Curating palettes...
                            </span>
                        </div>
                    ) : (
                        <ThemeSelect
                            options={themes}
                            value={themeId}
                            onChange={setThemeId}
                        />
                    )}
                </section>
            </div>

            {/* ACTION FOOTER (Sticky) */}
            <div className="sticky bottom-0 p-6 bg-bg/80 backdrop-blur-md border-t border-stroke/50 z-30">
                <button
                    onClick={isGenerating ? onCancel : handleGenerate}
                    disabled={!canGenerate && !isGenerating}
                    className={cn(
                        "w-full h-14 rounded-xl text-lg font-medium tracking-tight transition-all duration-300 shadow-lg",
                        isGenerating
                            ? "bg-secondary text-muted-foreground border border-transparent cursor-wait"
                            : canGenerate
                                ? "bg-primary text-primary-foreground hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 transition-all"
                                : "bg-muted text-muted-foreground cursor-not-allowed opacity-50"
                    )}
                >
                    {isGenerating ? (
                        <div className="flex items-center justify-center gap-2">
                            <span className="animate-pulse">Creating Poster...</span>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center gap-2">
                            <span>Create Poster</span>
                            <ArrowRight className="w-5 h-5 opacity-60" />
                        </div>
                    )}
                </button>
            </div>
        </div>
    );
};
