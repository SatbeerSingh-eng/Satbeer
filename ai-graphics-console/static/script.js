// ---------- STATE ----------
let messages = [];       // full conversation sent back to the model each turn
let scopeState = "idle"; // idle | thinking | done | error
let tokenCount = 0;

const stateDot = document.getElementById("stateDot");
const stateLabel = document.getElementById("stateLabel");
const traceBody = document.getElementById("traceBody");
const outputBody = document.getElementById("outputBody");
const promptInput = document.getElementById("promptInput");
const transmitBtn = document.getElementById("transmitBtn");
const tokenCountEl = document.getElementById("tokenCount");

// ---------- SCOPE (oscilloscope) ----------
const canvas = document.getElementById("scope");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * devicePixelRatio;
  canvas.height = rect.height * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

let t = 0;
function drawScope() {
  const w = canvas.getBoundingClientRect().width;
  const h = canvas.getBoundingClientRect().height;
  ctx.clearRect(0, 0, w, h);

  const midY = h / 2;
  const amber = "#FFB454";
  const teal = "#5EEAD4";

  ctx.lineWidth = 1.5;
  ctx.beginPath();

  let amplitude, frequency, jitter, color;
  if (scopeState === "idle") {
    amplitude = 2; frequency = 0.02; jitter = 0; color = "#3A4B6B";
  } else if (scopeState === "thinking") {
    amplitude = 34; frequency = 0.09; jitter = 14; color = amber;
  } else if (scopeState === "done") {
    amplitude = 16; frequency = 0.045; jitter = 0; color = teal;
  } else {
    amplitude = 24; frequency = 0.12; jitter = 6; color = "#FF6B6B";
  }

  for (let x = 0; x <= w; x += 2) {
    const noise = jitter ? (Math.random() - 0.5) * jitter : 0;
    const y = midY + Math.sin(x * frequency + t) * amplitude * Math.sin(t * 0.6 + x * 0.01) + noise;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }

  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = scopeState === "thinking" ? 8 : 3;
  ctx.stroke();

  t += 0.12;
  requestAnimationFrame(drawScope);
}
requestAnimationFrame(drawScope);

function setState(next) {
  scopeState = next;
  stateDot.className = "state-dot " + (next === "idle" ? "" : next);
  stateLabel.textContent = {
    idle: "IDLE",
    thinking: "THINKING",
    done: "ONLINE",
    error: "NO SIGNAL",
  }[next];
}

// ---------- TRANSCRIPT RENDERING ----------
function clearPlaceholder(container) {
  const p = container.querySelector(".placeholder");
  if (p) p.remove();
}

function appendTrace(role, text) {
  clearPlaceholder(traceBody);
  const label = document.createElement("div");
  label.className = "turn-label";
  label.textContent = role;
  traceBody.appendChild(label);
  const body = document.createElement("div");
  body.textContent = text;
  traceBody.appendChild(body);
  traceBody.scrollTop = traceBody.scrollHeight;
}

function appendOutput(text, isError = false) {
  clearPlaceholder(outputBody);
  const p = document.createElement("p");
  p.className = isError ? "error-text" : "";
  p.textContent = text;
  outputBody.appendChild(p);
  outputBody.scrollTop = outputBody.scrollHeight;
}

// ---------- SUBMIT ----------
async function transmit() {
  const text = promptInput.value.trim();
  if (!text) return;

  appendTrace("YOU", text);
  messages.push({ role: "user", content: text });
  promptInput.value = "";
  transmitBtn.disabled = true;
  setState("thinking");

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });

    const data = await res.json();

    if (!res.ok) {
      setState("error");
      appendOutput(data.error || "Request failed.", true);
      transmitBtn.disabled = false;
      return;
    }

    // Preserve the assistant turn — including reasoning_details — unmodified,
    // so the next turn can continue the same chain of thought.
    messages.push({
      role: "assistant",
      content: data.content,
      reasoning_details: data.reasoning_details,
    });

    if (data.reasoning) {
      appendTrace("MODEL / REASONING", data.reasoning);
      tokenCount += Math.round(data.reasoning.length / 4);
    }

    appendOutput(data.content || "(empty response)");
    tokenCount += Math.round((data.content || "").length / 4);
    tokenCountEl.textContent = `${tokenCount} tok`;

    setState("done");
  } catch (err) {
    setState("error");
    appendOutput("Could not reach the server: " + err.message, true);
  } finally {
    transmitBtn.disabled = false;
    promptInput.focus();
  }
}

transmitBtn.addEventListener("click", transmit);
promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") transmit();
});

setState("idle");
