import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { LeftPanel } from './components/panels/LeftPanel';
import { CenterPanel } from './components/panels/CenterPanel';

export type GenerationStatus = 'idle' | 'running' | 'success' | 'error' | 'cancelled';

export const GenerationStage = {
  RESOLVING_COORDS: 'RESOLVING_COORDS',
  DOWNLOADING_STREETS: 'DOWNLOADING_STREETS',
  DOWNLOADING_WATER: 'DOWNLOADING_WATER',
  DOWNLOADING_PARKS: 'DOWNLOADING_PARKS',
  RENDERING: 'RENDERING',
  SAVING: 'SAVING',
  DONE: 'DONE'
} as const;

export type GenerationStage = typeof GenerationStage[keyof typeof GenerationStage];



function App() {
  const [genStatus, setGenStatus] = useState<GenerationStatus>('idle');
  const [genStage, setGenStage] = useState<GenerationStage>(GenerationStage.RESOLVING_COORDS);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [outputPath, setOutputPath] = useState<string | undefined>(undefined);
  const [previewMeta, setPreviewMeta] = useState<{ city: string, country: string, theme: string } | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);

  const addLog = (msg: string) => setLogs(prev => [...prev.slice(-19), msg]);

  const startLogStream = (params: { city: string, country: string, theme: string, distance: number }) => {
    const queryParams = new URLSearchParams({
      city: params.city,
      country: params.country,
      theme: params.theme,
      distance: String(params.distance)
    });

    const eventSource = new EventSource(`http://localhost:3001/api/generate?${queryParams.toString()}`);

    eventSource.onopen = () => {
      addLog("Connection established. Starting generation...");
    };

    eventSource.onmessage = (event) => {
      try {
        const json = JSON.parse(event.data);

        if (json.type === 'log') {
          addLog(json.data.message);
        } else if (json.type === 'progress') {
          const step = json.data.step;
          addLog(`>>> ${json.data.message}`);

          if (step === 'streets') {
            setGenStage(GenerationStage.DOWNLOADING_STREETS);
            setProgress(30);
          } else if (step === 'water') {
            setGenStage(GenerationStage.DOWNLOADING_WATER);
            setProgress(45);
          } else if (step === 'parks') {
            setGenStage(GenerationStage.DOWNLOADING_PARKS);
            setProgress(60);
          } else if (step === 'rendering') {
            setGenStage(GenerationStage.RENDERING);
            setProgress(80);
          } else if (step === 'saving') {
            setGenStage(GenerationStage.SAVING);
            setProgress(95);
          }
        } else if (json.type === 'complete') {
          if (json.data.success) {
            const imageUrl = json.data.imageUrl as string | null | undefined;
            if (!imageUrl) {
              setGenStatus('error');
              addLog('ERROR: Generation completed but no output image was returned.');
              eventSource.close();
              return;
            }

            const url = `http://localhost:3001${imageUrl}`;
            const path = (json.data.outputPath as string | undefined) ?? `.../MaptoPoster${imageUrl}`;
            completeGeneration(path, url);
          } else {
            setGenStatus('error');
            addLog(`ERROR: Generation failed ${json.data.code ? `(Code: ${json.data.code})` : ''}`);
          }
          eventSource.close();
        }
      } catch (e) {
        if (event.data.trim()) {
          console.error("Parse error", e, event.data);
        }
      }
    };

    eventSource.onerror = (err) => {
      console.warn("EventSource encountered an error.", err);
      // Don't immediately error on heartbeat/connection blips unless closed
    };
  };

  const startGeneration = async (params: { city: string, country: string, theme: string, distance: number }) => {
    setGenStatus('running');
    setGenStage(GenerationStage.RESOLVING_COORDS);
    setProgress(10);
    setPreviewMeta({ city: params.city, country: params.country, theme: params.theme });
    setLogs([]);
    setOutputPath(undefined);
    setPreviewUrl(undefined);
    startLogStream(params);
  };

  const completeGeneration = (path: string, url: string) => {
    setGenStatus('success');
    setGenStage(GenerationStage.DONE);
    setProgress(100);
    setOutputPath(path);
    setPreviewUrl(url);
    addLog("Generation complete. File saved.");
  };

  const cancelGeneration = () => {
    setGenStatus('cancelled');
    addLog("Generation cancelled by user.");
    setTimeout(() => {
      if (genStatus === 'cancelled') setGenStatus('idle');
    }, 2000);
  };

  const [isTyping, setIsTyping] = useState(false);

  return (
    <AppShell>
      {/* Zone 1: Design Panel */}
      <div className="w-[400px] h-full flex flex-col border-r border-stroke bg-bg/50 backdrop-blur-sm z-20 shrink-0 overflow-hidden">
        <LeftPanel
          isGenerating={genStatus === 'running'}
          onGenerate={startGeneration}
          onCancel={cancelGeneration}
          onTypingChange={setIsTyping}
        />
      </div>

      {/* Zone 2: Canvas */}
      <div className="flex-1 h-full relative z-10 bg-muted/30">
        <CenterPanel
          status={genStatus}
          stage={genStage}
          progress={progress}
          logs={logs}
          outputPath={outputPath}
          metadata={previewMeta}
          previewUrl={previewUrl}
          isTyping={isTyping}
        />
      </div>
    </AppShell>
  );
}

export default App;
