import express from 'express';
import cors from 'cors';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', python: PYTHON_EXE });
});

// Assuming server.js is in map-poster-ui/
const ROOT_DIR = path.resolve(__dirname, '..');
const PYTHON_SCRIPT_PATH = path.resolve(ROOT_DIR, 'maptoposter', 'create_map_poster.py');
const MAPTOPOSTER_DIR = path.resolve(ROOT_DIR, 'maptoposter');
const POSTERS_DIR = path.resolve(MAPTOPOSTER_DIR, 'posters');
const VENV_PYTHON = path.resolve(ROOT_DIR, '.venv', 'Scripts', 'python.exe');

// Serve generated posters
app.use('/posters', express.static(POSTERS_DIR));

const PYTHON_EXE = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : 'python';

const THEMES_DIR = path.resolve(MAPTOPOSTER_DIR, 'themes');

// Get all themes
app.get('/api/themes', (req, res) => {
    try {
        const files = fs.readdirSync(THEMES_DIR).filter(f => f.endsWith('.json'));
        const themes = files.map(file => {
            const content = fs.readFileSync(path.join(THEMES_DIR, file), 'utf8');
            const data = JSON.parse(content);
            const id = path.basename(file, '.json');
            return {
                id,
                name: data.name || id,
                description: data.description || "",
                colors: {
                    bg: data.bg || "#ffffff",
                    road: data.road_primary || data.road_default || "#000000",
                    water: data.water || "#aaaaff",
                    park: data.parks || "#aaffaa"
                }
            };
        });
        res.json(themes);
    } catch (e) {
        console.error("Failed to load themes", e);
        res.status(500).json({ error: "Failed to load themes" });
    }
});

app.get('/api/generate', (req, res) => {
    const { city, country, theme, distance } = req.query;

    console.log(`[Server] Incoming request: ${city}, ${country} (${theme}, ${distance}m)`);

    if (!city || !country) {
        return res.status(400).json({ error: city ? 'Country required' : 'City required' });
    }

    // Set headers for Server-Sent Events
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no' // Prevent proxy buffering
    });

    const sendEvent = (type, data) => {
        try {
            res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
            if (res.flush) res.flush();
        } catch (e) {
            console.error("Failed to write to stream", e);
        }
    };

    // Heartbeat to keep connection alive
    const heartbeat = setInterval(() => {
        res.write(': keep-alive\n\n');
        if (res.flush) res.flush();
    }, 5000);

    // Signal connection established immediately
    sendEvent('log', { message: "Connected to generation engine. Initializing backend...", level: 'info' });

    const args = [
        '-u', // Unbuffered output
        PYTHON_SCRIPT_PATH,
        '--city', city,
        '--country', country,
        '--theme', theme || 'feature_based',
        '--distance', String(distance || 29000)
    ];

    console.log(`[Server] Spawning: ${PYTHON_EXE} ${args.join(' ')}`);
    sendEvent('log', { message: `Spawning Python process...`, level: 'info' });

    // Spawn python process
    const pythonProcess = spawn(PYTHON_EXE, args, {
        cwd: MAPTOPOSTER_DIR,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
            ...process.env,
            PYTHONIOENCODING: 'utf-8',
            PYTHONUNBUFFERED: '1'
        }
    });

    pythonProcess.on('error', (err) => {
        console.error(`[System Error]: Failed to start process: ${err.message}`);
        sendEvent('log', { message: `Execution Error: ${err.message}`, level: 'error' });
        sendEvent('complete', { success: false, code: 'SPAWN_FAIL' });
    });

    let generatedFile = null;
    let generatedPath = null;

    const processOutput = (data, isStderr) => {
        const output = data.toString();
        const lines = output.split(/[\n\r]+/);

        lines.forEach((line) => {
            const trimmed = line.trim();
            if (!trimmed) return;

            console.log(`[Py${isStderr ? 'Err' : ''}]: ${trimmed}`);

            // Detect output file path
            if (trimmed.includes('Poster saved as')) {
                const match = trimmed.match(/Poster saved as (.*)/);
                if (match) {
                    generatedPath = match[1];
                    generatedFile = path.basename(match[1]);
                    console.log(`[Server] Detected output file: ${generatedFile}`);
                }
            }

            // Keyword detection for UI Stepper (works on both streams)
            let isProgress = false;
            if (trimmed.includes('Downloading street')) {
                sendEvent('progress', { step: 'streets', message: trimmed });
                isProgress = true;
            } else if (trimmed.includes('Downloading water')) {
                sendEvent('progress', { step: 'water', message: trimmed });
                isProgress = true;
            } else if (trimmed.includes('Downloading parks')) {
                sendEvent('progress', { step: 'parks', message: trimmed });
                isProgress = true;
            } else if (trimmed.includes('Rendering map')) {
                sendEvent('progress', { step: 'rendering', message: trimmed });
                isProgress = true;
            } else if (trimmed.includes('Saving to')) {
                sendEvent('progress', { step: 'saving', message: trimmed });
                isProgress = true;
            }

            if (!isProgress) {
                // CORE markers always info
                if (trimmed.startsWith('>>> CORE:')) {
                    sendEvent('log', { message: trimmed.replace('>>> CORE: ', ''), level: 'info' });
                } else if (isStderr) {
                    // Only treat as error if it doesn't look like tqdm progress
                    const isTqdm = trimmed.includes('|') && (trimmed.includes('%') || trimmed.includes('/'));
                    sendEvent('log', { message: trimmed, level: isTqdm ? 'info' : 'error' });
                } else {
                    sendEvent('log', { message: trimmed, level: 'info' });
                }
            }
        });
    };

    pythonProcess.stdout.on('data', (data) => processOutput(data, false));
    pythonProcess.stderr.on('data', (data) => processOutput(data, true));

    pythonProcess.on('close', (code) => {
        clearInterval(heartbeat);
        console.log(`[Server] Process closed with code ${code}`);
        if (code === 0) {
            if (!generatedFile) {
                sendEvent('complete', { success: false, code: 'NO_OUTPUT' });
            } else {
                sendEvent('complete', {
                    success: true,
                    imageUrl: `/posters/${generatedFile}`,
                    outputPath: generatedPath
                });
            }
        } else {
            sendEvent('complete', { success: false, code });
        }
        res.end();
    });

    res.on('close', () => {
        clearInterval(heartbeat);
        if (pythonProcess.exitCode === null) {
            console.log('[Server] Client disconnected, killing process...');
            pythonProcess.kill();
        }
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
