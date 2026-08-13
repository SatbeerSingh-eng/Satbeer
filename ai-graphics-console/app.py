import os
import json
import requests
from flask import Flask, request, jsonify, render_template

app = Flask(__name__)

# Never hardcode the key. Set it before running:
#   export OPENROUTER_API_KEY="sk-or-..."          (macOS/Linux)
#   set OPENROUTER_API_KEY=sk-or-...                (Windows cmd)
OPENROUTER_API_KEY = ""
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free"


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/chat", methods=["POST"])
def chat():
    if not OPENROUTER_API_KEY:
        return jsonify({
            "error": "Server is missing OPENROUTER_API_KEY. Set it as an environment variable and restart the server."
        }), 500

    payload = request.get_json(force=True, silent=True) or {}
    messages = payload.get("messages", [])

    if not messages:
        return jsonify({"error": "No messages provided."}), 400

    try:
        upstream = requests.post(
            url=OPENROUTER_URL,
            headers={
                "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                "Content-Type": "application/json",
            },
            data=json.dumps({
                "model": MODEL,
                "messages": messages,
                "reasoning": {"enabled": True},
            }),
            timeout=90,
        )
        upstream.raise_for_status()
    except requests.exceptions.RequestException as exc:
        return jsonify({"error": f"Upstream request failed: {exc}"}), 502

    data = upstream.json()
    choices = data.get("choices")

    if not choices:
        return jsonify({"error": "Model returned no choices.", "raw": data}), 502

    message = choices[0]["message"]

    return jsonify({
        "content": message.get("content"),
        "reasoning": message.get("reasoning"),
        "reasoning_details": message.get("reasoning_details"),
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
