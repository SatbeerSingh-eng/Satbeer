# Nemotron Console

A single-page "instrument console" UI with a Python (Flask) backend that talks
to OpenRouter's `nvidia/nemotron-3-ultra-550b-a55b:free` model with reasoning
enabled. An animated oscilloscope-style signal reacts to the model's state
(idle / thinking / responding), the left panel streams the model's reasoning
trace, and the right panel shows the final answer. Reasoning is preserved
across turns so follow-ups continue the same chain of thought.

## 1. Install dependencies

```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## 2. Set your API key

Get a key from https://openrouter.ai/keys — never put it directly in the
code or commit it to version control.

```bash
export OPENROUTER_API_KEY="sk-or-..."      # macOS / Linux
set OPENROUTER_API_KEY=sk-or-...           # Windows (cmd)
$env:OPENROUTER_API_KEY="sk-or-..."        # Windows (PowerShell)
```

## 3. Run it

```bash
python app.py
```

Open **http://localhost:5000** in your browser.

## Project structure

```
ai-graphics-console/
├── app.py              # Flask backend, proxies requests to OpenRouter
├── requirements.txt
├── templates/
│   └── index.html      # Page markup
└── static/
    ├── style.css        # Blueprint/console design system
    └── script.js        # Chat logic + oscilloscope animation
```

## Notes

- The backend is a thin proxy: it holds the API key server-side and never
  exposes it to the browser. The browser only ever talks to your own
  `/api/chat` endpoint.
- To switch models, change `MODEL` in `app.py` to any OpenRouter model ID.
- If you deploy this, put the key in your host's environment/secrets
  manager (Render, Railway, Fly.io, etc.) rather than a `.env` file that
  gets committed.
