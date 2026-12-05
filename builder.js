// =========================================================
// EIGENE BUILDER-SEITE MIT CLAUDE-CODE-WORKFLOW & CHAT
// =========================================================

let discussionHistory = [];
let attachedImageBase64 = null;
let attachedImageMime = null;
let attachedImageName = null;

function openBuilderPage() {
  document.getElementById("pagePlanner").style.display = "none";
  document.getElementById("pageBuilder").style.display = "flex";
  updateUIControls();
}

function closeBuilderPage() {
  document.getElementById("pageBuilder").style.display = "none";
  document.getElementById("pagePlanner").style.display = "block";
}

function toggleFileExplorer() {
  const drawer = document.getElementById("fileExplorerDrawer");
  drawer.style.display = drawer.style.display === "none" ? "block" : "none";
}

function inspectProjectFile(fileName) {
  const feed = document.getElementById("builderChatFeed");
  const trace = document.createElement("div");
  trace.className = "agent-trace";

  if (fileName === "liveAppCanvas") {
    const snippet = escapeHtml(document.getElementById("liveAppCanvas").innerHTML.slice(0, 600)) + "\n...";
    trace.innerHTML = `
      <div class="trace-step"><span class="trace-dot ok"></span><div><strong>Read</strong> liveAppCanvas (Aktiver DOM-Zustand)</div></div>
      <pre class="trace-code">${snippet}</pre>
    `;
  } else {
    trace.innerHTML = `
      <div class="trace-step"><span class="trace-dot ok"></span><div><strong>Read</strong> ${escapeHtml(fileName)} • Datei im Projekt-Explorer aktiv</div></div>
    `;
  }

  feed.appendChild(trace);
  feed.scrollTop = feed.scrollHeight;
}

// Screenshot-Upload im Chat
function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const result = e.target.result;
    attachedImageMime = file.type || "image/png";
    attachedImageBase64 = result.split(",")[1];
    attachedImageName = file.name;
    document.getElementById("attachedImageName").textContent = "📷 " + file.name;
    document.getElementById("attachedImagePreview").style.display = "flex";
  };
  reader.readAsDataURL(file);
}

function clearAttachedImage() {
  attachedImageBase64 = null;
  attachedImageMime = null;
  attachedImageName = null;
  document.getElementById("chatImageInput").value = "";
  document.getElementById("attachedImagePreview").style.display = "none";
}

// Schritt 1: Hin- und Herschreiben & Planen (noch kein Live-Umbau)
async function sendDiscussionMessage() {
  const input = document.getElementById("chatDiscussInput");
  const text = input.value.trim();
  if (!text && !attachedImageBase64) return;

  if (!state.apiKey.trim()) {
    closeBuilderPage();
    openSetup();
    return toast("Bitte zuerst deinen Gemini API-Key eintragen!");
  }

  const sendBtn = document.getElementById("sendChatBtn");
  sendBtn.disabled = true;

  // Nutzer-Nachricht im Chat anzeigen
  const displayLabel = attachedImageName ? `[📷 ${attachedImageName}]\n${text}` : text;
  appendChatBubble("user", "Du", displayLabel);

  const userParts = [];
  if (text) userParts.push({ text });
  if (attachedImageBase64) {
    userParts.push({
      inlineData: { mimeType: attachedImageMime, data: attachedImageBase64 }
    });
  }

  discussionHistory.push({ role: "user", parts: userParts });
  input.value = "";
  clearAttachedImage();

  // Denkpause-Anzeige (Claude-Code-Stil)
  const feed = document.getElementById("builderChatFeed");
  const thinkingEl = document.createElement("div");
  thinkingEl.className = "agent-trace";
  thinkingEl.innerHTML = `<div class="trace-step"><span class="trace-dot think"></span><div class="trace-thought">Thought • Analysiere Anfrage & aktuellen Stand von liveAppCanvas...</div></div>`;
  feed.appendChild(thinkingEl);
  feed.scrollTop = feed.scrollHeight;

  const systemContext = `
Du bist ein erfahrener Frontend-Architekt und Planungs-Partner für die mobile Reise-Web-App „Mein Schiff 3 – Norwegens Fjordwelten 2026“.
WICHTIG: Du bist gerade im DISKUSSIONS- & PLANUNGSMODUS.
- Besprich Ideen mit dem Nutzer, stelle kurze klärende Rückfragen und schlage konkrete Lösungen vor.
- Gib NOCH KEINEN vollständigen HTML-Code aus, denn der echte Umbau passiert erst, wenn der Nutzer auf „Besprochenen Plan jetzt Live bauen“ klickt.
- Aktueller HTML-Aufbau von #liveAppCanvas zur Orientierung:
${document.getElementById("liveAppCanvas").innerHTML.slice(0, 3500)}
`;

  try {
    const model = (state.model || "gemini-4-hydrogen").trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(state.apiKey.trim())}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemContext }] },
        contents: discussionHistory,
        generationConfig: { temperature: 0.6 }
      })
    });

    const data = await res.json();
    thinkingEl.remove();

    if (!res.ok) throw new Error(data.error?.message || "API-Fehler");

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Alles klar! Wollen wir das so umsetzen?";
    discussionHistory.push({ role: "model", parts: [{ text: reply }] });
    appendChatBubble("ai", "Gemini", reply);
  } catch (err) {
    thinkingEl.remove();
    toast("Chat-Fehler: " + err.message);
  } finally {
    sendBtn.disabled = false;
  }
}

// Schritt 2: Besprochenen Plan aus dem Chat live in die App bauen
async function executeLiveBuildFromChat() {
  const pendingInput = document.getElementById("chatDiscussInput").value.trim();
  if (pendingInput) {
    discussionHistory.push({ role: "user", parts: [{ text: pendingInput }] });
    appendChatBubble("user", "Du", pendingInput);
    document.getElementById("chatDiscussInput").value = "";
  }

  if (discussionHistory.length === 0) {
    return toast("Schreibe zuerst eine Idee in den Chat, bevor du baust.");
  }

  if (!state.apiKey.trim()) {
    closeBuilderPage();
    openSetup();
    return toast("Bitte zuerst deinen Gemini API-Key eintragen!");
  }

  const buildBtn = document.getElementById("executeBuildBtn");
  buildBtn.disabled = true;
  buildBtn.textContent = "⏳ Gemini führt Build aus...";

  const feed = document.getElementById("builderChatFeed");
  const traceEl = document.createElement("div");
  traceEl.className = "agent-trace";
  traceEl.innerHTML = `
    <div class="trace-step"><span class="trace-dot ok"></span><div><strong>Read</strong> liveAppCanvas & planner.js</div></div>
    <div class="trace-step"><span class="trace-dot think"></span><div class="trace-thought">Thought • Setze den besprochenen Chat-Plan in sauberes HTML & JS um...</div></div>
  `;
  feed.appendChild(traceEl);
  feed.scrollTop = feed.scrollHeight;

  const currentDom = document.getElementById("liveAppCanvas").innerHTML;
  const chatTranscript = discussionHistory
    .map(turn => {
      const txt = turn.parts.map(p => p.text || "[Bild-Anhang]").join(" ");
      return `${turn.role === "user" ? "NUTZER" : "GEMINI"}: ${txt}`;
    })
    .join("\n\n");

  const buildInstruction = `
Du bist ein Senior-Frontend-Entwickler für eine mobile-first Reise-Web-App (Mein Schiff 3 Norwegen-Kreuzfahrt, 14.–23. Dez 2026).
Setze den im Chatverlauf besprochenen Plan DIREKT im HTML- und JavaScript-Code von #liveAppCanvas um.

Verfügbare CSS-Variablen & Klassen der Host-App:
--bg-deep: #070d1f; --bg-surface: #0f1933; --bg-card: #162447; --accent: #38bdf8; --accent-2: #818cf8; --text-main: #f8fafc; --text-muted: #94a3b8; --border: rgba(255,255,255,0.09); --radius: 18px;
Klassen: .hero-banner, .hero-tag, .kpi-strip, .kpi-box, .kpi-val, .kpi-lbl, .cards-grid, .card, .card.wide, .card-head, .timeline, .tl-item, .tl-date, .tl-title, .tl-desc, .chk-list, .chk-row, .cost-row.
Für Checkboxen nutze onchange="syncCheck(this)".

AKTUELLES HTML IN #liveAppCanvas:
${currentDom}

AKTUELLES ZUSATZ-JAVASCRIPT:
${state.currentScript}

BESPROCHENER CHATVERLAUF / AUFTRAG:
${chatTranscript}

ANTWORTE AUSSCHLIESSLICH MIT EINEM GÜLTIGEN JSON-OBJEKT (ohne Markdown-Codeblöcke):
{
  "thought": "Kurze technische Überlegung (1-2 Sätze), was geändert wird",
  "summary": "Kurze deutsche Zusammenfassung des Ergebnisses",
  "html": "Das vollständige, aktualisierte HTML für #liveAppCanvas",
  "script": "Optionaler sauberer JavaScript-Code für interaktive Widgets oder leerer String"
}
`;

  try {
    const model = (state.model || "gemini-4-hydrogen").trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(state.apiKey.trim())}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: buildInstruction }] }],
        generationConfig: {
          temperature: 0.35,
          responseMimeType: "application/json"
        }
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || "API-Fehler");

    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    if (!parsed.html) throw new Error("Keine gültige HTML-Antwort erhalten.");

    pushUndo();
    state.currentHtml = parsed.html;
    state.currentScript = parsed.script || "";
    persistState();
    renderLiveCanvas();

    traceEl.innerHTML = `
      <div class="trace-step"><span class="trace-dot ok"></span><div><strong>Read</strong> liveAppCanvas</div></div>
      <div class="trace-step"><span class="trace-dot think"></span><div class="trace-thought">Thought • ${escapeHtml(parsed.thought || "Plan erfolgreich umgesetzt.")}</div></div>
      <div class="trace-step"><span class="trace-dot edit"></span><div><strong>Edit</strong> liveAppCanvas (${parsed.html.length} Zeichen) ${parsed.script ? "+ dynamicAiScript" : ""}</div></div>
    `;

    appendChatBubble("ai", "Gemini", "✅ " + (parsed.summary || "Live-Umbau abgeschlossen! Du kannst oben auf „← Zurück“ tippen, um das Ergebnis anzusehen."));
    toast(parsed.summary || "Live-Umbau erfolgreich!");
  } catch (err) {
    traceEl.innerHTML += `<div class="trace-step"><span class="trace-dot err"></span><div><strong>Error</strong> ${escapeHtml(err.message)}</div></div>`;
    toast("Build-Fehler: " + err.message);
  } finally {
    buildBtn.disabled = false;
    buildBtn.textContent = "✨ Besprochenen Plan jetzt Live bauen";
  }
}

function appendChatBubble(role, sender, text) {
  const feed = document.getElementById("builderChatFeed");
  const div = document.createElement("div");
  div.className = `chat-msg ${role}`;
  div.innerHTML = `<div class="msg-meta">${escapeHtml(sender)}</div><div>${escapeHtml(text).replace(/\n/g, "<br>")}</div>`;
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
}
