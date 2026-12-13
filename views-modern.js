'use strict';

// ============================================================================
// NEW 10 INTERACTIVE VISUALIZERS (SVG + HIGH-DPI HTML5 CANVAS + WEB AUDIO)
// ============================================================================

function getThemeColors() {
  const cs = getComputedStyle(document.documentElement);
  const g = name => cs.getPropertyValue(name).trim();
  return {
    bg: g('--bg') || '#0b1120',
    surface: g('--surface') || '#131d31',
    subtle: g('--surface-subtle') || '#18253d',
    border: g('--border') || '#263654',
    fg: g('--fg') || '#f0f4fa',
    muted: g('--fg-muted') || '#94a5bf',
    primary: g('--primary') || '#38bdf8',
    primaryFg: g('--primary-fg') || '#06131f',
    gold: g('--accent-gold') || '#e8bc52',
    c1: g('--chart-1') || '#38bdf8',
    c2: g('--chart-2') || '#34d399',
    c3: g('--chart-3') || '#f59e0b',
    c4: g('--chart-4') || '#fb7185',
    c5: g('--chart-5') || '#2dd4bf',
    success: g('--success') || '#34d399',
    danger: g('--danger') || '#fb7185'
  };
}

function setupHiDPICanvas(canvas, cssW, cssH) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.aspectRatio = `${cssW} / ${cssH}`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

// ============================================================================
// A. PLAYFAIR CIPHER (5x5 GEOMETRY BOARD + ANIMATED RECTANGLE/SHIFT OVERLAY)
// ============================================================================

function renderPlayfair(ws) {
  const pf = state.playfair;
  const d = t().playfair;
  const cm = t().common;
  const res = playfairProcess(pf.text, pf.key, pf.mode);
  if (pf.step >= res.steps.length) pf.step = Math.max(0, res.steps.length - 1);
  const cur = res.steps[pf.step] || null;

  const cell = 64, pad = 22;
  const svgSize = pad * 2 + cell * 5;
  const center = p => ({ x: pad + p.c * cell + cell / 2, y: pad + p.r * cell + cell / 2 });

  let overlaySvg = '';
  if (cur) {
    const a = center(cur.pa), b = center(cur.pb), oa = center(cur.oa), ob = center(cur.ob);
    if (cur.rule === 'rect') {
      const rx = Math.min(a.x, b.x), ry = Math.min(a.y, b.y);
      const rw = Math.abs(a.x - b.x), rh = Math.abs(a.y - b.y);
      overlaySvg = `
        <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="6"
          fill="color-mix(in srgb, var(--primary) 12%, transparent)"
          stroke="var(--primary)" stroke-width="2.5" stroke-dasharray="6 4" class="signal-animate" />
        <line x1="${a.x}" y1="${a.y}" x2="${oa.x}" y2="${oa.y}" stroke="var(--chart-2)" stroke-width="3" stroke-linecap="round" />
        <line x1="${b.x}" y1="${b.y}" x2="${ob.x}" y2="${ob.y}" stroke="var(--chart-2)" stroke-width="3" stroke-linecap="round" />
      `;
    } else {
      overlaySvg = `
        <line x1="${a.x}" y1="${a.y}" x2="${oa.x}" y2="${oa.y}" stroke="var(--chart-2)" stroke-width="3" stroke-dasharray="5 4" class="signal-animate" />
        <line x1="${b.x}" y1="${b.y}" x2="${ob.x}" y2="${ob.y}" stroke="var(--chart-2)" stroke-width="3" stroke-dasharray="5 4" class="signal-animate" />
      `;
    }
  }

  let cellsSvg = '';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const ch = res.grid[r][c];
      const x = pad + c * cell + 5, y = pad + r * cell + 5, sz = cell - 10;
      const isIn = cur && ((cur.pa.r === r && cur.pa.c === c) || (cur.pb.r === r && cur.pb.c === c));
      const isOut = cur && ((cur.oa.r === r && cur.oa.c === c) || (cur.ob.r === r && cur.ob.c === c));
      const isKey = res.keyLetters.has(ch);
      let fill = isKey ? 'color-mix(in srgb, var(--accent-gold) 12%, var(--bg))' : 'var(--bg)';
      let stroke = isKey ? 'color-mix(in srgb, var(--accent-gold) 45%, var(--border))' : 'var(--border)';
      let txt = 'var(--fg)';
      if (isIn) { fill = 'var(--primary)'; stroke = 'var(--primary)'; txt = 'var(--primary-fg)'; }
      else if (isOut) { fill = 'var(--chart-2)'; stroke = 'var(--chart-2)'; txt = 'var(--primary-fg)'; }
      cellsSvg += `
        <g>
          <rect x="${x}" y="${y}" width="${sz}" height="${sz}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${(isIn || isOut) ? 2.2 : 1.2}" />
          <text x="${x + sz / 2}" y="${y + sz / 2}" text-anchor="middle" dominant-baseline="central" font-size="18" font-weight="800" font-family="ui-monospace, monospace" fill="${txt}">${ch === 'I' ? 'I/J' : ch}</text>
        </g>
      `;
    }
  }

  const ruleText = cur
    ? (pf.mode === 'encrypt' ? d.ruleNames[cur.rule] : d.ruleNamesDec[cur.rule])
    : '';

  ws.innerHTML = `
    <div class="grid-split-12 view-enter">
      <section class="card stack-md">
        <div>
          <span class="badge badge-c1">${d.badge}</span>
          <h2 class="section-h2">${d.title}</h2>
          <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
        </div>

        <div class="seg-group" style="width:100%;">
          <button id="pf-enc" class="seg-btn ${pf.mode === 'encrypt' ? 'active' : ''}" style="flex:1;">${cm.encrypt}</button>
          <button id="pf-dec" class="seg-btn ${pf.mode === 'decrypt' ? 'active' : ''}" style="flex:1;">${cm.decrypt}</button>
        </div>

        <div class="grid-2">
          <div>
            <div class="row-between" style="margin-bottom:4px;">
              <label for="pf-input" class="field-label" style="margin:0;">${pf.mode === 'encrypt' ? cm.plaintext : cm.ciphertext}</label>
              <button id="pf-swap" class="link-btn">${cm.swapToInput}</button>
            </div>
            <input id="pf-input" type="text" maxlength="32" value="${escapeHtml(pf.text)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <label for="pf-key" class="field-label">${d.keyLabel}</label>
            <input id="pf-key" type="text" maxlength="20" value="${escapeHtml(pf.key)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
        </div>

        <div class="row-between divider-top">
          <div class="row">
            <button id="pf-prev" class="btn btn-secondary">${cm.prev}</button>
            <button id="pf-play" class="btn btn-primary">${state.playTimer ? cm.pause : cm.play}</button>
            <button id="pf-next" class="btn btn-secondary">${cm.next}</button>
          </div>
          <span class="text-xs font-mono tabular muted">${cm.step} ${res.steps.length ? pf.step + 1 : 0} / ${res.steps.length}</span>
        </div>

        <div class="stack-xs">
          <div class="row-between text-xs">
            <span class="font-bold">${d.digraphStrip}</span>
            <span class="font-mono text-primary font-bold">${escapeHtml(res.output)}</span>
          </div>
          <div class="tile-strip">
            ${res.steps.map((s, i) => `
              <button data-pf-step="${i}" class="char-tile ${i === pf.step ? 'active' : i < pf.step ? 'processed' : ''}">
                ${s.inPair.join('')}→${s.outPair.join('')}
              </button>
            `).join('')}
          </div>
        </div>

        ${cur ? `<div class="subtle-box text-xs"><strong>${cur.inPair.join('')} → ${cur.outPair.join('')}:</strong> ${ruleText}</div>` : ''}
      </section>

      <section class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${d.gridTitle}</h3>
          <div class="row-wrap text-xs muted">
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--primary)"></span>${d.legIn}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-2)"></span>${d.legOut}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--accent-gold)"></span>${d.legKey}</span>
          </div>
        </div>
        <svg viewBox="0 0 ${svgSize} ${svgSize}" style="width:100%;max-width:368px;height:auto;margin:0 auto;display:block;user-select:none;">
          ${overlaySvg}
          ${cellsSvg}
        </svg>
      </section>
    </div>
  `;

  document.getElementById('pf-enc').onclick = () => { stopAutoPlay(); pf.mode = 'encrypt'; renderPlayfair(ws); };
  document.getElementById('pf-dec').onclick = () => { stopAutoPlay(); pf.mode = 'decrypt'; renderPlayfair(ws); };
  document.getElementById('pf-swap').onclick = () => { stopAutoPlay(); pf.text = res.output; pf.mode = pf.mode === 'encrypt' ? 'decrypt' : 'encrypt'; pf.step = 0; renderPlayfair(ws); };
  document.getElementById('pf-input').oninput = e => {
    stopAutoPlay(); pf.text = e.target.value; renderPlayfair(ws);
    const el = document.getElementById('pf-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('pf-key').oninput = e => {
    stopAutoPlay(); pf.key = e.target.value; renderPlayfair(ws);
    const el = document.getElementById('pf-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('pf-prev').onclick = () => { stopAutoPlay(); pf.step = Math.max(0, pf.step - 1); renderPlayfair(ws); };
  document.getElementById('pf-next').onclick = () => { stopAutoPlay(); pf.step = Math.min(Math.max(0, res.steps.length - 1), pf.step + 1); renderPlayfair(ws); };
  document.getElementById('pf-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderPlayfair(ws); return; }
    if (!res.steps.length) return;
    if (pf.step >= res.steps.length - 1) pf.step = 0;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'playfair') { stopAutoPlay(); return; }
      if (pf.step < res.steps.length - 1) { pf.step++; renderPlayfair(ws); }
      else { stopAutoPlay(); renderPlayfair(ws); }
    }, 850);
    renderPlayfair(ws);
  };
  ws.querySelectorAll('[data-pf-step]').forEach(btn => {
    btn.onclick = () => { stopAutoPlay(); pf.step = Number(btn.dataset.pfStep); renderPlayfair(ws); };
  });
}

// ============================================================================
// B. AFFINE CIPHER & ENGLISH FREQUENCY ANALYSIS CRACKER
// ============================================================================

function renderAffine(ws) {
  const af = state.affine;
  const d = t().affine;
  const cm = t().common;
  const res = affineProcess(af.text, af.a, af.b, 'encrypt');
  const freq = analyzeFrequencies(af.freqCipher);
  const crackedPreview = caesarProcess(af.freqCipher, af.freqShift, 'decrypt').output;

  // Bipartite SVG (26 top plain -> 26 bottom cipher)
  const w = 720, h = 164, padX = 20, stepX = (w - padX * 2) / 25;
  const targetCounts = Array(26).fill(0);
  res.map.forEach(y => targetCounts[y]++);

  const linesSvg = res.map.map((y, x) => {
    const x1 = padX + x * stepX, x2 = padX + y * stepX;
    const isCollision = targetCounts[y] > 1;
    const stroke = isCollision ? 'var(--danger)' : 'var(--chart-1)';
    return `<path d="M ${x1.toFixed(1)} 36 C ${x1.toFixed(1)} 88, ${x2.toFixed(1)} 76, ${x2.toFixed(1)} 128" fill="none" stroke="${stroke}" stroke-width="${isCollision ? 1.8 : 1.3}" opacity="${isCollision ? 0.85 : 0.55}" />`;
  }).join('');

  const topChars = [...ALPHABET].map((ch, i) => `<text x="${(padX + i * stepX).toFixed(1)}" y="24" text-anchor="middle" font-size="12" font-weight="700" font-family="ui-monospace, monospace" fill="var(--fg)">${ch}</text>`).join('');
  const botChars = [...ALPHABET].map((ch, i) => {
    const col = targetCounts[i] > 1 ? 'var(--danger)' : (targetCounts[i] === 0 ? 'var(--fg-muted)' : 'var(--chart-2)');
    return `<text x="${(padX + i * stepX).toFixed(1)}" y="148" text-anchor="middle" font-size="12" font-weight="700" font-family="ui-monospace, monospace" fill="${col}" opacity="${targetCounts[i] === 0 ? 0.35 : 1}">${ch}</text>`;
  }).join('');

  const maxPct = Math.max(14, ...Object.values(freq.pct));

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c1">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="seg-group">
            <button id="af-tab-map" class="seg-btn ${af.subtab === 'affine' ? 'active' : ''}">${d.tabAffine}</button>
            <button id="af-tab-freq" class="seg-btn ${af.subtab === 'freq' ? 'active' : ''}">${d.tabFreq}</button>
          </div>
        </div>
      </div>

      ${af.subtab === 'affine' ? `
        <div class="card stack-md">
          <div class="grid-3">
            <div>
              <label for="af-text" class="field-label">${cm.plaintext}</label>
              <input id="af-text" type="text" maxlength="28" value="${escapeHtml(af.text)}" class="input-field font-mono uppercase tracking-wide" />
            </div>
            <div>
              <div class="row-between text-xs" style="margin-bottom:6px;">
                <span class="muted font-bold">${d.paramA}</span>
                <span class="font-mono font-bold tabular">a = ${af.a}</span>
              </div>
              <input id="af-a" type="range" min="1" max="25" value="${af.a}" style="width:100%;" />
            </div>
            <div>
              <div class="row-between text-xs" style="margin-bottom:6px;">
                <span class="muted font-bold">${d.paramB}</span>
                <span class="font-mono font-bold tabular">b = ${af.b}</span>
              </div>
              <input id="af-b" type="range" min="0" max="25" value="${af.b}" style="width:100%;" />
            </div>
          </div>

          <div class="row-between">
            <span class="badge ${res.valid ? 'badge-success' : 'badge-danger'}">
              ${res.valid ? d.validBadge(res.aInv) : d.invalidBadge(res.collisions.length)}
            </span>
            <span class="font-mono text-sm font-bold text-primary">${escapeHtml(res.output)}</span>
          </div>

          <div class="subtle-box stack-xs">
            <div class="text-xs font-bold">${d.mapTitle}</div>
            <div class="matrix-scroll">
              <svg viewBox="0 0 ${w} ${h}" style="min-width:640px;width:100%;height:auto;display:block;user-select:none;">
                ${linesSvg}
                ${topChars}
                ${botChars}
              </svg>
            </div>
          </div>
        </div>
      ` : `
        <div class="card stack-md">
          <div class="grid-2">
            <div>
              <label for="af-freq-in" class="field-label">${d.freqInputLbl}</label>
              <input id="af-freq-in" type="text" maxlength="140" value="${escapeHtml(af.freqCipher)}" class="input-field font-mono uppercase" />
            </div>
            <div class="stack-xs">
              <div class="row-between text-xs">
                <span class="muted font-bold">${d.trialShiftLbl}: <strong class="font-mono text-primary">−${af.freqShift}</strong></span>
                <button id="af-auto-crack" class="btn btn-primary">${d.autoCrackBtn}</button>
              </div>
              <input id="af-freq-shift" type="range" min="0" max="25" value="${af.freqShift}" style="width:100%;" />
            </div>
          </div>

          <div class="subtle-box stack-xs">
            <div class="row-between">
              <span class="text-xs font-bold">${d.freqTitle}</span>
              <div class="row text-xs muted">
                <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--fg-muted);opacity:0.5;"></span>${d.engLeg}</span>
                <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-1)"></span>${d.obsLeg}</span>
              </div>
            </div>
            <div class="matrix-scroll">
              <div class="freq-bars">
                ${[...ALPHABET].map((ch, i) => {
                  const engH = Math.min(100, (ENGLISH_FREQ[ch] / maxPct) * 100);
                  const shiftedChar = ALPHABET[(i + af.freqShift) % 26];
                  const obsH = Math.min(100, (freq.pct[shiftedChar] / maxPct) * 100);
                  return `
                    <div class="freq-col" title="${ch}: Eng ${ENGLISH_FREQ[ch].toFixed(1)}% vs Obs(${shiftedChar}) ${freq.pct[shiftedChar].toFixed(1)}%">
                      <div class="freq-pair">
                        <div class="freq-bar-eng" style="height:${engH.toFixed(1)}%;"></div>
                        <div class="freq-bar-obs" style="height:${obsH.toFixed(1)}%;"></div>
                      </div>
                      <span class="font-mono text-xs muted">${ch}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="subtle-box stack-xs">
            <div class="text-xs muted font-bold">${d.decodedPreview} (Shift −${af.freqShift})</div>
            <div class="font-mono font-bold text-sm text-success" style="word-break:break-word;">${escapeHtml(crackedPreview)}</div>
          </div>
        </div>
      `}
    </div>
  `;

  document.getElementById('af-tab-map').onclick = () => { af.subtab = 'affine'; renderAffine(ws); };
  document.getElementById('af-tab-freq').onclick = () => { af.subtab = 'freq'; renderAffine(ws); };

  if (af.subtab === 'affine') {
    document.getElementById('af-text').oninput = e => {
      af.text = e.target.value; renderAffine(ws);
      const el = document.getElementById('af-text'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
    document.getElementById('af-a').oninput = e => { af.a = Number(e.target.value); renderAffine(ws); };
    document.getElementById('af-b').oninput = e => { af.b = Number(e.target.value); renderAffine(ws); };
  } else {
    document.getElementById('af-freq-in').oninput = e => {
      af.freqCipher = e.target.value; renderAffine(ws);
      const el = document.getElementById('af-freq-in'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
    document.getElementById('af-freq-shift').oninput = e => { af.freqShift = Number(e.target.value); renderAffine(ws); };
    document.getElementById('af-auto-crack').onclick = () => { af.freqShift = freq.bestShift; renderAffine(ws); };
  }
}

// ============================================================================
// C. MORSE TELEGRAPH OSCILLOSCOPE + WEB AUDIO SYNTHESIZER
// ============================================================================

let morseAudioCtx = null;
let morseAudioTimeout = null;

function stopMorseAudio() {
  if (morseAudioTimeout) { clearTimeout(morseAudioTimeout); morseAudioTimeout = null; }
  if (morseAudioCtx) { try { morseAudioCtx.close(); } catch {} morseAudioCtx = null; }
  state.morse.playingAudio = false;
}

function playMorseAudio(timeline, wpm, onDone) {
  stopMorseAudio();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  morseAudioCtx = new AudioCtx();
  state.morse.playingAudio = true;

  const unitSec = 1.2 / Math.max(8, wpm);
  let tCursor = morseAudioCtx.currentTime + 0.04;
  const osc = morseAudioCtx.createOscillator();
  const gain = morseAudioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 660;
  gain.gain.setValueAtTime(0, tCursor);

  for (const seg of timeline) {
    const dur = seg.units * unitSec;
    if (seg.level === 1) {
      gain.gain.setTargetAtTime(0.18, tCursor, 0.004);
      gain.gain.setTargetAtTime(0.0, tCursor + dur - 0.008, 0.004);
    }
    tCursor += dur;
  }

  osc.connect(gain);
  gain.connect(morseAudioCtx.destination);
  osc.start();
  osc.stop(tCursor + 0.05);

  morseAudioTimeout = setTimeout(() => {
    stopMorseAudio();
    if (onDone) onDone();
  }, Math.ceil((tCursor - morseAudioCtx.currentTime + 0.08) * 1000));
}

function renderMorse(ws) {
  const ms = state.morse;
  const d = t().morse;
  const enc = morseEncode(ms.text);

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c5">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="row-wrap">
            <button id="ms-audio" class="btn ${ms.playingAudio ? 'btn-secondary' : 'btn-primary'}">${ms.playingAudio ? d.stopAudio : d.playAudio}</button>
            <button id="ms-to-enigma" class="btn btn-secondary">${d.sendEnigma}</button>
          </div>
        </div>

        <div class="grid-rf-controls">
          <div>
            <label for="ms-input" class="field-label">${d.inputLabel}</label>
            <input id="ms-input" type="text" maxlength="24" value="${escapeHtml(ms.text)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;">
              <span class="muted font-bold">${d.speedLbl}</span>
              <span class="font-mono font-bold tabular">${ms.wpm} WPM</span>
            </div>
            <input id="ms-wpm" type="range" min="10" max="30" value="${ms.wpm}" style="width:100%;" />
          </div>
          <div class="subtle-box" style="padding:8px 10px;">
            <div class="text-xs muted">${d.codeLabel}</div>
            <div class="font-mono font-bold text-sm text-primary" style="word-break:break-word;">${escapeHtml(enc.codeString || '—')}</div>
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${d.scopeTitle}</h3>
          <div class="row-wrap text-xs muted">
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-1)"></span>${d.legendDot}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--accent-gold)"></span>${d.legendDash}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--border)"></span>${d.legendGap}</span>
          </div>
        </div>

        <div class="canvas-frame">
          <canvas id="morse-canvas"></canvas>
        </div>

        <div class="tile-strip">
          ${enc.items.map(it => `
            <div class="char-tile" style="cursor:default;flex-direction:column;height:48px;min-width:52px;gap:2px;">
              <span>${it.isSpace ? '␣' : escapeHtml(it.char)}</span>
              <span class="text-xs text-primary">${escapeHtml(it.code)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  // Draw High-DPI Oscilloscope Waveform
  const canvas = document.getElementById('morse-canvas');
  const ctx = setupHiDPICanvas(canvas, 960, 170);
  const C = getThemeColors();
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, 960, 170);

  // Subtle horizontal reference lines
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  [36, 130].forEach(y => { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(940, y); ctx.stroke(); });
  ctx.setLineDash([]);

  const units = Math.max(1, enc.totalUnits);
  const scaleX = 910 / units;
  let x = 24;

  // Fill pulse blocks & crisp square-wave trace
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x, 130);
  for (const seg of enc.timeline) {
    const w = seg.units * scaleX;
    const y = seg.level === 1 ? 36 : 130;
    if (seg.level === 1) {
      ctx.fillStyle = seg.kind === 'dash' ? 'rgba(232, 188, 82, 0.22)' : 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(x, 36, w, 94);
    }
    ctx.lineTo(x, y);
    ctx.lineTo(x + w, y);
    x += w;
  }
  ctx.lineTo(x, 130);
  ctx.strokeStyle = C.primary;
  ctx.stroke();

  // Labels on left
  ctx.fillStyle = C.muted;
  ctx.font = '11px ui-monospace, monospace';
  ctx.fillText('ON', 4, 40);
  ctx.fillText('OFF', 2, 134);

  document.getElementById('ms-input').oninput = e => {
    stopMorseAudio(); ms.text = e.target.value; renderMorse(ws);
    const el = document.getElementById('ms-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('ms-wpm').oninput = e => { ms.wpm = Number(e.target.value); renderMorse(ws); };
  document.getElementById('ms-audio').onclick = () => {
    if (ms.playingAudio) { stopMorseAudio(); renderMorse(ws); }
    else {
      playMorseAudio(enc.timeline, ms.wpm, () => { if (state.activeAlgo === 'morse') renderMorse(ws); });
      renderMorse(ws);
    }
  };
  document.getElementById('ms-to-enigma').onclick = () => {
    stopMorseAudio();
    state.enigma.text = ms.text.replace(/[^A-Za-z ]/g, '').trim() || 'HELLO ENIGMA';
    state.enigma.step = 0;
    state.activeAlgo = 'enigma';
    state.activeCat = 'all';
    renderNav();
    renderWorkspace();
  };
}

// ============================================================================
// D. ONE-TIME PAD (VERNAM CIPHER — PERFECT SECRECY DUAL-KEY PROOF)
// ============================================================================

function renderOTP(ws) {
  const ot = state.otp;
  const d = t().otp;
  const res = otpProcess(ot.pt, ot.key, ot.decoy);

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c3">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <button id="otp-rand" class="btn btn-primary">${d.randKeyBtn}</button>
        </div>

        <div class="grid-3">
          <div>
            <label for="otp-pt" class="field-label">${d.ptLabel}</label>
            <input id="otp-pt" type="text" maxlength="10" value="${escapeHtml(ot.pt)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <label for="otp-key" class="field-label">${d.keyLabel}</label>
            <input id="otp-key" type="text" maxlength="10" value="${escapeHtml(ot.key)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <label for="otp-decoy" class="field-label">${d.decoyLabel}</label>
            <input id="otp-decoy" type="text" maxlength="10" value="${escapeHtml(ot.decoy)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <h3 class="section-h3">${d.proofTitle}</h3>

        <div class="subtle-box" style="text-align:center;">
          <div class="text-xs muted">${d.cipherHexLbl}</div>
          <div class="font-mono font-bold text-lg text-primary tracking-wide" style="margin-top:4px;">
            ${res.cipherBytes.map(b => toHex(b)).join(' ')}
            <span class="muted text-xs" style="margin-left:8px;">(Mod-26: ${res.alphaCipher})</span>
          </div>
        </div>

        <div class="grid-2">
          <div class="badge-c2 stack-sm" style="padding:14px;border-radius:12px;">
            <div class="text-xs font-bold">${d.realPath}</div>
            <div class="font-mono text-xs">Key K₁: <strong>${res.key}</strong> (${res.keyBytes.map(b => toHex(b)).join(' ')})</div>
            <div class="font-mono font-bold text-xl">C ⊕ K₁ = "${res.verifyOriginal}"</div>
          </div>
          <div class="badge-c4 stack-sm" style="padding:14px;border-radius:12px;">
            <div class="text-xs font-bold">${d.decoyPath}</div>
            <div class="font-mono text-xs">Key K₂: <strong>${res.alphaForgedKey}</strong> (${res.forgedKeyBytes.map(b => toHex(b)).join(' ')})</div>
            <div class="font-mono font-bold text-xl">C ⊕ K₂ = "${res.verifyDecoy}"</div>
          </div>
        </div>

        <div class="subtle-box stack-xs">
          <div class="text-xs font-bold">${d.bitStreamTitle}</div>
          <div class="matrix-scroll">
            <table class="compare-table" style="min-width:540px;">
              <thead>
                <tr><th>Char</th><th>Plaintext (8-bit)</th><th>⊕ Key K₁</th><th>= Ciphertext</th><th>⊕ Forged K₂</th><th>= Decoy</th></tr>
              </thead>
              <tbody>
                ${res.ptBytes.map((pb, i) => `
                  <tr class="font-mono text-xs">
                    <td class="font-bold">${res.pt[i]}</td>
                    <td>${toBin(pb)}</td>
                    <td class="text-c2">${toBin(res.keyBytes[i])}</td>
                    <td class="text-primary font-bold">${toBin(res.cipherBytes[i])}</td>
                    <td class="text-c4">${toBin(res.forgedKeyBytes[i])}</td>
                    <td class="font-bold">${res.verifyDecoy[i]}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="subtle-box text-xs muted">
          ${d.whyUnbreakable.replace('{pt}', res.verifyOriginal).replace('{decoy}', res.verifyDecoy)}
        </div>
      </div>
    </div>
  `;

  document.getElementById('otp-rand').onclick = () => {
    const len = Math.max(4, res.pt.length);
    let k = '';
    for (let i = 0; i < len; i++) k += ALPHABET[Math.floor(Math.random() * 26)];
    ot.key = k;
    renderOTP(ws);
  };
  document.getElementById('otp-pt').oninput = e => {
    ot.pt = e.target.value; renderOTP(ws);
    const el = document.getElementById('otp-pt'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('otp-key').oninput = e => {
    ot.key = e.target.value; renderOTP(ws);
    const el = document.getElementById('otp-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('otp-decoy').oninput = e => {
    ot.decoy = e.target.value; renderOTP(ws);
    const el = document.getElementById('otp-decoy'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
}

// ============================================================================
// E. FEISTEL NETWORK / DES LADDER CIRCUIT (SVG)
// ============================================================================

function renderFeistel(ws) {
  const fs = state.feistel;
  const d = t().feistel;
  const cm = t().common;
  const res = feistelRun(fs.left, fs.right, fs.key, fs.rounds, fs.mode);

  const rowH = 92, topPad = 48, svgW = 680, svgH = topPad + res.trace.length * rowH + 64;
  const lx = 140, rx = 540, fx = 340;

  let ladderSvg = `
    <rect x="${lx - 54}" y="10" width="108" height="30" rx="8" fill="var(--surface-subtle)" stroke="var(--chart-1)" stroke-width="1.5" />
    <text x="${lx}" y="25" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" font-family="ui-monospace, monospace" fill="var(--fg)">L₀ = 0x${toHex(res.L0, 4)}</text>
    <rect x="${rx - 54}" y="10" width="108" height="30" rx="8" fill="var(--surface-subtle)" stroke="var(--chart-2)" stroke-width="1.5" />
    <text x="${rx}" y="25" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" font-family="ui-monospace, monospace" fill="var(--fg)">R₀ = 0x${toHex(res.R0, 4)}</text>
  `;

  res.trace.forEach((tr, i) => {
    const y0 = topPad + i * rowH;
    const yMid = y0 + 34;
    const y1 = y0 + rowH;
    ladderSvg += `
      <!-- Straight rails down to mid -->
      <line x1="${lx}" y1="${y0}" x2="${lx}" y2="${yMid}" stroke="var(--chart-1)" stroke-width="2.5" />
      <line x1="${rx}" y1="${y0}" x2="${rx}" y2="${yMid}" stroke="var(--chart-2)" stroke-width="2.5" />
      <!-- Tap from R to F-box to XOR -->
      <line x1="${rx}" y1="${yMid}" x2="${fx + 62}" y2="${yMid}" stroke="var(--chart-3)" stroke-width="2.5" class="signal-animate" />
      <line x1="${fx - 62}" y1="${yMid}" x2="${lx + 15}" y2="${yMid}" stroke="var(--chart-3)" stroke-width="2.5" class="signal-animate" />
      <!-- F(R, K) Box -->
      <rect x="${fx - 62}" y="${yMid - 18}" width="124" height="36" rx="9" fill="var(--surface)" stroke="var(--chart-3)" stroke-width="1.8" />
      <text x="${fx}" y="${yMid - 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--chart-3)">F(R, K${tr.keyIdx}=0x${toHex(tr.K, 4)})</text>
      <text x="${fx}" y="${yMid + 11}" text-anchor="middle" font-size="11" font-family="ui-monospace, monospace" fill="var(--fg)">= 0x${toHex(tr.fOut, 4)}</text>
      <!-- XOR Circle -->
      <circle cx="${lx}" cy="${yMid}" r="14" fill="var(--surface)" stroke="var(--primary)" stroke-width="2" />
      <text x="${lx}" y="${yMid + 1}" text-anchor="middle" dominant-baseline="central" font-size="16" font-weight="800" fill="var(--primary)">⊕</text>
      <!-- Crossover swap lines -->
      <path d="M ${lx} ${yMid + 14} C ${lx} ${y1 - 16}, ${rx} ${yMid + 22}, ${rx} ${y1}" fill="none" stroke="var(--primary)" stroke-width="2.2" />
      <path d="M ${rx} ${yMid} C ${rx} ${y1 - 16}, ${lx} ${yMid + 22}, ${lx} ${y1}" fill="none" stroke="var(--chart-2)" stroke-width="2.2" />
      <!-- Round tag -->
      <text x="16" y="${yMid + 4}" font-size="12" font-weight="700" fill="var(--fg-muted)">R${tr.round}</text>
      <!-- Resulting half badges -->
      <text x="${lx - 14}" y="${y1 - 4}" text-anchor="end" font-size="11" font-family="ui-monospace, monospace" fill="var(--fg-muted)">0x${toHex(tr.nextL, 4)}</text>
      <text x="${rx + 14}" y="${y1 - 4}" text-anchor="start" font-size="11" font-family="ui-monospace, monospace" fill="var(--fg-muted)">0x${toHex(tr.nextR, 4)}</text>
    `;
  });

  const yEnd = topPad + res.trace.length * rowH;
  ladderSvg += `
    <rect x="${lx - 58}" y="${yEnd + 10}" width="116" height="32" rx="8" fill="var(--primary)" />
    <text x="${lx}" y="${yEnd + 26}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" font-family="ui-monospace, monospace" fill="var(--primary-fg)">Out L = 0x${toHex(res.outL, 4)}</text>
    <rect x="${rx - 58}" y="${yEnd + 10}" width="116" height="32" rx="8" fill="var(--chart-2)" />
    <text x="${rx}" y="${yEnd + 26}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" font-family="ui-monospace, monospace" fill="var(--primary-fg)">Out R = 0x${toHex(res.outR, 4)}</text>
  `;

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c2">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="row-wrap">
            <div class="seg-group">
              <button id="fe-enc" class="seg-btn ${fs.mode === 'encrypt' ? 'active' : ''}">${cm.encrypt}</button>
              <button id="fe-dec" class="seg-btn ${fs.mode === 'decrypt' ? 'active' : ''}">${cm.decrypt}</button>
            </div>
            <button id="fe-swap" class="btn btn-primary">${d.swapDecrypt}</button>
          </div>
        </div>

        <div class="grid-4">
          <div>
            <label for="fe-l" class="field-label">${d.leftLbl}</label>
            <input id="fe-l" type="text" maxlength="4" value="${escapeHtml(fs.left)}" class="input-field font-mono uppercase" />
          </div>
          <div>
            <label for="fe-r" class="field-label">${d.rightLbl}</label>
            <input id="fe-r" type="text" maxlength="4" value="${escapeHtml(fs.right)}" class="input-field font-mono uppercase" />
          </div>
          <div>
            <label for="fe-k" class="field-label">${d.keyLbl}</label>
            <input id="fe-k" type="text" maxlength="4" value="${escapeHtml(fs.key)}" class="input-field font-mono uppercase" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;">
              <span class="muted font-bold">${d.roundsLbl}</span>
              <span class="font-mono font-bold tabular">${fs.rounds}</span>
            </div>
            <input id="fe-rounds" type="range" min="2" max="6" value="${fs.rounds}" style="width:100%;" />
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <h3 class="section-h3">${d.ladderTitle}</h3>
        <div class="matrix-scroll">
          <svg viewBox="0 0 ${svgW} ${svgH}" style="min-width:580px;max-width:720px;width:100%;height:auto;margin:0 auto;display:block;user-select:none;">
            ${ladderSvg}
          </svg>
        </div>
        <div class="subtle-box text-xs">${d.insight}</div>
      </div>
    </div>
  `;

  document.getElementById('fe-enc').onclick = () => { fs.mode = 'encrypt'; renderFeistel(ws); };
  document.getElementById('fe-dec').onclick = () => { fs.mode = 'decrypt'; renderFeistel(ws); };
  document.getElementById('fe-swap').onclick = () => {
    fs.left = toHex(res.outL, 4);
    fs.right = toHex(res.outR, 4);
    fs.mode = fs.mode === 'encrypt' ? 'decrypt' : 'encrypt';
    renderFeistel(ws);
  };
  ['fe-l', 'fe-r', 'fe-k'].forEach((id, idx) => {
    const prop = ['left', 'right', 'key'][idx];
    document.getElementById(id).oninput = e => {
      fs[prop] = e.target.value.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
      renderFeistel(ws);
      const el = document.getElementById(id); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
  });
  document.getElementById('fe-rounds').oninput = e => { fs.rounds = Number(e.target.value); renderFeistel(ws); };
}

// ============================================================================
// F. AES MODES OF OPERATION — ECB vs CBC vs CTR (LIVE PIXEL PENGUIN LAB)
// ============================================================================

function generateTestBitmapRGB(patternName) {
  // 64x64 RGB (64*64*3 = 12288 bytes, exact multiple of 16!)
  const W = 64, H = 64;
  const rgb = new Uint8Array(W * H * 3);
  const setPx = (x, y, r, g, b) => {
    const off = (y * W + x) * 3;
    rgb[off] = r; rgb[off + 1] = g; rgb[off + 2] = b;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (patternName === 'penguin') {
        // Crisp iconic Tux-like penguin on solid sky background so ECB pattern leakage is dramatic!
        let r = 232, g = 240, b = 250; // light background
        const dx = (x - 32) / 18, dy = (y - 38) / 21;
        const headDx = (x - 32) / 13, headDy = (y - 17) / 12;
        if (dx * dx + dy * dy <= 1.0 || headDx * headDx + headDy * headDy <= 1.0) {
          r = 22; g = 28; b = 42; // dark body
        }
        // White belly
        const bdx = (x - 32) / 11, bdy = (y - 40) / 15;
        if (bdx * bdx + bdy * bdy <= 1.0) { r = 248; g = 250; b = 252; }
        // Eyes
        if (Math.hypot(x - 27, y - 15) <= 2.6 || Math.hypot(x - 37, y - 15) <= 2.6) { r = 255; g = 255; b = 255; }
        if (Math.hypot(x - 27, y - 15) <= 1.2 || Math.hypot(x - 37, y - 15) <= 1.2) { r = 15; g = 23; b = 42; }
        // Golden beak
        if (y >= 18 && y <= 23 && Math.abs(x - 32) <= (24 - y)) { r = 245; g = 166; b = 35; }
        // Feet
        if (y >= 56 && y <= 60 && ((x >= 20 && x <= 29) || (x >= 35 && x <= 44))) { r = 245; g = 166; b = 35; }
        setPx(x, y, r, g, b);
      } else if (patternName === 'shield') {
        let r = 20, g = 30, b = 48;
        const inShield = y >= 8 && y <= 56 && Math.abs(x - 32) <= (y < 34 ? 20 : Math.max(0, 20 - (y - 34) * 0.92));
        if (inShield) { r = 56; g = 189; b = 248; }
        const inInner = y >= 13 && y <= 50 && Math.abs(x - 32) <= (y < 33 ? 15 : Math.max(0, 15 - (y - 33) * 0.92));
        if (inInner) { r = 15; g = 23; b = 42; }
        // Keyhole inside shield
        if (Math.hypot(x - 32, y - 26) <= 5.2 || (y >= 29 && y <= 41 && Math.abs(x - 32) <= 2.6 + (y - 29) * 0.18)) {
          r = 232; g = 188; b = 82;
        }
        setPx(x, y, r, g, b);
      } else {
        // Checkerboard Emblem
        const cx = Math.floor(x / 16), cy = Math.floor(y / 16);
        if ((cx + cy) % 2 === 0) setPx(x, y, 240, 245, 252);
        else setPx(x, y, 25, 38, 62);
        if (Math.hypot(x - 32, y - 32) < 16) setPx(x, y, 56, 189, 248);
        if (Math.hypot(x - 32, y - 32) < 8) setPx(x, y, 232, 188, 82);
      }
    }
  }
  return rgb;
}

function drawRGBToCanvas(canvasId, rgbBytes) {
  const c = document.getElementById(canvasId);
  if (!c) return;
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(64, 64);
  for (let i = 0, p = 0; i < rgbBytes.length; i += 3, p += 4) {
    img.data[p] = rgbBytes[i];
    img.data[p + 1] = rgbBytes[i + 1];
    img.data[p + 2] = rgbBytes[i + 2];
    img.data[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function renderModes(ws) {
  const md = state.modes;
  const d = t().modes;
  const keyBytes = aesTextTo16Bytes(md.key);
  const origRGB = generateTestBitmapRGB(md.pattern);
  const ecbRGB = aesEncryptBuffer(origRGB, keyBytes, 'ecb', md.iv);
  const cbcRGB = aesEncryptBuffer(origRGB, keyBytes, 'cbc', md.iv);
  const ctrRGB = aesEncryptBuffer(origRGB, keyBytes, 'ctr', md.iv);

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div>
          <span class="badge badge-success">${d.badge}</span>
          <h2 class="section-h2">${d.title}</h2>
          <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
        </div>

        <div class="grid-3">
          <div>
            <label class="field-label">${d.patternLbl}</label>
            <div class="seg-group" style="width:100%;">
              ${['penguin', 'shield', 'checker'].map(pk => `
                <button data-md-pat="${pk}" class="seg-btn ${md.pattern === pk ? 'active' : ''}" style="flex:1;">${d.patterns[pk]}</button>
              `).join('')}
            </div>
          </div>
          <div>
            <label for="md-key" class="field-label">${d.keyLbl}</label>
            <input id="md-key" type="text" maxlength="16" value="${escapeHtml(md.key)}" class="input-field font-mono" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;">
              <span class="muted font-bold">${d.ivLbl}</span>
              <span class="font-mono font-bold tabular">0x${toHex(md.iv)}</span>
            </div>
            <input id="md-iv" type="range" min="0" max="255" value="${md.iv}" style="width:100%;" />
          </div>
        </div>
      </div>

      <div class="grid-2-mobile-4">
        <div class="card stack-xs" style="text-align:center;">
          <div class="font-bold text-sm">${d.origTitle}</div>
          <canvas id="mode-orig" class="pixel-canvas"></canvas>
          <div class="text-xs muted">${d.origSub}</div>
        </div>
        <div class="card stack-xs" style="text-align:center;border-color:color-mix(in srgb, var(--danger) 55%, var(--border));">
          <div class="font-bold text-sm text-danger">${d.ecbTitle}</div>
          <canvas id="mode-ecb" class="pixel-canvas"></canvas>
          <div class="text-xs muted">${d.ecbSub}</div>
        </div>
        <div class="card stack-xs" style="text-align:center;">
          <div class="font-bold text-sm text-success">${d.cbcTitle}</div>
          <canvas id="mode-cbc" class="pixel-canvas"></canvas>
          <div class="text-xs muted">${d.cbcSub}</div>
        </div>
        <div class="card stack-xs" style="text-align:center;">
          <div class="font-bold text-sm text-primary">${d.ctrTitle}</div>
          <canvas id="mode-ctr" class="pixel-canvas"></canvas>
          <div class="text-xs muted">${d.ctrSub}</div>
        </div>
      </div>

      <div class="card stack-xs">
        <h3 class="section-h3">${d.diagramTitle}</h3>
        <div class="text-xs muted">${d.diagramExplain}</div>
      </div>
    </div>
  `;

  drawRGBToCanvas('mode-orig', origRGB);
  drawRGBToCanvas('mode-ecb', ecbRGB);
  drawRGBToCanvas('mode-cbc', cbcRGB);
  drawRGBToCanvas('mode-ctr', ctrRGB);

  ws.querySelectorAll('[data-md-pat]').forEach(btn => {
    btn.onclick = () => { md.pattern = btn.dataset.mdPat; renderModes(ws); };
  });
  document.getElementById('md-key').oninput = e => {
    md.key = e.target.value; renderModes(ws);
    const el = document.getElementById('md-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('md-iv').oninput = e => { md.iv = Number(e.target.value); renderModes(ws); };
}

// ============================================================================
// G. CHACHA20 (RFC 8439 ARX 4x4 32-BIT MATRIX)
// ============================================================================

function renderChaCha(ws) {
  const cc = state.chacha;
  const d = t().chacha;
  const cm = t().common;
  const enc = new TextEncoder();
  const raw = Array.from(enc.encode(cc.key || 'CHACHA20'));
  const key32 = Array.from({ length: 32 }, (_, i) => raw[i] || i);
  const trace = chacha20Trace(key32, cc.counter);
  const snap = trace.snapshots[cc.step];

  // Lane coloring per cell (0..15)
  const laneOf = (idx, kind) => {
    const r = Math.floor(idx / 4), c = idx % 4;
    if (kind === 'col') return c;
    if (kind === 'diag') return mod(c - r, 4);
    return -1;
  };

  const roleLabels = [
    'const "expa"', 'const "nd 3"', 'const "2-by"', 'const "te k"',
    'key[0]', 'key[1]', 'key[2]', 'key[3]',
    'key[4]', 'key[5]', 'key[6]', 'key[7]',
    'counter', 'nonce[0]', 'nonce[1]', 'nonce[2]'
  ];

  const stepHeadline = snap.kind === 'init' ? d.stepInit
    : snap.kind === 'col' ? d.stepCol(snap.step)
    : snap.kind === 'diag' ? d.stepDiag(snap.step)
    : d.stepFinal;

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div>
          <span class="badge badge-success">${d.badge}</span>
          <h2 class="section-h2">${d.title}</h2>
          <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
        </div>

        <div class="grid-rf-controls">
          <div>
            <label for="cc-key" class="field-label">${d.keyLbl}</label>
            <input id="cc-key" type="text" maxlength="32" value="${escapeHtml(cc.key)}" class="input-field font-mono" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;">
              <span class="muted font-bold">${d.counterLbl}</span>
              <span class="font-mono font-bold tabular">${cc.counter}</span>
            </div>
            <input id="cc-ctr" type="range" min="0" max="20" value="${cc.counter}" style="width:100%;" />
          </div>
          <div class="row" style="justify-content:flex-end;">
            <button id="cc-prev" class="btn btn-secondary">◀</button>
            <button id="cc-play" class="btn btn-primary">${state.playTimer ? cm.pause : cm.play}</button>
            <button id="cc-next" class="btn btn-secondary">▶</button>
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${stepHeadline}</h3>
          <span class="font-mono text-xs muted tabular">${cc.step} / 21</span>
        </div>

        <input id="cc-step" type="range" min="0" max="21" value="${cc.step}" style="width:100%;" />

        <div class="chacha-grid">
          ${snap.state.map((word, idx) => {
            const lane = laneOf(idx, snap.kind);
            const laneCls = lane >= 0 ? `cc-lane-${lane}` : '';
            return `
              <div class="aes-cell ${laneCls}" style="cursor:default;padding:10px 6px;">
                <span class="text-xs muted" style="font-size:11px;">${roleLabels[idx]}</span>
                <span class="font-mono font-bold text-sm tabular" style="margin-top:2px;">${toHex(word, 8)}</span>
              </div>
            `;
          }).join('')}
        </div>

        <div class="subtle-box stack-xs">
          <div class="text-xs font-bold">${d.arxTitle}</div>
          <div class="font-mono text-xs text-primary">
            a += b; d ⊕= a; d ⋘= 16 &nbsp;│&nbsp; c += d; b ⊕= c; b ⋘= 12 &nbsp;│&nbsp; a += b; d ⊕= a; d ⋘= 8 &nbsp;│&nbsp; c += d; b ⊕= c; b ⋘= 7
          </div>
          <div class="text-xs muted">${d.arxNote}</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('cc-key').oninput = e => {
    stopAutoPlay(); cc.key = e.target.value; renderChaCha(ws);
    const el = document.getElementById('cc-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('cc-ctr').oninput = e => { stopAutoPlay(); cc.counter = Number(e.target.value); renderChaCha(ws); };
  document.getElementById('cc-step').oninput = e => { stopAutoPlay(); cc.step = Number(e.target.value); renderChaCha(ws); };
  document.getElementById('cc-prev').onclick = () => { stopAutoPlay(); cc.step = Math.max(0, cc.step - 1); renderChaCha(ws); };
  document.getElementById('cc-next').onclick = () => { stopAutoPlay(); cc.step = Math.min(21, cc.step + 1); renderChaCha(ws); };
  document.getElementById('cc-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderChaCha(ws); return; }
    if (cc.step >= 21) cc.step = 0;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'chacha') { stopAutoPlay(); return; }
      if (cc.step < 21) { cc.step++; renderChaCha(ws); }
      else { stopAutoPlay(); renderChaCha(ws); }
    }, 360);
    renderChaCha(ws);
  };
}

// ============================================================================
// H. SHA-256 (FIPS 180-4) 64-ROUND AVALANCHE & MERKLE INTEGRITY TREE
// ============================================================================

function renderSHA256(ws) {
  const sh = state.sha256;
  const d = t().sha256;
  const traceA = sha256Trace(sh.textA);
  const traceB = sha256Trace(sh.textB);

  let diffBits = 0;
  for (let i = 0; i < 256; i++) if (traceA.bits[i] !== traceB.bits[i]) diffBits++;
  const pct = (diffBits / 256 * 100).toFixed(1);
  const roundData = traceA.rounds[Math.min(sh.round, traceA.rounds.length - 1)];
  const regNames = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  // Merkle tree check against baseline
  const baseTree = buildMerkleTree(sh.merkleBaseline);
  const curTree = buildMerkleTree(sh.merkleLeaves);
  const rootMatch = curTree.root === baseTree.root;

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c4">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="seg-group">
            <button id="sh-tab-av" class="seg-btn ${sh.subtab === 'avalanche' ? 'active' : ''}">${d.modeAvalanche}</button>
            <button id="sh-tab-mk" class="seg-btn ${sh.subtab === 'merkle' ? 'active' : ''}">${d.modeMerkle}</button>
          </div>
        </div>
      </div>

      ${sh.subtab === 'avalanche' ? `
        <div class="card stack-md">
          <div class="grid-2">
            <div>
              <label for="sh-a" class="field-label">${d.inALbl}</label>
              <input id="sh-a" type="text" value="${escapeHtml(sh.textA)}" class="input-field font-mono" />
              <div class="font-mono text-xs text-primary" style="margin-top:6px;word-break:break-all;">${traceA.hex}</div>
            </div>
            <div>
              <label for="sh-b" class="field-label">${d.inBLbl}</label>
              <input id="sh-b" type="text" value="${escapeHtml(sh.textB)}" class="input-field font-mono" />
              <div class="font-mono text-xs text-c4" style="margin-top:6px;word-break:break-all;">${traceB.hex}</div>
            </div>
          </div>

          <div class="grid-2">
            <div class="subtle-box stack-xs" style="text-align:center;">
              <div class="text-xs font-bold">${d.bmpATitle}</div>
              <div class="bit-matrix">
                ${[...traceA.bits].map(b => `<div class="bit-dot ${b === '1' ? 'bit-1' : 'bit-0'}"></div>`).join('')}
              </div>
            </div>
            <div class="subtle-box stack-xs" style="text-align:center;">
              <div class="text-xs font-bold">${d.bmpBTitle}</div>
              <div class="bit-matrix">
                ${[...traceB.bits].map((b, i) => `<div class="bit-dot ${b !== traceA.bits[i] ? 'bit-diff' : (b === '1' ? 'bit-1' : 'bit-0')}"></div>`).join('')}
              </div>
            </div>
          </div>

          <div class="subtle-box stack-xs">
            <div class="row-between text-xs">
              <span>${d.diffStat(diffBits, pct)}</span>
              <span class="font-mono muted">Ideal ≈ 50.0% (128 bits)</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
          </div>

          <div class="divider-top stack-sm">
            <div class="row-between text-xs">
              <span class="font-bold">${d.regsTitle} — ${d.roundLbl}: <strong class="font-mono text-primary">Round ${roundData.round} / 64</strong></span>
              <span class="font-mono muted">K[${Math.max(0, roundData.round - 1)}] = 0x${toHex(roundData.K, 8)}</span>
            </div>
            <input id="sh-round" type="range" min="0" max="64" value="${sh.round}" style="width:100%;" />
            <div class="grid-2-mobile-4">
              ${roundData.regs.map((val, idx) => `
                <div class="subtle-box row-between" style="padding:8px 10px;">
                  <span class="font-mono font-bold text-primary">${regNames[idx]}</span>
                  <span class="font-mono text-xs tabular">${toHex(val, 8)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      ` : `
        <div class="card stack-md">
          <div class="row-between">
            <h3 class="section-h3">${d.merkleTitle}</h3>
            <button id="mk-reset" class="btn btn-secondary">${d.merkleReset}</button>
          </div>

          <div class="badge ${rootMatch ? 'badge-success' : 'badge-danger'}" style="padding:10px 14px;border-radius:10px;">
            ${rootMatch ? d.merkleValid : d.merkleTampered}
          </div>

          <div class="swipe-hint">${t().swipeHint}</div>
          <!-- Merkle SVG Tree -->
          <div class="matrix-scroll">
            <svg viewBox="0 0 760 250" style="min-width:640px;width:100%;height:auto;display:block;user-select:none;">
              <!-- Edges -->
              <line x1="380" y1="54" x2="200" y2="112" stroke="${curTree.mid[0] !== baseTree.mid[0] ? 'var(--danger)' : 'var(--chart-2)'}" stroke-width="2.5" />
              <line x1="380" y1="54" x2="560" y2="112" stroke="${curTree.mid[1] !== baseTree.mid[1] ? 'var(--danger)' : 'var(--chart-2)'}" stroke-width="2.5" />
              <line x1="200" y1="152" x2="105" y2="196" stroke="${curTree.leafHashes[0] !== baseTree.leafHashes[0] ? 'var(--danger)' : 'var(--chart-2)'}" stroke-width="2.5" />
              <line x1="200" y1="152" x2="295" y2="196" stroke="${curTree.leafHashes[1] !== baseTree.leafHashes[1] ? 'var(--danger)' : 'var(--chart-2)'}" stroke-width="2.5" />
              <line x1="560" y1="152" x2="465" y2="196" stroke="${curTree.leafHashes[2] !== baseTree.leafHashes[2] ? 'var(--danger)' : 'var(--chart-2)'}" stroke-width="2.5" />
              <line x1="560" y1="152" x2="655" y2="196" stroke="${curTree.leafHashes[3] !== baseTree.leafHashes[3] ? 'var(--danger)' : 'var(--chart-2)'}" stroke-width="2.5" />

              <!-- Root Node -->
              <rect x="240" y="10" width="280" height="44" rx="10" fill="var(--surface-subtle)" stroke="${rootMatch ? 'var(--success)' : 'var(--danger)'}" stroke-width="2.2" />
              <text x="380" y="26" text-anchor="middle" font-size="11.5" font-weight="700" fill="${rootMatch ? 'var(--success)' : 'var(--danger)'}">MERKLE ROOT</text>
              <text x="380" y="43" text-anchor="middle" font-size="12" font-family="ui-monospace, monospace" fill="var(--fg)">${curTree.root.slice(0, 20)}…</text>

              <!-- Mid Nodes -->
              ${[0, 1].map(mIdx => {
                const cx = mIdx === 0 ? 200 : 560;
                const bad = curTree.mid[mIdx] !== baseTree.mid[mIdx];
                return `
                  <rect x="${cx - 110}" y="112" width="220" height="40" rx="9" fill="var(--surface-subtle)" stroke="${bad ? 'var(--danger)' : 'var(--chart-1)'}" stroke-width="2" />
                  <text x="${cx}" y="127" text-anchor="middle" font-size="11" font-weight="700" fill="${bad ? 'var(--danger)' : 'var(--chart-1)'}">H(${mIdx * 2} + ${mIdx * 2 + 1})</text>
                  <text x="${cx}" y="143" text-anchor="middle" font-size="11.5" font-family="ui-monospace, monospace" fill="var(--fg)">${curTree.mid[mIdx].slice(0, 16)}…</text>
                `;
              }).join('')}

              <!-- Leaf Hash Nodes -->
              ${[0, 1, 2, 3].map(lIdx => {
                const cx = [105, 295, 465, 655][lIdx];
                const bad = curTree.leafHashes[lIdx] !== baseTree.leafHashes[lIdx];
                return `
                  <rect x="${cx - 78}" y="196" width="156" height="40" rx="9" fill="var(--surface-subtle)" stroke="${bad ? 'var(--danger)' : 'var(--border)'}" stroke-width="${bad ? 2.2 : 1.5}" />
                  <text x="${cx}" y="211" text-anchor="middle" font-size="11" font-weight="700" fill="${bad ? 'var(--danger)' : 'var(--fg-muted)'}">H(Block ${lIdx + 1})</text>
                  <text x="${cx}" y="227" text-anchor="middle" font-size="11" font-family="ui-monospace, monospace" fill="var(--fg)">${curTree.leafHashes[lIdx].slice(0, 12)}…</text>
                `;
              }).join('')}
            </svg>
          </div>

          <!-- Editable Leaf Inputs -->
          <div class="grid-4">
            ${sh.merkleLeaves.map((tx, i) => `
              <div>
                <label for="mk-leaf-${i}" class="field-label">Block ${i + 1}</label>
                <input id="mk-leaf-${i}" data-mk-leaf="${i}" type="text" value="${escapeHtml(tx)}" class="input-field font-mono text-xs" />
              </div>
            `).join('')}
          </div>
        </div>
      `}
    </div>
  `;

  document.getElementById('sh-tab-av').onclick = () => { sh.subtab = 'avalanche'; renderSHA256(ws); };
  document.getElementById('sh-tab-mk').onclick = () => { sh.subtab = 'merkle'; renderSHA256(ws); };

  if (sh.subtab === 'avalanche') {
    document.getElementById('sh-a').oninput = e => {
      sh.textA = e.target.value; renderSHA256(ws);
      const el = document.getElementById('sh-a'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
    document.getElementById('sh-b').oninput = e => {
      sh.textB = e.target.value; renderSHA256(ws);
      const el = document.getElementById('sh-b'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
    document.getElementById('sh-round').oninput = e => { sh.round = Number(e.target.value); renderSHA256(ws); };
  } else {
    document.getElementById('mk-reset').onclick = () => { sh.merkleLeaves = [...sh.merkleBaseline]; renderSHA256(ws); };
    ws.querySelectorAll('[data-mk-leaf]').forEach(inp => {
      inp.oninput = e => {
        const idx = Number(inp.dataset.mkLeaf);
        sh.merkleLeaves[idx] = e.target.value;
        renderSHA256(ws);
        const el = document.getElementById(`mk-leaf-${idx}`);
        el.focus(); el.setSelectionRange(el.value.length, el.value.length);
      };
    });
  }
}

// ============================================================================
// I. ELLIPTIC CURVE CRYPTOGRAPHY (ECC — HIGH-DPI INTERACTIVE CURVE CANVAS)
// ============================================================================

function renderECC(ws) {
  const ec = state.ecc;
  const d = t().ecc;
  const a = ec.a, b = ec.b;

  // Ensure G.x yields a valid point on y^2 = x^3 + ax + b
  let gx = ec.gx;
  let rhs = gx * gx * gx + a * gx + b;
  if (rhs < 0.08) { gx = 1.2; rhs = gx * gx * gx + a * gx + b; }
  const G = { x: gx, y: Math.sqrt(Math.max(0.05, rhs)) };
  const trail = eccRealScalarTrail(G, ec.k, a);
  const lastStep = trail[trail.length - 1];

  const finitePts = eccFinitePoints(2, 3, 29);

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c4">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="seg-group">
            <button id="ec-real" class="seg-btn ${ec.mode === 'real' ? 'active' : ''}">${d.modeReal}</button>
            <button id="ec-fin" class="seg-btn ${ec.mode === 'finite' ? 'active' : ''}">${d.modeFinite}</button>
          </div>
        </div>

        ${ec.mode === 'real' ? `
          <div class="grid-4">
            <div>
              <div class="row-between text-xs" style="margin-bottom:5px;"><span class="muted font-bold">${d.paramA}</span><span class="font-mono font-bold tabular">a = ${a}</span></div>
              <input id="ec-a" type="range" min="-3" max="2" step="0.5" value="${a}" style="width:100%;" />
            </div>
            <div>
              <div class="row-between text-xs" style="margin-bottom:5px;"><span class="muted font-bold">${d.paramB}</span><span class="font-mono font-bold tabular">b = ${b}</span></div>
              <input id="ec-b" type="range" min="1" max="5" step="0.5" value="${b}" style="width:100%;" />
            </div>
            <div>
              <div class="row-between text-xs" style="margin-bottom:5px;"><span class="muted font-bold">${d.baseX}</span><span class="font-mono font-bold tabular">${gx.toFixed(1)}</span></div>
              <input id="ec-gx" type="range" min="-1.2" max="2.2" step="0.1" value="${gx}" style="width:100%;" />
            </div>
            <div>
              <div class="row-between text-xs" style="margin-bottom:5px;"><span class="muted font-bold">${d.scalarK}</span><span class="font-mono font-bold text-primary tabular">k = ${ec.k}</span></div>
              <input id="ec-k" type="range" min="2" max="8" value="${ec.k}" style="width:100%;" />
            </div>
          </div>
        ` : ''}
      </div>

      <div class="card stack-md">
        <div class="row-between text-xs">
          <span class="font-mono font-bold text-sm">
            ${ec.mode === 'real' ? `y² = x³ ${a >= 0 ? '+' : '−'} ${Math.abs(a)}x + ${b}` : 'y² ≡ x³ + 2x + 3 (mod 29)'}
          </span>
          <span class="font-mono text-primary font-bold">
            ${ec.mode === 'real' ? `${lastStep.k}·G = (${lastStep.pt.x.toFixed(2)}, ${lastStep.pt.y.toFixed(2)})` : `|E(𝔽₂₉)| = ${finitePts.length} pts`}
          </span>
        </div>

        <div class="canvas-frame">
          <canvas id="ecc-canvas"></canvas>
        </div>

        <div class="subtle-box text-xs">
          ${ec.mode === 'real' ? d.realExplain(lastStep.k, lastStep.pt) : d.finiteExplain(29, finitePts.length)}
        </div>
      </div>
    </div>
  `;

  // Draw High-DPI ECC Canvas
  const canvas = document.getElementById('ecc-canvas');
  const ctx = setupHiDPICanvas(canvas, 860, 400);
  const C = getThemeColors();
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, 860, 400);

  if (ec.mode === 'real') {
    const xMin = -3.8, xMax = 6.2, yMin = -5.8, yMax = 5.8;
    const tx = x => ((x - xMin) / (xMax - xMin)) * 860;
    const ty = y => 400 - ((y - yMin) / (yMax - yMin)) * 400;

    // Axes
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, ty(0)); ctx.lineTo(860, ty(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx(0), 0); ctx.lineTo(tx(0), 400); ctx.stroke();

    // Plot smooth curve y = ±sqrt(x^3 + ax + b)
    for (const sign of [1, -1]) {
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= 860; px += 1.5) {
        const x = xMin + (px / 860) * (xMax - xMin);
        const val = x * x * x + a * x + b;
        if (val >= 0) {
          const y = sign * Math.sqrt(val);
          if (!started) { ctx.moveTo(px, ty(y)); started = true; }
          else ctx.lineTo(px, ty(y));
        } else { started = false; }
      }
      ctx.strokeStyle = C.primary;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // Draw trail chords & reflection lines
    for (let i = 1; i < trail.length; i++) {
      const step = trail[i];
      const isLast = i === trail.length - 1;
      // Secant/tangent chord through from, G, and reflect point
      ctx.strokeStyle = isLast ? C.gold : 'rgba(148, 165, 191, 0.35)';
      ctx.lineWidth = isLast ? 2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(tx(step.from.x), ty(step.from.y));
      ctx.lineTo(tx(step.reflect.x), ty(step.reflect.y));
      ctx.stroke();

      // Vertical reflection dashed line (reflect -> pt)
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isLast ? C.c4 : 'rgba(251, 113, 133, 0.35)';
      ctx.beginPath();
      ctx.moveTo(tx(step.reflect.x), ty(step.reflect.y));
      ctx.lineTo(tx(step.pt.x), ty(step.pt.y));
      ctx.stroke();
      ctx.setLineDash([]);

      if (isLast) {
        ctx.fillStyle = C.c4;
        ctx.beginPath(); ctx.arc(tx(step.reflect.x), ty(step.reflect.y), 5.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Plot all points 1G .. kG
    trail.forEach((step, idx) => {
      const isG = idx === 0, isFinal = idx === trail.length - 1;
      const cx = tx(step.pt.x), cy = ty(step.pt.y);
      ctx.fillStyle = isG ? C.c2 : (isFinal ? C.gold : C.c1);
      ctx.beginPath(); ctx.arc(cx, cy, isFinal || isG ? 7.5 : 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.fg;
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.fillText(isG ? 'G' : `${step.k}G`, cx + 10, cy - 6);
    });
  } else {
    // Finite Field F_29 Grid
    const p = 29, pad = 42;
    const cellW = (860 - pad * 2) / (p - 1);
    const cellH = (400 - pad * 2) / (p - 1);
    const tx = x => pad + x * cellW;
    const ty = y => 400 - pad - y * cellH;

    // Symmetry midline y = p/2
    ctx.strokeStyle = C.border;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pad, ty(p / 2)); ctx.lineTo(860 - pad, ty(p / 2)); ctx.stroke();
    ctx.setLineDash([]);

    // All valid discrete points
    finitePts.forEach(pt => {
      ctx.fillStyle = C.c1;
      ctx.beginPath(); ctx.arc(tx(pt.x), ty(pt.y), 4.5, 0, Math.PI * 2); ctx.fill();
    });

    // Trace first 6 multiples of G = finitePts[2]
    const Gf = finitePts[2];
    let cur = Gf;
    const seq = [cur];
    for (let i = 0; i < 6; i++) {
      cur = eccFiniteAdd(cur, Gf, 2, p);
      if (!cur) break;
      seq.push(cur);
    }
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    seq.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(tx(pt.x), ty(pt.y));
      else ctx.lineTo(tx(pt.x), ty(pt.y));
    });
    ctx.stroke();

    seq.forEach((pt, idx) => {
      ctx.fillStyle = idx === 0 ? C.c2 : C.gold;
      ctx.beginPath(); ctx.arc(tx(pt.x), ty(pt.y), 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.fg;
      ctx.font = 'bold 11.5px ui-monospace, monospace';
      ctx.fillText(`${idx + 1}G`, tx(pt.x) + 9, ty(pt.y) - 5);
    });
  }

  document.getElementById('ec-real').onclick = () => { ec.mode = 'real'; renderECC(ws); };
  document.getElementById('ec-fin').onclick = () => { ec.mode = 'finite'; renderECC(ws); };
  if (ec.mode === 'real') {
    document.getElementById('ec-a').oninput = e => { ec.a = Number(e.target.value); renderECC(ws); };
    document.getElementById('ec-b').oninput = e => { ec.b = Number(e.target.value); renderECC(ws); };
    document.getElementById('ec-gx').oninput = e => { ec.gx = Number(e.target.value); renderECC(ws); };
    document.getElementById('ec-k').oninput = e => { ec.k = Number(e.target.value); renderECC(ws); };
  }
}

// ============================================================================
// J. POST-QUANTUM LATTICE (LWE / ML-KEM 2D GEOMETRY CANVAS)
// ============================================================================

function renderLWE(ws) {
  const lw = state.lwe;
  const d = t().lwe;
  const goodB1 = [2.0, 0.25], goodB2 = [0.2, 2.0];
  const res = lweEvaluate(goodB1, goodB2, [1, 1], [lw.errX, lw.errY], lw.shear);

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c5">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="seg-group">
            <button id="lw-good" class="seg-btn ${lw.view === 'good' ? 'active' : ''}">${d.basisToggleGood}</button>
            <button id="lw-bad" class="seg-btn ${lw.view === 'bad' ? 'active' : ''}">${d.basisToggleBad}</button>
            <button id="lw-both" class="seg-btn ${lw.view === 'both' ? 'active' : ''}">${d.basisToggleBoth}</button>
          </div>
        </div>

        <div class="grid-3">
          <div>
            <div class="row-between text-xs" style="margin-bottom:5px;"><span class="muted font-bold">${d.errX}</span><span class="font-mono font-bold tabular">${lw.errX.toFixed(2)}</span></div>
            <input id="lw-ex" type="range" min="-0.85" max="0.85" step="0.05" value="${lw.errX}" style="width:100%;" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:5px;"><span class="muted font-bold">${d.errY}</span><span class="font-mono font-bold tabular">${lw.errY.toFixed(2)}</span></div>
            <input id="lw-ey" type="range" min="-0.85" max="0.85" step="0.05" value="${lw.errY}" style="width:100%;" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:5px;"><span class="muted font-bold">${d.shearLbl}</span><span class="font-mono font-bold tabular">×${lw.shear}</span></div>
            <input id="lw-shear" type="range" min="1" max="4" step="1" value="${lw.shear}" style="width:100%;" />
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <div class="grid-2">
          <div class="badge ${res.goodDecode.success ? 'badge-success' : 'badge-warning'}" style="padding:9px 12px;border-radius:9px;">
            ${res.goodDecode.success ? d.goodOk : d.goodFail}
          </div>
          <div class="badge ${res.badDecode.success ? 'badge-warning' : 'badge-danger'}" style="padding:9px 12px;border-radius:9px;">
            ${res.badDecode.success ? d.badLucky : d.badFail}
          </div>
        </div>

        <div class="canvas-frame">
          <canvas id="lwe-canvas"></canvas>
        </div>

        <div class="subtle-box text-xs">${d.explain}</div>
      </div>
    </div>
  `;

  // Draw 2D Lattice Canvas
  const canvas = document.getElementById('lwe-canvas');
  const ctx = setupHiDPICanvas(canvas, 860, 400);
  const C = getThemeColors();
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, 860, 400);

  const scale = 46;
  const ox = 290, oy = 270;
  const tx = x => ox + x * scale;
  const ty = y => oy - y * scale;

  const drawArrow = (x1, y1, x2, y2, color, width = 2.6, dashed = false) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const hl = 9;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Draw fundamental parallelograms around snapped points
  if (lw.view === 'good' || lw.view === 'both') {
    const [sx, sy] = res.goodDecode.snap;
    const [b1x, b1y] = res.goodB1, [b2x, b2y] = res.goodB2;
    ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
    ctx.strokeStyle = C.c2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx(sx - 0.5 * b1x - 0.5 * b2x), ty(sy - 0.5 * b1y - 0.5 * b2y));
    ctx.lineTo(tx(sx + 0.5 * b1x - 0.5 * b2x), ty(sy + 0.5 * b1y - 0.5 * b2y));
    ctx.lineTo(tx(sx + 0.5 * b1x + 0.5 * b2x), ty(sy + 0.5 * b1y + 0.5 * b2y));
    ctx.lineTo(tx(sx - 0.5 * b1x + 0.5 * b2x), ty(sy - 0.5 * b1y + 0.5 * b2y));
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  if (lw.view === 'bad' || lw.view === 'both') {
    const [sx, sy] = res.badDecode.snap;
    const [b1x, b1y] = res.badB1, [b2x, b2y] = res.badB2;
    ctx.fillStyle = 'rgba(251, 113, 133, 0.12)';
    ctx.strokeStyle = C.c4;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(tx(sx - 0.5 * b1x - 0.5 * b2x), ty(sy - 0.5 * b1y - 0.5 * b2y));
    ctx.lineTo(tx(sx + 0.5 * b1x - 0.5 * b2x), ty(sy + 0.5 * b1y - 0.5 * b2y));
    ctx.lineTo(tx(sx + 0.5 * b1x + 0.5 * b2x), ty(sy + 0.5 * b1y + 0.5 * b2y));
    ctx.lineTo(tx(sx - 0.5 * b1x + 0.5 * b2x), ty(sy - 0.5 * b1y + 0.5 * b2y));
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Draw all lattice dots generated by goodB1, goodB2
  for (let i = -6; i <= 8; i++) {
    for (let j = -5; j <= 6; j++) {
      const px = i * goodB1[0] + j * goodB2[0];
      const py = i * goodB1[1] + j * goodB2[1];
      const cx = tx(px), cy = ty(py);
      if (cx < -10 || cx > 870 || cy < -10 || cy > 410) continue;
      ctx.fillStyle = (i === 0 && j === 0) ? C.fg : 'rgba(148, 165, 191, 0.55)';
      ctx.beginPath(); ctx.arc(cx, cy, (i === 0 && j === 0) ? 5 : 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Basis vectors from origin
  if (lw.view === 'good' || lw.view === 'both') {
    drawArrow(tx(0), ty(0), tx(res.goodB1[0]), ty(res.goodB1[1]), C.c2, 2.8);
    drawArrow(tx(0), ty(0), tx(res.goodB2[0]), ty(res.goodB2[1]), C.c2, 2.8);
  }
  if (lw.view === 'bad' || lw.view === 'both') {
    drawArrow(tx(0), ty(0), tx(res.badB1[0]), ty(res.badB1[1]), C.c4, 2.2, true);
    drawArrow(tx(0), ty(0), tx(res.badB2[0]), ty(res.badB2[1]), C.c4, 2.2, true);
  }

  // Secret point v, noise vector e, noisy target t = v + e
  const [vx, vy] = res.latticePt;
  const [nx, ny] = res.noisyPt;
  ctx.fillStyle = C.c2;
  ctx.beginPath(); ctx.arc(tx(vx), ty(vy), 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.fg;
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.fillText('Secret v', tx(vx) + 11, ty(vy) - 7);

  drawArrow(tx(vx), ty(vy), tx(nx), ty(ny), C.gold, 2.5);
  ctx.fillStyle = C.gold;
  ctx.beginPath(); ctx.arc(tx(nx), ty(ny), 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillText('Ciphertext t = v + e', tx(nx) + 11, ty(ny) + 4);

  // Snap arrows from noisy t to Bad Basis wrong guess
  if ((lw.view === 'bad' || lw.view === 'both') && !res.badDecode.success) {
    const [bx, by] = res.badDecode.snap;
    drawArrow(tx(nx), ty(ny), tx(bx), ty(by), C.c4, 2.2, true);
    ctx.fillStyle = C.c4;
    ctx.beginPath(); ctx.arc(tx(bx), ty(by), 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillText('Bad Basis Guess ✗', tx(bx) + 10, ty(by) + 14);
  }

  document.getElementById('lw-good').onclick = () => { lw.view = 'good'; renderLWE(ws); };
  document.getElementById('lw-bad').onclick = () => { lw.view = 'bad'; renderLWE(ws); };
  document.getElementById('lw-both').onclick = () => { lw.view = 'both'; renderLWE(ws); };
  document.getElementById('lw-ex').oninput = e => { lw.errX = Number(e.target.value); renderLWE(ws); };
  document.getElementById('lw-ey').oninput = e => { lw.errY = Number(e.target.value); renderLWE(ws); };
  document.getElementById('lw-shear').oninput = e => { lw.shear = Number(e.target.value); renderLWE(ws); };
}
