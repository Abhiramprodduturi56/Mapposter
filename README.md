# MaptoPoster (UI + Generator)

This repo contains:

- `map-poster-ui/`: Vite + React studio UI (runs the Node server in `map-poster-ui/server.js`).
- `maptoposter/`: Python generator as a git submodule.

## Clone

```bash
git clone --recurse-submodules <YOUR_REPO_URL>
```

Or after cloning:

```bash
git submodule update --init --recursive
```

## Run (local)

1) Create a Python venv at the repo root and install generator deps:

```bash
python -m venv .venv
.\.venv\Scripts\pip install -r .\maptoposter\requirements.txt
```

2) Install and run the UI + server:

```bash
cd map-poster-ui
npm install
npm run dev:full
```

Open the Vite URL shown in the terminal.
