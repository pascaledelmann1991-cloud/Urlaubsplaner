const STORAGE_KEY = "ms3_live_code_app_v1";

const INITIAL_HTML = `
  <section class="hero-banner">
    <span class="hero-tag">Winter-Kreuzfahrt • Mein Schiff 3</span>
    <h2>Norwegens Fjordwelten 2026</h2>
    <p>Von der Vorübernachtung in Kiel durch die verschneiten Fjorde bis zur Ausschiffung in Bremerhaven.</p>
    <div class="kpi-strip">
      <div class="kpi-box">
        <div class="kpi-val">10 Tage</div>
        <div class="kpi-lbl">14. – 23. Dez</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val">Kiel → BHV</div>
        <div class="kpi-lbl">Start & Ziel</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val">7 Nächte</div>
        <div class="kpi-lbl">Mein Schiff 3</div>
      </div>
    </div>
  </section>

  <section class="cards-grid">
    <article class="card wide">
      <div class="card-head">
        <h3>🗺️ Zeitablauf: Kiel bis Bremerhaven</h3>
        <span style="font-size:0.76rem; color:var(--accent); font-weight:700;">14. – 23. Dez 2026</span>
      </div>
      <div class="timeline">
        <div class="tl-item">
          <div class="tl-date">14. – 16. Dezember 2026 • Vorprogramm</div>
          <div class="tl-title">Anreise & 2 Nächte in Kiel</div>
          <div class="tl-desc">Check-in im <strong>unique by ATLANTIC Hotels Kiel</strong>. Zeit für den Kieler Weihnachtsmarkt (Rathausplatz & Holstenplatz).</div>
        </div>
        <div class="tl-item">
          <div class="tl-date">16. Dezember 2026 • Einschiffung</div>
          <div class="tl-title">PARKEN & MEER → Mein Schiff 3 (Kiel)</div>
          <div class="tl-desc">Fahrzeugabgabe bei PARKEN & MEER inkl. Shuttle-Transfer zum Ostseekai. Einschiffung und Auslaufen Richtung Norwegen.</div>
        </div>
        <div class="tl-item">
          <div class="tl-date">17. – 22. Dezember 2026 • Auf See & Häfen</div>
          <div class="tl-title">Norwegens Fjordwelten im Winter</div>
          <div class="tl-desc">Seetage im Wellness- & Saunabereich sowie verschneite norwegische Hafenstädte, Julemarked, Gløgg und frühe Polar-Dämmerung.</div>
        </div>
        <div class="tl-item">
          <div class="tl-date">23. Dezember 2026 • Ausschiffung & Rückreise</div>
          <div class="tl-title">Ankunft Bremerhaven → Rücktransfer Kiel</div>
          <div class="tl-desc">Ausschiffung in Bremerhaven, organisierter Rücktransfer über PARKEN & MEER zum Pkw in Kiel und Heimreise vor Weihnachten.</div>
        </div>
      </div>
    </article>

    <article class="card">
      <div class="card-head">
        <h3>🧳 Winter- & Schiffs-Packliste</h3>
      </div>
      <div class="chk-list">
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Reisepass / Ausweis & Schiffspass</span></label>
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>PARKEN & MEER Buchungsunterlagen</span></label>
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Lowa Renegade EVO GTX Mid Stiefel</span></label>
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Merino-Baselayer & Zwiebellook</span></label>
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Grödel / Spikes & Powerbank</span></label>
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Badesachen für Sauna & Innenpool</span></label>
      </div>
    </article>

    <article class="card">
      <div class="card-head">
        <h3>🐾 Zuhause & Katzen-Check</h3>
      </div>
      <div class="chk-list">
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Futter- & Streuvorrat für beide Katzen</span></label>
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Schlüssel & Notfallnummern an Schwiegermutter</span></label>
        <label class="chk-row"><input type="checkbox" onchange="syncCheck(this)"><span>Edilkamin Pelletöfen & Heizung prüfen</span></label>
      </div>
      <div class="card-head" style="margin-top:6px;">
        <h3>💶 Eckdaten Reisekasse</h3>
      </div>
      <div class="cost-row"><span>Hotel Kiel (2 Nächte)</span><strong>ca. 260 €</strong></div>
      <div class="cost-row"><span>PARKEN & MEER + Transfer</span><strong>119 €</strong></div>
      <div class="cost-row"><span>Weihnachtsmärkte & Landgänge</span><strong>320 €</strong></div>
    </article>
  </section>
`;

let state = loadAppState();

function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        apiKey: "",
        model: "gemini-4-hydrogen",
        currentHtml: INITIAL_HTML,
        currentScript: "",
        history: [],
        snapshots: []
      };
    }
    const parsed = JSON.parse(raw);
    return {
      apiKey: parsed.apiKey || "",
      model: parsed.model || "gemini-4-hydrogen",
      currentHtml: parsed.currentHtml || INITIAL_HTML,
      currentScript: parsed.currentScript || "",
      history: Array.isArray(parsed.history) ? parsed.history : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : []
    };
  } catch (e) {
    return {
      apiKey: "",
      model: "gemini-4-hydrogen",
      currentHtml: INITIAL_HTML,
      currentScript: "",
      history: [],
      snapshots: []
    };
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateUIControls();
}

function renderLiveCanvas() {
  const canvas = document.getElementById("liveAppCanvas");
  canvas.innerHTML = state.currentHtml;

  canvas.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    if (cb.getAttribute("data-checked") === "true") {
      cb.checked = true;
      cb.closest(".chk-row")?.classList.add("checked");
    }
  });

  const oldScript = document.getElementById("dynamicAiScript");
  if (oldScript) oldScript.remove();
  if (state.currentScript && state.currentScript.trim()) {
    try {
      const s = document.createElement("script");
      s.id = "dynamicAiScript";
      s.textContent = state.currentScript;
      document.body.appendChild(s);
    } catch (err) {
      console.error("Script-Fehler:", err);
    }
  }
}

function syncCheck(el) {
  el.setAttribute("data-checked", el.checked ? "true" : "false");
  const row = el.closest(".chk-row");
  if (row) row.classList.toggle("checked", el.checked);
  state.currentHtml = document.getElementById("liveAppCanvas").innerHTML;
  persistState();
}

function updateUIControls() {
  const dot = document.getElementById("statusDot");
  dot.classList.toggle("ok", state.apiKey.trim().length > 10);
  document.getElementById("modelBadge").textContent = state.model || "gemini-4-hydrogen";

  const undoBtn = document.getElementById("undoBtn");
  document.getElementById("undoCount").textContent = state.history.length;
  undoBtn.disabled = state.history.length === 0;

  const snapBar = document.getElementById("snapshotsBar");
  snapBar.innerHTML = "";
  state.snapshots.forEach((snap, idx) => {
    const chip = document.createElement("div");
    chip.className = "snap-chip";
    chip.innerHTML = `
      <span onclick="restoreSnapshot(${idx})">🔖 ${escapeHtml(snap.name)}</span>
      <button class="snap-del" onclick="deleteSnapshot(${idx})">✕</button>
    `;
    snapBar.appendChild(chip);
  });
}

// Undo & Snapshots
function pushUndo() {
  state.history.push({
    html: document.getElementById("liveAppCanvas").innerHTML,
    script: state.currentScript
  });
  if (state.history.length > 12) state.history.shift();
}

function undoLastChange() {
  if (state.history.length === 0) return;
  const prev = state.history.pop();
  state.currentHtml = prev.html;
  state.currentScript = prev.script || "";
  persistState();
  renderLiveCanvas();
  toast("Letzte Änderung rückgängig gemacht!");
}

function createSnapshot() {
  const defaultName = "Stand " + new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const name = prompt("Name für diesen Speicherpunkt:", defaultName);
  if (!name) return;
  state.snapshots.push({
    name: name.trim(),
    html: document.getElementById("liveAppCanvas").innerHTML,
    script: state.currentScript
  });
  persistState();
  toast("Speicherpunkt „" + name.trim() + "“ gesetzt!");
}

function restoreSnapshot(idx) {
  const snap = state.snapshots[idx];
  if (!snap) return;
  pushUndo();
  state.currentHtml = snap.html;
  state.currentScript = snap.script || "";
  persistState();
  renderLiveCanvas();
  toast("Speicherpunkt „" + snap.name + "“ geladen!");
}

function deleteSnapshot(idx) {
  state.snapshots.splice(idx, 1);
  persistState();
}

// Setup & Backup
function openSetup() {
  document.getElementById("apiKeyField").value = state.apiKey || "";
  document.getElementById("modelField").value = state.model || "gemini-4-hydrogen";
  document.getElementById("setupBackdrop").classList.add("open");
}

function closeSetup() {
  document.getElementById("setupBackdrop").classList.remove("open");
}

function saveSetup() {
  state.apiKey = document.getElementById("apiKeyField").value.trim();
  state.model = document.getElementById("modelField").value.trim() || "gemini-4-hydrogen";
  persistState();
  closeSetup();
  toast("Setup gespeichert!");
}

function downloadBackup() {
  const exportObj = { ...state, currentHtml: document.getElementById("liveAppCanvas").innerHTML };
  const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `mein-schiff-3-app-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  toast("App-Backup gespeichert!");
}

function uploadBackup(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const loaded = JSON.parse(e.target.result);
      if (!loaded.currentHtml) throw new Error("Ungültige Backup-Datei");
      const keepKey = state.apiKey;
      pushUndo();
      state = { ...state, ...loaded, apiKey: loaded.apiKey || keepKey };
      persistState();
      renderLiveCanvas();
      closeSetup();
      toast("Backup wiederhergestellt!");
    } catch (err) {
      toast("Fehler: " + err.message);
    }
  };
  reader.readAsText(file);
}

function resetInitialView() {
  if (!confirm("Möchtest du wirklich zur ursprünglichen Kiel–Bremerhaven-Ansicht zurückkehren?")) return;
  pushUndo();
  state.currentHtml = INITIAL_HTML;
  state.currentScript = "";
  persistState();
  renderLiveCanvas();
  closeSetup();
  toast("Ursprungsansicht wiederhergestellt!");
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window._t);
  window._t = setTimeout(() => el.classList.remove("show"), 3500);
}

// Initialisierung beim Laden
renderLiveCanvas();
updateUIControls();
