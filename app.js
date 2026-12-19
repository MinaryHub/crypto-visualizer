'use strict';

// ============================================================================
// UNIFIED 17-ALGORITHM CONTROLLER + ENHANCED ORIGINAL 7 VISUALIZERS
// ============================================================================

const APP_VERSION = 'v2.1.1';

const DH_PRESETS = [
  { p: 23, g: 5, textbook: true },
  { p: 47, g: 5 },
  { p: 97, g: 5 },
  { p: 107, g: 2 }
];
const RSA_PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];

const params = new URLSearchParams(window.location.search);
const savedLang = (() => { try { return localStorage.getItem('cryptolab-lang'); } catch { return null; } })();
const savedTheme = (() => { try { return localStorage.getItem('cryptolab-theme'); } catch { return null; } })();

const VALID_ALGOS = ALGO_META.map(a => a.id);

const state = {
  lang: params.get('lang') === 'ko' ? 'ko' : (params.get('lang') === 'en' ? 'en' : (savedLang === 'ko' ? 'ko' : 'en')),
  theme: params.get('theme') === 'light' ? 'light' : (params.get('theme') === 'dark' ? 'dark' : (savedTheme === 'light' ? 'light' : 'dark')),
  activeCat: 'all',
  activeAlgo: VALID_ALGOS.includes(params.get('algo')) ? params.get('algo') : 'caesar',
  drawerOpen: params.get('drawer') === '1',
  playTimer: null,
  caesar: { text: 'HELLO ROME', shift: 3, mode: 'encrypt', step: 0, showBrute: params.get('brute') === '1' },
  vigenere: { text: 'ATTACK AT DAWN', key: 'LEMON', mode: 'encrypt', step: 0 },
  railfence: { text: 'WE ARE DISCOVERED', rails: 3, mode: 'encrypt', step: 17 },
  playfair: { text: 'HIDE THE GOLD IN THE TREE STUMP', key: 'PLAYFAIR EXAMPLE', mode: 'encrypt', step: 0 },
  affine: {
    subtab: params.get('subtab') === 'freq' ? 'freq' : 'affine',
    text: 'AFFINE CIPHER',
    a: 5,
    b: 8,
    freqCipher: 'WKH TXLFN EURZQ IRA MXPSV RYHU WKH ODCB GRJ DQG HQFUBSWHG VHFUHWV DUH UHYHDOHG EB IUHTXHQFB DQDOBVLV',
    freqShift: 0
  },
  morse: { text: 'SOS ENIGMA 1941', wpm: 18, playingAudio: false },
  otp: { pt: 'ATTACK', key: 'XMCKLZ', decoy: 'DEFEND' },
  enigma: { text: 'HELLO ENIGMA', initPos: [0, 0, 0], plugboard: 'AB CD EF', step: 0 },
  feistel: { left: 'CAFE', right: 'BABE', key: '1337', rounds: 4, mode: 'encrypt' },
  aes: {
    text: 'CRYPTO VISUALIZE',
    key: 'SECRET KEY 12345',
    stageIdx: params.get('avalanche') === '1' ? 6 : 2,
    selectedCell: { r: 1, c: 2 },
    avalancheMode: params.get('avalanche') === '1',
    flipByteIdx: 0,
    flipBitIdx: 0
  },
  modes: { pattern: 'penguin', key: 'MINARYHUB AES128', iv: 0x5A },
  chacha: { key: 'MINARYHUB CHACHA20 STREAM KEY!!', counter: 1, step: 1 },
  sha256: {
    subtab: params.get('subtab') === 'merkle' ? 'merkle' : 'avalanche',
    textA: 'Hello Cryptography!',
    textB: 'Hello Cryptography?',
    round: 16,
    merkleBaseline: ['Alice -> Bob: 10 BTC', 'Carol -> Dave: 4 BTC', 'Eve -> Frank: 2 BTC', 'Grace -> Heidi: 8 BTC'],
    merkleLeaves: ['Alice -> Bob: 10 BTC', 'Carol -> Dave: 4 BTC', 'Eve -> Frank: 2 BTC', 'Grace -> Heidi: 8 BTC']
  },
  dh: { presetIdx: 0, aliceSecret: 6, bobSecret: 15, stage: 4 },
  rsa: { p: 17, q: 19, e: 5, text: 'CRYPTO', selectedIdx: 0 },
  ecc: { mode: params.get('subtab') === 'finite' ? 'finite' : 'real', a: -2, b: 3, gx: -0.9, k: 5 },
  lwe: { view: 'both', errX: 0.45, errY: -0.35, shear: 3 }
};

function t() {
  return I18N[state.lang];
}

function stopAutoPlay() {
  if (state.playTimer) { clearInterval(state.playTimer); state.playTimer = null; }
  if (typeof stopMorseAudio === 'function') stopMorseAudio();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function applyTheme() {
  document.documentElement.classList.toggle('light', state.theme === 'light');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', state.theme === 'light' ? '#f4f7fb' : '#0b1120');
  const btn = document.getElementById('btn-theme');
  if (btn) btn.textContent = state.theme === 'light' ? t().themeDark : t().themeLight;
}

function renderChrome() {
  const dict = t();
  document.documentElement.lang = state.lang;
  document.title = `${dict.pageTitle} (${APP_VERSION})`;
  document.getElementById('hdr-eyebrow').textContent = dict.eyebrow;
  document.getElementById('hdr-title').textContent = dict.appTitle;
  document.getElementById('hdr-version').textContent = APP_VERSION;
  document.getElementById('hdr-compare-label').textContent = dict.compareBtn;
  document.getElementById('footer-note').textContent = dict.footerNote;
  document.getElementById('footer-ver').textContent = `Cryptography Visualizer Lab ${APP_VERSION} · MinaryHub`;
  document.getElementById('modal-title').textContent = dict.modalTitle;
  document.getElementById('modal-sub').textContent = dict.modalSub;
  document.getElementById('modal-ver').textContent = APP_VERSION;
  document.getElementById('btn-close-compare').textContent = dict.closeBtn;
  document.getElementById('drawer-title').textContent = dict.drawerTitle;
  document.getElementById('drawer-ver').textContent = APP_VERSION;
  document.getElementById('btn-close-drawer').textContent = dict.closeBtn;
  document.getElementById('lang-en').classList.toggle('active', state.lang === 'en');
  document.getElementById('lang-ko').classList.toggle('active', state.lang === 'ko');
  applyTheme();
  renderCompareTable();
}

function renderCompareTable() {
  const dict = t();
  document.getElementById('modal-table-wrap').innerHTML = `
    <div class="compare-table-desktop">
      <table class="compare-table">
        <thead><tr>${dict.modalCols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
        <tbody>
          ${dict.compareRows.map(row => `
            <tr>
              <td class="font-bold">${row[0]}</td>
              <td class="font-mono tabular muted text-xs">${row[1]}</td>
              <td><span class="badge ${row[2]}">${row[3]}</span></td>
              <td class="text-xs">${row[4]}</td>
              <td class="text-xs muted">${row[5]}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    <div class="compare-cards-mobile">
      ${dict.compareRows.map(row => `
        <div class="subtle-box stack-xs">
          <div class="row-between">
            <span class="font-bold text-sm">${row[0]}</span>
            <div class="row" style="gap:5px;">
              <span class="era-tag">${row[1]}</span>
              <span class="badge ${row[2]}">${row[3]}</span>
            </div>
          </div>
          <div class="text-xs">${row[4]}</div>
          <div class="text-xs muted">${row[5]}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function setDrawerOpen(open) {
  state.drawerOpen = open;
  const drawer = document.getElementById('mobile-drawer');
  const openBtn = document.getElementById('mob-open-drawer');
  if (drawer) drawer.classList.toggle('hidden', !open);
  if (openBtn) openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function renderMobileDrawer() {
  const dict = t();
  const body = document.getElementById('drawer-body');
  const groups = dict.categories.filter(c => c.id !== 'all');
  body.innerHTML = groups.map(grp => {
    const items = ALGO_META.filter(a => a.cat === grp.id);
    return `
      <div>
        <div class="drawer-group-title">${grp.label} (${items.length})</div>
        <div class="drawer-list">
          ${items.map(a => `
            <button data-drawer-algo="${a.id}" class="drawer-item ${state.activeAlgo === a.id ? 'active' : ''}">
              <span class="era-tag">${a.era}</span>
              <span class="drawer-item-name">${dict.tabNames[a.id]}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  body.querySelectorAll('[data-drawer-algo]').forEach(btn => {
    btn.onclick = () => {
      stopAutoPlay();
      state.activeAlgo = btn.dataset.drawerAlgo;
      state.activeCat = 'all';
      setDrawerOpen(false);
      renderNav();
      renderWorkspace();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
}

function renderNav() {
  const dict = t();
  // Mobile sticky bar sync
  const curIdx = Math.max(0, ALGO_META.findIndex(a => a.id === state.activeAlgo));
  const curMeta = ALGO_META[curIdx] || ALGO_META[0];
  document.getElementById('mob-cur-era').textContent = curMeta.era;
  document.getElementById('mob-cur-name').textContent = dict.tabNames[curMeta.id];
  document.getElementById('mob-cur-pos').textContent = `${curIdx + 1}/${ALGO_META.length}`;
  renderMobileDrawer();

  // Desktop category filter + tabs
  const catBar = document.getElementById('cat-bar');
  catBar.innerHTML = dict.categories.map(cat => {
    const count = cat.id === 'all' ? ALGO_META.length : ALGO_META.filter(a => a.cat === cat.id).length;
    return `
      <button data-cat="${cat.id}" class="cat-pill ${state.activeCat === cat.id ? 'active' : ''}">
        <span>${cat.label}</span>
        <span class="cat-count">${count}</span>
      </button>
    `;
  }).join('');

  catBar.querySelectorAll('[data-cat]').forEach(btn => {
    btn.onclick = () => {
      stopAutoPlay();
      state.activeCat = btn.dataset.cat;
      const visible = state.activeCat === 'all' ? ALGO_META : ALGO_META.filter(a => a.cat === state.activeCat);
      if (!visible.some(a => a.id === state.activeAlgo) && visible.length) {
        state.activeAlgo = visible[0].id;
      }
      renderNav();
      renderWorkspace();
    };
  });

  const visibleAlgos = state.activeCat === 'all' ? ALGO_META : ALGO_META.filter(a => a.cat === state.activeCat);
  const tabWrap = document.getElementById('algo-tabs');
  tabWrap.innerHTML = visibleAlgos.map(a => `
    <button data-algo="${a.id}" class="algo-tab ${state.activeAlgo === a.id ? 'active' : ''}">
      <span class="era-tag">${a.era}</span>
      <span>${dict.tabNames[a.id]}</span>
    </button>
  `).join('');

  tabWrap.querySelectorAll('button[data-algo]').forEach(btn => {
    btn.onclick = () => {
      stopAutoPlay();
      state.activeAlgo = btn.dataset.algo;
      renderNav();
      renderWorkspace();
    };
  });
}

function renderWorkspace() {
  const ws = document.getElementById('workspace');
  switch (state.activeAlgo) {
    case 'caesar': renderCaesar(ws); break;
    case 'vigenere': renderVigenere(ws); break;
    case 'railfence': renderRailFence(ws); break;
    case 'playfair': renderPlayfair(ws); break;
    case 'affine': renderAffine(ws); break;
    case 'morse': renderMorse(ws); break;
    case 'otp': renderOTP(ws); break;
    case 'enigma': renderEnigma(ws); break;
    case 'feistel': renderFeistel(ws); break;
    case 'aes': renderAES(ws); break;
    case 'modes': renderModes(ws); break;
    case 'chacha': renderChaCha(ws); break;
    case 'sha256': renderSHA256(ws); break;
    case 'dh': renderDiffieHellman(ws); break;
    case 'rsa': renderRSA(ws); break;
    case 'ecc': renderECC(ws); break;
    case 'lwe': renderLWE(ws); break;
  }
}

// ============================================================================
// ENHANCED ORIGINAL 7 VISUALIZERS
// ============================================================================

function renderCaesar(ws) {
  const cs = state.caesar;
  const d = t().caesar;
  const cm = t().common;
  const { output, steps } = caesarProcess(cs.text, cs.shift, cs.mode);
  if (cs.step >= steps.length) cs.step = Math.max(0, steps.length - 1);
  const cur = steps[cs.step] || null;
  const effectiveShift = cs.mode === 'encrypt' ? cs.shift : mod(-cs.shift, 26);

  const cx = 210, cy = 210, outerR = 178, innerR = 128;
  const outerLabels = [...ALPHABET].map((ch, i) => {
    const ang = (i * 360 / 26 - 90) * Math.PI / 180;
    const x = cx + outerR * Math.cos(ang);
    const y = cy + outerR * Math.sin(ang);
    const isActive = cur && cur.isAlpha && cur.inIdx === i;
    return `
      <g style="cursor:pointer" data-wheel-pick="${ch}">
        ${isActive ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="color-mix(in srgb, var(--primary) 22%, transparent)" />` : ''}
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isActive ? 15 : 12}" fill="${isActive ? 'var(--primary)' : 'transparent'}" />
        <text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
          font-size="13" font-weight="${isActive ? '800' : '600'}"
          fill="${isActive ? 'var(--primary-fg)' : 'var(--fg)'}">${ch}</text>
      </g>
    `;
  }).join('');

  const rotDeg = -effectiveShift * (360 / 26);
  const innerLabels = [...ALPHABET].map((ch, j) => {
    const ang = (j * 360 / 26 - 90) * Math.PI / 180;
    const x = cx + innerR * Math.cos(ang);
    const y = cy + innerR * Math.sin(ang);
    const isActive = cur && cur.isAlpha && cur.outIdx === j;
    return `
      <g>
        ${isActive ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="19" fill="color-mix(in srgb, var(--chart-2) 22%, transparent)" />` : ''}
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isActive ? 14 : 11}" fill="${isActive ? 'var(--chart-2)' : 'transparent'}" />
        <text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
          transform="rotate(${(-rotDeg).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})"
          font-size="12" font-weight="${isActive ? '800' : '600'}"
          fill="${isActive ? 'var(--primary-fg)' : 'var(--fg-muted)'}">${ch}</text>
      </g>
    `;
  }).join('');

  // Enhanced visual: sweeping shift arc on center hub + radial pointer
  let pointerSvg = '';
  if (cur && cur.isAlpha) {
    const ang = (cur.inIdx * 360 / 26 - 90) * Math.PI / 180;
    const x1 = cx + (outerR - 16) * Math.cos(ang), y1 = cy + (outerR - 16) * Math.sin(ang);
    const x2 = cx + (innerR + 15) * Math.cos(ang), y2 = cy + (innerR + 15) * Math.sin(ang);
    pointerSvg = `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--primary)" stroke-width="3.2" stroke-linecap="round" />`;
  }

  let shiftArcSvg = '';
  if (cs.shift > 0) {
    const arcR = 104;
    const sweepDeg = cs.shift * (360 / 26);
    const startAng = -90 * Math.PI / 180;
    const endAng = ((cs.mode === 'encrypt' ? sweepDeg : -sweepDeg) - 90) * Math.PI / 180;
    const sx = cx + arcR * Math.cos(startAng), sy = cy + arcR * Math.sin(startAng);
    const ex = cx + arcR * Math.cos(endAng), ey = cy + arcR * Math.sin(endAng);
    const largeArc = sweepDeg > 180 ? 1 : 0;
    const sweepFlag = cs.mode === 'encrypt' ? 1 : 0;
    shiftArcSvg = `<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${arcR} ${arcR} 0 ${largeArc} ${sweepFlag} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="var(--accent-gold)" stroke-width="3" stroke-linecap="round" opacity="0.85" />`;
  }

  const ticks = Array.from({ length: 26 }, (_, i) => {
    const ang = ((i + 0.5) * 360 / 26 - 90) * Math.PI / 180;
    return `<line x1="${(cx + 156 * Math.cos(ang)).toFixed(1)}" y1="${(cy + 156 * Math.sin(ang)).toFixed(1)}" x2="${(cx + 196 * Math.cos(ang)).toFixed(1)}" y2="${(cy + 196 * Math.sin(ang)).toFixed(1)}" stroke="var(--border-subtle)" stroke-width="1" />`;
  }).join('');

  const explanation = cur
    ? (cur.isAlpha ? d.explainAlpha(cur, cs.mode, cs.shift) : d.explainNonAlpha(escapeHtml(cur.inChar)))
    : d.explainEmpty;

  ws.innerHTML = `
    <div class="grid-split-12 view-enter">
      <section class="stack-md">
        <div class="card stack-md">
          <div>
            <span class="badge badge-c1">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="seg-group" style="width:100%;">
            <button id="cs-enc" class="seg-btn ${cs.mode === 'encrypt' ? 'active' : ''}" style="flex:1;">${cm.encrypt}</button>
            <button id="cs-dec" class="seg-btn ${cs.mode === 'decrypt' ? 'active' : ''}" style="flex:1;">${cm.decrypt}</button>
          </div>
          <div>
            <div class="row-between" style="margin-bottom:4px;">
              <label for="cs-input" class="field-label" style="margin:0;">${cs.mode === 'encrypt' ? cm.plaintext : cm.ciphertext}</label>
              <button id="cs-swap" class="link-btn">${cm.swapToInput}</button>
            </div>
            <input id="cs-input" type="text" maxlength="28" value="${escapeHtml(cs.text)}" placeholder="${d.placeholder}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div class="stack-sm">
            <div class="row-between text-xs">
              <span class="muted font-bold">${d.shiftLabel}</span>
              <span class="font-mono font-bold text-sm tabular">${cs.mode === 'encrypt' ? '+' : '−'}${cs.shift} (A → ${ALPHABET[effectiveShift]})</span>
            </div>
            <div class="row">
              <button id="cs-minus" class="btn btn-secondary btn-icon-sq">−</button>
              <input id="cs-shift" type="range" min="0" max="25" value="${cs.shift}" style="flex:1;" />
              <button id="cs-plus" class="btn btn-secondary btn-icon-sq">+</button>
            </div>
          </div>
          <div class="row-between divider-top">
            <div class="row">
              <button id="cs-prev" class="btn btn-secondary">${cm.prev}</button>
              <button id="cs-play" class="btn btn-primary">${state.playTimer ? cm.pause : cm.play}</button>
              <button id="cs-next" class="btn btn-secondary">${cm.next}</button>
            </div>
            <span class="text-xs font-mono tabular muted">${cm.step} ${steps.length ? cs.step + 1 : 0} / ${steps.length}</span>
          </div>
        </div>
        <div class="card stack-sm">
          <div class="row-between text-xs">
            <span class="font-bold">${d.traceTitle}</span>
            <span class="font-mono muted">${cm.result}: <strong style="color:var(--fg)">${escapeHtml(output)}</strong></span>
          </div>
          <div class="row-wrap text-xs muted" style="gap:10px;">
            <span class="row" style="gap:4px;"><span class="legend-dot" style="background:var(--fg)"></span>${cm.input}</span>
            <span class="row" style="gap:4px;"><span class="legend-dot" style="background:var(--chart-2)"></span>${cm.output}</span>
          </div>
          <div class="trace-grid" role="list" aria-label="${d.traceTitle}">
            ${steps.map((st, idx) => `
              <button data-cs-step="${idx}" role="listitem" class="trace-pair ${idx === cs.step ? 'active' : idx < cs.step ? 'processed' : ''}" title="${cm.input}: ${escapeHtml(st.inChar)} → ${cm.output}: ${escapeHtml(st.outChar)}">
                <span class="trace-in">${st.inChar === ' ' ? '␣' : escapeHtml(st.inChar)}</span>
                <span class="trace-sep" aria-hidden="true">↓</span>
                <span class="trace-out">${st.outChar === ' ' ? '␣' : escapeHtml(st.outChar)}</span>
              </button>
            `).join('')}
          </div>
          <div class="subtle-box text-xs">${explanation}</div>
        </div>
      </section>

      <section class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${d.wheelTitle}</h3>
          <div class="row text-xs muted">
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--primary)"></span>${d.outerLegend}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-2)"></span>${d.innerLegend}</span>
          </div>
        </div>
        <div class="wheel-wrap">
          <svg viewBox="0 0 420 420" class="wheel-svg">
            <circle cx="${cx}" cy="${cy}" r="199" fill="var(--surface-subtle)" stroke="var(--accent-gold)" stroke-opacity="0.45" stroke-width="1.6" />
            <circle cx="${cx}" cy="${cy}" r="156" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5" />
            ${ticks}
            ${outerLabels}
            <circle cx="${cx}" cy="${cy}" r="146" fill="color-mix(in srgb, var(--chart-2) 7%, var(--bg))" stroke="var(--border)" stroke-width="1.5" />
            <g class="wheel-inner-group" style="transform: rotate(${rotDeg.toFixed(3)}deg);">${innerLabels}</g>
            ${shiftArcSvg}
            <circle cx="${cx}" cy="${cy}" r="96" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5" />
            ${pointerSvg}
            <text x="${cx}" y="${cy - 18}" text-anchor="middle" font-size="12" fill="var(--fg-muted)">${cs.mode === 'encrypt' ? d.encShift : d.decShift}</text>
            <text x="${cx}" y="${cy + 9}" text-anchor="middle" font-size="28" font-weight="800" fill="var(--fg)" style="font-variant-numeric:tabular-nums;">${cs.mode === 'encrypt' ? '+' : '−'}${cs.shift}</text>
            <text x="${cx}" y="${cy + 34}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--primary)">${cur && cur.isAlpha ? `${cur.inChar}  →  ${cur.outChar}` : d.wheelIdle}</text>
          </svg>
        </div>
        <div class="divider-top stack-sm">
          <div class="row-between">
            <div>
              <div class="text-xs font-bold">${d.bruteTitle}</div>
              <div class="text-xs muted">${d.bruteDesc}</div>
            </div>
            <button id="cs-toggle-brute" class="btn btn-secondary">${cs.showBrute ? d.bruteHide : d.bruteShow}</button>
          </div>
          ${cs.showBrute ? `
            <div class="brute-list">
              ${Array.from({ length: 25 }, (_, i) => i + 1).map(k => {
                const trial = caesarProcess(output, k, 'decrypt').output;
                const isMatch = k === cs.shift && cs.mode === 'encrypt';
                return `
                  <div class="row-between text-xs font-mono ${isMatch ? 'badge-success' : 'subtle-box'}" style="padding:6px 10px;border-radius:8px;">
                    <span class="tabular muted">−${String(k).padStart(2, '0')}</span>
                    <span class="font-bold" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(trial)}</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      </section>
    </div>
  `;

  document.getElementById('cs-enc').onclick = () => { stopAutoPlay(); cs.mode = 'encrypt'; renderCaesar(ws); };
  document.getElementById('cs-dec').onclick = () => { stopAutoPlay(); cs.mode = 'decrypt'; renderCaesar(ws); };
  document.getElementById('cs-swap').onclick = () => { stopAutoPlay(); cs.text = output; cs.mode = cs.mode === 'encrypt' ? 'decrypt' : 'encrypt'; cs.step = 0; renderCaesar(ws); };
  document.getElementById('cs-input').oninput = e => {
    stopAutoPlay(); cs.text = e.target.value; cs.step = Math.min(cs.step, Math.max(0, cs.text.length - 1)); renderCaesar(ws);
    const inp = document.getElementById('cs-input'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  };
  document.getElementById('cs-shift').oninput = e => { cs.shift = Number(e.target.value); renderCaesar(ws); };
  document.getElementById('cs-minus').onclick = () => { cs.shift = mod(cs.shift - 1, 26); renderCaesar(ws); };
  document.getElementById('cs-plus').onclick = () => { cs.shift = mod(cs.shift + 1, 26); renderCaesar(ws); };
  document.getElementById('cs-prev').onclick = () => { stopAutoPlay(); cs.step = Math.max(0, cs.step - 1); renderCaesar(ws); };
  document.getElementById('cs-next').onclick = () => { stopAutoPlay(); cs.step = Math.min(Math.max(0, steps.length - 1), cs.step + 1); renderCaesar(ws); };
  document.getElementById('cs-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderCaesar(ws); return; }
    if (!steps.length) return;
    if (cs.step >= steps.length - 1) cs.step = 0;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'caesar') { stopAutoPlay(); return; }
      if (cs.step < steps.length - 1) { cs.step++; renderCaesar(ws); }
      else { stopAutoPlay(); renderCaesar(ws); }
    }, 700);
    renderCaesar(ws);
  };
  document.getElementById('cs-toggle-brute').onclick = () => { cs.showBrute = !cs.showBrute; renderCaesar(ws); };
  ws.querySelectorAll('[data-cs-step]').forEach(el => { el.onclick = () => { stopAutoPlay(); cs.step = Number(el.dataset.csStep); renderCaesar(ws); }; });
  ws.querySelectorAll('[data-wheel-pick]').forEach(el => {
    el.onclick = () => {
      stopAutoPlay();
      const picked = el.dataset.wheelPick;
      const foundIdx = steps.findIndex(s => s.isAlpha && s.inChar === picked);
      if (foundIdx !== -1) cs.step = foundIdx;
      else if (cs.text.length < 28) { cs.text += picked; cs.step = cs.text.length - 1; }
      renderCaesar(ws);
    };
  });
}

function renderVigenere(ws) {
  const vg = state.vigenere;
  const d = t().vigenere;
  const cm = t().common;
  const { output, key, steps } = vigenereProcess(vg.text, vg.key, vg.mode);
  if (vg.step >= steps.length) vg.step = Math.max(0, steps.length - 1);
  const cur = steps[vg.step] || null;
  const activeRow = cur && cur.isAlpha ? cur.kIdx : -1;
  const activeCol = cur && cur.isAlpha ? (vg.mode === 'encrypt' ? cur.pIdx : cur.outIdx) : -1;

  const matrixHeader = `<tr><th class="vig-cell vig-hdr">K\\P</th>${[...ALPHABET].map((c, j) => `<th class="vig-cell vig-hdr ${j === activeCol ? 'vig-col-hi' : ''}">${c}</th>`).join('')}</tr>`;
  const matrixRows = [...ALPHABET].map((rowChar, r) => {
    const isRow = r === activeRow;
    const cells = [...ALPHABET].map((_, c) => {
      const val = ALPHABET[(r + c) % 26];
      const isCol = c === activeCol;
      let cls = 'vig-cell';
      if (isRow && isCol) cls += ' vig-cross';
      else if (isRow) cls += ' vig-row-hi';
      else if (isCol) cls += ' vig-col-hi';
      return `<td class="${cls}">${val}</td>`;
    }).join('');
    return `<tr><th class="vig-cell vig-hdr ${isRow ? 'vig-row-hi' : ''}">${rowChar}</th>${cells}</tr>`;
  }).join('');

  const expText = cur
    ? (cur.isAlpha ? (vg.mode === 'encrypt' ? d.explainEnc(cur) : d.explainDec(cur)) : d.explainNonAlpha)
    : d.explainEmpty;

  ws.innerHTML = `
    <div class="grid-split-12 view-enter">
      <section class="card stack-md">
        <div>
          <span class="badge badge-c1">${d.badge}</span>
          <h2 class="section-h2">${d.title}</h2>
          <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
        </div>
        <div class="seg-group" style="width:100%;">
          <button id="vg-enc" class="seg-btn ${vg.mode === 'encrypt' ? 'active' : ''}" style="flex:1;">${cm.encrypt}</button>
          <button id="vg-dec" class="seg-btn ${vg.mode === 'decrypt' ? 'active' : ''}" style="flex:1;">${cm.decrypt}</button>
        </div>
        <div class="grid-3">
          <div class="col-span-2-md">
            <label for="vg-input" class="field-label">${vg.mode === 'encrypt' ? cm.plaintext : cm.ciphertext}</label>
            <input id="vg-input" type="text" maxlength="24" value="${escapeHtml(vg.text)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <label for="vg-key" class="field-label">${d.keyword}</label>
            <input id="vg-key" type="text" maxlength="12" value="${escapeHtml(vg.key)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
        </div>
        <div class="row-between text-xs">
          <span class="muted">${d.activeKey}: <strong class="font-mono" style="color:var(--fg)">${key}</strong></span>
          <button id="vg-swap" class="link-btn">${d.swapTest}</button>
        </div>
        <div class="row-between divider-top">
          <div class="row">
            <button id="vg-prev" class="btn btn-secondary">${cm.prev}</button>
            <button id="vg-play" class="btn btn-primary">${state.playTimer ? cm.pause : cm.play}</button>
            <button id="vg-next" class="btn btn-secondary">${cm.next}</button>
          </div>
          <span class="text-xs font-mono tabular muted">${steps.length ? vg.step + 1 : 0} / ${steps.length}</span>
        </div>
        <div class="row-wrap text-xs muted" style="gap:10px;">
          <span class="row" style="gap:4px;"><span class="legend-dot" style="background:var(--fg)"></span>${cm.input}</span>
          <span class="row" style="gap:4px;"><span class="legend-dot" style="background:var(--chart-1)"></span>${d.keyStrip}</span>
          <span class="row" style="gap:4px;"><span class="legend-dot" style="background:var(--chart-2)"></span>${cm.output}</span>
        </div>
        <div class="trace-grid" role="list">
          ${steps.map((s, i) => `
            <button data-vg-step="${i}" role="listitem" class="trace-pair ${i === vg.step ? 'active' : i < vg.step ? 'processed' : ''}" title="${cm.input}: ${escapeHtml(s.inChar)}, ${d.keyStrip}: ${s.keyChar} → ${cm.output}: ${escapeHtml(s.outChar)}">
              <span class="trace-in">${s.inChar === ' ' ? '␣' : escapeHtml(s.inChar)}</span>
              <span class="trace-key">${s.keyChar}</span>
              <span class="trace-out">${s.outChar === ' ' ? '␣' : escapeHtml(s.outChar)}</span>
            </button>
          `).join('')}
        </div>
        <div class="subtle-box text-xs">${expText}</div>
        <div class="text-xs muted"><strong style="color:var(--fg)">${d.insightTitle}</strong> ${d.insightBody}</div>
      </section>
      <section class="card stack-sm">
        <div class="row-between">
          <h3 class="section-h3">${d.tableTitle}</h3>
          <div class="row-wrap text-xs muted">
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-1)"></span>${d.legendRow}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-2)"></span>${d.legendCol}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--primary)"></span>${d.legendCross}</span>
          </div>
        </div>
        <div class="swipe-hint">${t().swipeHint}</div>
        <div class="matrix-scroll"><table class="vig-table"><thead>${matrixHeader}</thead><tbody>${matrixRows}</tbody></table></div>
      </section>
    </div>
  `;

  document.getElementById('vg-enc').onclick = () => { stopAutoPlay(); vg.mode = 'encrypt'; renderVigenere(ws); };
  document.getElementById('vg-dec').onclick = () => { stopAutoPlay(); vg.mode = 'decrypt'; renderVigenere(ws); };
  document.getElementById('vg-swap').onclick = () => { stopAutoPlay(); vg.text = output; vg.mode = vg.mode === 'encrypt' ? 'decrypt' : 'encrypt'; vg.step = 0; renderVigenere(ws); };
  document.getElementById('vg-input').oninput = e => { stopAutoPlay(); vg.text = e.target.value; renderVigenere(ws); const el = document.getElementById('vg-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  document.getElementById('vg-key').oninput = e => { stopAutoPlay(); vg.key = e.target.value; renderVigenere(ws); const el = document.getElementById('vg-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  document.getElementById('vg-prev').onclick = () => { stopAutoPlay(); vg.step = Math.max(0, vg.step - 1); renderVigenere(ws); };
  document.getElementById('vg-next').onclick = () => { stopAutoPlay(); vg.step = Math.min(Math.max(0, steps.length - 1), vg.step + 1); renderVigenere(ws); };
  document.getElementById('vg-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderVigenere(ws); return; }
    if (!steps.length) return;
    if (vg.step >= steps.length - 1) vg.step = 0;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'vigenere') { stopAutoPlay(); return; }
      if (vg.step < steps.length - 1) { vg.step++; renderVigenere(ws); } else { stopAutoPlay(); renderVigenere(ws); }
    }, 700);
    renderVigenere(ws);
  };
  ws.querySelectorAll('[data-vg-step]').forEach(el => { el.onclick = () => { stopAutoPlay(); vg.step = Number(el.dataset.vgStep); renderVigenere(ws); }; });
}

function renderRailFence(ws) {
  const rf = state.railfence;
  const d = t().railfence;
  const cm = t().common;
  const res = railFenceProcess(rf.text, rf.rails, rf.mode);
  const n = res.clean.length;
  const totalSteps = n * 2;
  if (rf.step > totalSteps) rf.step = totalSteps;
  if (rf.step < 1 && n > 0) rf.step = 1;

  const cellW = 42, cellH = 56, padX = 62, padY = 34;
  const svgW = Math.max(580, padX * 2 + Math.max(1, n) * cellW);
  const svgH = padY * 2 + res.rails * cellH;
  const railColors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)'];

  const railGuides = Array.from({ length: res.rails }, (_, r) => {
    const y = padY + r * cellH + cellH / 2;
    return `<line x1="${padX - 10}" y1="${y}" x2="${svgW - 20}" y2="${y}" stroke="var(--border-subtle)" stroke-width="1.5" stroke-dasharray="4 4" /><text x="10" y="${y}" dominant-baseline="central" font-size="12" font-weight="700" fill="${railColors[r % railColors.length]}">${d.railPrefix(r + 1)}</text>`;
  }).join('');

  const writeCount = Math.min(n, rf.step);
  const readCount = Math.max(0, rf.step - n);
  const zigPoints = [];
  for (let col = 0; col < (rf.mode === 'encrypt' ? writeCount : n); col++) {
    zigPoints.push(`${padX + col * cellW + cellW / 2},${padY + res.pattern[col] * cellH + cellH / 2}`);
  }
  const zigLine = zigPoints.length > 1 ? `<polyline points="${zigPoints.join(' ')}" fill="none" stroke="var(--border)" stroke-width="2.5" stroke-linejoin="round" />` : '';

  let nodesSvg = '';
  for (let col = 0; col < n; col++) {
    const row = res.pattern[col], x = padX + col * cellW + cellW / 2, y = padY + row * cellH + cellH / 2;
    const ch = res.grid[row][col]?.char || '';
    let visible = false, isCurrent = false, isReadDone = false;
    if (rf.mode === 'encrypt') {
      visible = col < writeCount;
      if (rf.step <= n) isCurrent = col === writeCount - 1;
      else { const idx = res.readOrder.findIndex(item => item.col === col && item.row === row); isReadDone = idx < readCount; isCurrent = idx === readCount - 1; }
    } else {
      const idx = res.readOrder.findIndex(item => item.col === col && item.row === row);
      visible = idx < writeCount;
      if (rf.step <= n) isCurrent = idx === writeCount - 1;
      else { isReadDone = col < readCount; isCurrent = col === readCount - 1; }
    }
    const color = railColors[row % railColors.length];
    if (!visible) nodesSvg += `<circle cx="${x}" cy="${y}" r="12" fill="var(--bg)" stroke="var(--border)" stroke-width="1.5" stroke-dasharray="2 2" />`;
    else {
      const fill = isCurrent ? 'var(--primary)' : isReadDone ? color : 'var(--surface)';
      const textFill = (isCurrent || isReadDone) ? 'var(--primary-fg)' : 'var(--fg)';
      nodesSvg += `<g><circle cx="${x}" cy="${y}" r="${isCurrent ? 17 : 15}" fill="${fill}" stroke="${isCurrent ? 'var(--primary)' : color}" stroke-width="2" /><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" font-family="ui-monospace, monospace" fill="${textFill}">${ch === ' ' ? '␣' : escapeHtml(ch)}</text></g>`;
    }
  }

  const partialOutput = rf.step <= n ? d.partialWait : res.output.slice(0, readCount);
  const phaseLabel = rf.step <= n
    ? (rf.mode === 'encrypt' ? d.phaseWriteEnc(writeCount, n) : d.phaseWriteDec(writeCount, n))
    : (rf.mode === 'encrypt' ? d.phaseReadEnc(readCount, res.rails, n) : d.phaseReadDec(readCount, n));

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div><span class="badge badge-c2">${d.badge}</span><h2 class="section-h2">${d.title}</h2><p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p></div>
          <div class="seg-group">
            <button id="rf-enc" class="seg-btn ${rf.mode === 'encrypt' ? 'active' : ''}">${cm.encrypt}</button>
            <button id="rf-dec" class="seg-btn ${rf.mode === 'decrypt' ? 'active' : ''}">${cm.decrypt}</button>
          </div>
        </div>
        <div class="grid-rf-controls">
          <div>
            <div class="row-between" style="margin-bottom:4px;"><label for="rf-input" class="field-label" style="margin:0;">${rf.mode === 'encrypt' ? cm.plaintext : cm.ciphertext}</label><button id="rf-swap" class="link-btn">${d.swapBtn}</button></div>
            <input id="rf-input" type="text" maxlength="26" value="${escapeHtml(rf.text)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;"><span class="muted font-bold">${d.railsLabel}</span><span class="font-mono font-bold tabular">${d.railsUnit(rf.rails)}</span></div>
            <input id="rf-rails" type="range" min="2" max="6" value="${rf.rails}" style="width:100%;" />
          </div>
          <div class="row" style="justify-content:flex-end;">
            <button id="rf-prev" class="btn btn-secondary">◀</button>
            <button id="rf-play" class="btn btn-primary">${state.playTimer ? cm.pause : d.animateBtn}</button>
            <button id="rf-next" class="btn btn-secondary">▶</button>
            <button id="rf-all" class="btn btn-secondary">${d.endBtn}</button>
          </div>
        </div>
      </div>
      <div class="card stack-md">
        <div class="row-between text-xs"><span class="font-bold">${phaseLabel}</span><span class="font-mono tabular muted">${d.progress} ${rf.step} / ${totalSteps}</span></div>
        <div class="matrix-scroll"><svg viewBox="0 0 ${svgW} ${svgH}" style="min-width:${svgW}px;height:${svgH}px;display:block;margin:0 auto;user-select:none;">${railGuides}${zigLine}${nodesSvg}</svg></div>
        <div class="grid-2 divider-top">
          <div class="subtle-box"><div class="text-xs muted">${d.partialLabel}</div><div class="font-mono font-bold text-sm tracking-wide" style="margin-top:4px;word-break:break-all;">${escapeHtml(partialOutput || '—')}</div></div>
          <div class="subtle-box"><div class="text-xs muted">${rf.mode === 'encrypt' ? d.finalEncLabel : d.finalDecLabel}</div><div class="font-mono font-bold text-sm tracking-wide text-primary" style="margin-top:4px;word-break:break-all;">${escapeHtml(res.output)}</div></div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('rf-enc').onclick = () => { stopAutoPlay(); rf.mode = 'encrypt'; rf.step = res.clean.length * 2; renderRailFence(ws); };
  document.getElementById('rf-dec').onclick = () => { stopAutoPlay(); rf.mode = 'decrypt'; rf.step = res.clean.length * 2; renderRailFence(ws); };
  document.getElementById('rf-swap').onclick = () => { stopAutoPlay(); rf.text = res.output; rf.mode = rf.mode === 'encrypt' ? 'decrypt' : 'encrypt'; rf.step = rf.text.length * 2; renderRailFence(ws); };
  document.getElementById('rf-input').oninput = e => { stopAutoPlay(); rf.text = e.target.value; rf.step = rf.text.length * 2; renderRailFence(ws); const el = document.getElementById('rf-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  document.getElementById('rf-rails').oninput = e => { stopAutoPlay(); rf.rails = Number(e.target.value); renderRailFence(ws); };
  document.getElementById('rf-prev').onclick = () => { stopAutoPlay(); rf.step = Math.max(1, rf.step - 1); renderRailFence(ws); };
  document.getElementById('rf-next').onclick = () => { stopAutoPlay(); rf.step = Math.min(totalSteps, rf.step + 1); renderRailFence(ws); };
  document.getElementById('rf-all').onclick = () => { stopAutoPlay(); rf.step = totalSteps; renderRailFence(ws); };
  document.getElementById('rf-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderRailFence(ws); return; }
    if (!n) return;
    if (rf.step >= totalSteps) rf.step = 1;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'railfence') { stopAutoPlay(); return; }
      if (rf.step < totalSteps) { rf.step++; renderRailFence(ws); } else { stopAutoPlay(); renderRailFence(ws); }
    }, 260);
    renderRailFence(ws);
  };
}

function renderEnigma(ws) {
  const en = state.enigma;
  const d = t().enigma;
  const cm = t().common;
  const { output, steps, pairs } = enigmaProcess(en.text, en.initPos, en.plugboard);
  if (en.step >= steps.length) en.step = Math.max(0, steps.length - 1);
  const cur = steps[en.step] || null;
  const curPos = cur ? cur.posAfter : en.initPos;
  const p = cur && cur.isAlpha ? cur.path : null;

  const cols = { ref: 68, r1: 185, r2: 305, r3: 425, plug: 545, io: 660 };
  const yFor = idx => 58 + (idx / 25) * 204;

  let pathSvg = '';
  if (p) {
    const sep = (a, b) => Math.abs(yFor(a) - yFor(b)) < 26 ? 12 : 0;
    const dIO = sep(p.inIdx, p.p2), dPlug = sep(p.p1, p.p2), dR3 = sep(p.r3Fwd, p.r3Bwd), dR2 = sep(p.r2Fwd, p.r2Bwd), dR1 = sep(p.r1Fwd, p.r1Bwd);
    const fwdPts = [[cols.io + dIO, yFor(p.inIdx)], [cols.plug + dPlug, yFor(p.p1)], [cols.r3 + dR3, yFor(p.r3Fwd)], [cols.r2 + dR2, yFor(p.r2Fwd)], [cols.r1 + dR1, yFor(p.r1Fwd)], [cols.ref + 26, yFor(p.r1Fwd)]];
    const ry1 = yFor(p.r1Fwd), ry2 = yFor(p.refOut);
    const refArc = `M ${cols.ref + 26} ${ry1.toFixed(1)} C ${cols.ref - 18} ${ry1.toFixed(1)}, ${cols.ref - 18} ${ry2.toFixed(1)}, ${cols.ref + 26} ${ry2.toFixed(1)}`;
    const bwdPts = [[cols.ref + 26, yFor(p.refOut)], [cols.r1 - dR1, yFor(p.r1Bwd)], [cols.r2 - dR2, yFor(p.r2Bwd)], [cols.r3 - dR3, yFor(p.r3Bwd)], [cols.plug - dPlug, yFor(p.p2)], [cols.io - dIO, yFor(p.p2)]];
    const toPath = pts => pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1].toFixed(1)}`).join(' ');
    const nodes = [
      { x: cols.io + dIO, y: yFor(p.inIdx), lbl: ALPHABET[p.inIdx], color: 'var(--chart-1)' },
      { x: cols.plug + dPlug, y: yFor(p.p1), lbl: ALPHABET[p.p1], color: 'var(--chart-1)' },
      { x: cols.r3 + dR3, y: yFor(p.r3Fwd), lbl: ALPHABET[p.r3Fwd], color: 'var(--chart-1)' },
      { x: cols.r2 + dR2, y: yFor(p.r2Fwd), lbl: ALPHABET[p.r2Fwd], color: 'var(--chart-1)' },
      { x: cols.r1 + dR1, y: yFor(p.r1Fwd), lbl: ALPHABET[p.r1Fwd], color: 'var(--chart-1)' },
      { x: cols.r1 - dR1, y: yFor(p.r1Bwd), lbl: ALPHABET[p.r1Bwd], color: 'var(--chart-2)' },
      { x: cols.r2 - dR2, y: yFor(p.r2Bwd), lbl: ALPHABET[p.r2Bwd], color: 'var(--chart-2)' },
      { x: cols.r3 - dR3, y: yFor(p.r3Bwd), lbl: ALPHABET[p.r3Bwd], color: 'var(--chart-2)' },
      { x: cols.plug - dPlug, y: yFor(p.p2), lbl: ALPHABET[p.p2], color: 'var(--chart-2)' },
      { x: cols.io - dIO, y: yFor(p.p2), lbl: ALPHABET[p.p2], color: 'var(--primary)' }
    ];
    pathSvg = `
      <path d="${toPath(fwdPts)}" fill="none" stroke="var(--chart-1)" stroke-width="2.8" stroke-linejoin="round" class="signal-animate" />
      <path d="${refArc}" fill="none" stroke="var(--chart-3)" stroke-width="2.8" />
      <path d="${toPath(bwdPts)}" fill="none" stroke="var(--chart-2)" stroke-width="2.8" stroke-linejoin="round" class="signal-animate" />
      ${nodes.map(nd => `<g><circle cx="${nd.x}" cy="${nd.y.toFixed(1)}" r="11.5" fill="${nd.color}" /><text x="${nd.x}" y="${nd.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="800" fill="var(--primary-fg)">${nd.lbl}</text></g>`).join('')}
    `;
  }

  const stageBoxes = [
    { x: cols.ref - 32, w: 66, title: d.boxRef, sub: 'UKW-B' },
    { x: cols.r1 - 36, w: 72, title: d.boxRotor('I'), sub: d.winLbl(ALPHABET[curPos[0]] + (cur?.stepped?.[0] ? ' ▲' : '')) },
    { x: cols.r2 - 36, w: 72, title: d.boxRotor('II'), sub: d.winLbl(ALPHABET[curPos[1]] + (cur?.stepped?.[1] ? ' ▲' : '')) },
    { x: cols.r3 - 36, w: 72, title: d.boxRotor('III'), sub: d.winLbl(ALPHABET[curPos[2]] + (cur?.stepped?.[2] ? ' ▲' : '')) },
    { x: cols.plug - 36, w: 72, title: d.boxPlug, sub: d.pairsLbl(pairs.length) },
    { x: cols.io - 34, w: 68, title: d.boxIO, sub: p ? `${cur.inChar} → ${cur.outChar}` : d.idleLbl }
  ].map(b => `<rect x="${b.x}" y="44" width="${b.w}" height="232" rx="10" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.2" /><text x="${b.x + b.w / 2}" y="20" text-anchor="middle" font-size="12" font-weight="700" fill="var(--fg)">${b.title}</text><text x="${b.x + b.w / 2}" y="36" text-anchor="middle" font-size="12" fill="var(--fg-muted)">${b.sub}</text>`).join('');

  const posStr = `${ALPHABET[curPos[0]]}${ALPHABET[curPos[1]]}${ALPHABET[curPos[2]]}`;

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div><span class="badge badge-c3">${d.badge}</span><h2 class="section-h2">${d.title}</h2><p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p></div>
          <button id="en-test-sym" class="btn btn-secondary">${d.symBtn}</button>
        </div>
        <div class="grid-12-controls">
          <div><label for="en-input" class="field-label">${d.inputLabel}</label><input id="en-input" type="text" maxlength="24" value="${escapeHtml(en.text)}" class="input-field font-mono uppercase tracking-wide" /></div>
          <div>
            <span class="field-label">${d.rotorsLabel}</span>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
              ${[0, 1, 2].map(idx => `<select data-en-rotor="${idx}" class="input-field font-mono font-bold" style="text-align:center;">${[...ALPHABET].map((c, ci) => `<option value="${ci}" ${en.initPos[idx] === ci ? 'selected' : ''}>${c}</option>`).join('')}</select>`).join('')}
            </div>
          </div>
          <div><label for="en-plug" class="field-label">${d.plugLabel}</label><input id="en-plug" type="text" value="${escapeHtml(en.plugboard)}" placeholder="${d.plugPlaceholder}" class="input-field font-mono uppercase" /></div>
        </div>
        <div class="row-between divider-top">
          <div class="row">
            <button id="en-prev" class="btn btn-secondary">${d.prevBtn}</button>
            <button id="en-play" class="btn btn-primary">${state.playTimer ? cm.pause : d.playBtn}</button>
            <button id="en-next" class="btn btn-secondary">${d.nextBtn}</button>
          </div>
          <div class="row text-xs"><span class="muted">${cm.output}:</span><span class="font-mono font-bold text-sm text-primary tracking-wide">${escapeHtml(output)}</span></div>
        </div>
      </div>
      <div class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${d.circuitTitle}</h3>
          <div class="row-wrap text-xs muted">
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-1)"></span>${d.legFwd}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-3)"></span>${d.legRef}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-2)"></span>${d.legBwd}</span>
          </div>
        </div>
        <div class="matrix-scroll"><svg viewBox="0 0 720 290" style="min-width:640px;width:100%;height:auto;display:block;user-select:none;">${stageBoxes}${pathSvg}</svg></div>
        <div class="row divider-top">
          <span class="text-xs muted" style="flex-shrink:0;">${d.pickLabel}</span>
          <div class="tile-strip">${steps.map((s, i) => `<button data-en-step="${i}" class="char-tile ${i === en.step ? 'active' : i < en.step ? 'processed' : ''}">${s.inChar === ' ' ? '␣' : `${s.inChar}→${s.outChar}`}</button>`).join('')}</div>
        </div>
        <div class="subtle-box text-xs">${p ? d.traceAlpha(cur, posStr, p, ALPHABET) : d.traceIdle}</div>
      </div>
    </div>
  `;

  document.getElementById('en-input').oninput = e => { stopAutoPlay(); en.text = e.target.value; en.step = Math.min(en.step, Math.max(0, en.text.length - 1)); renderEnigma(ws); const el = document.getElementById('en-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  document.getElementById('en-plug').oninput = e => { stopAutoPlay(); en.plugboard = e.target.value; renderEnigma(ws); const el = document.getElementById('en-plug'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  ws.querySelectorAll('[data-en-rotor]').forEach(sel => { sel.onchange = e => { stopAutoPlay(); en.initPos[Number(sel.dataset.enRotor)] = Number(e.target.value); renderEnigma(ws); }; });
  document.getElementById('en-test-sym').onclick = () => { stopAutoPlay(); en.text = output; en.step = 0; renderEnigma(ws); };
  document.getElementById('en-prev').onclick = () => { stopAutoPlay(); en.step = Math.max(0, en.step - 1); renderEnigma(ws); };
  document.getElementById('en-next').onclick = () => { stopAutoPlay(); en.step = Math.min(Math.max(0, steps.length - 1), en.step + 1); renderEnigma(ws); };
  document.getElementById('en-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderEnigma(ws); return; }
    if (!steps.length) return;
    if (en.step >= steps.length - 1) en.step = 0;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'enigma') { stopAutoPlay(); return; }
      if (en.step < steps.length - 1) { en.step++; renderEnigma(ws); } else { stopAutoPlay(); renderEnigma(ws); }
    }, 850);
    renderEnigma(ws);
  };
  ws.querySelectorAll('[data-en-step]').forEach(btn => { btn.onclick = () => { stopAutoPlay(); en.step = Number(btn.dataset.enStep); renderEnigma(ws); }; });
}

function renderDiffieHellman(ws) {
  const dh = state.dh;
  const d = t().dh;
  const preset = DH_PRESETS[dh.presetIdx];
  const p = preset.p, g = preset.g, a = dh.aliceSecret, b = dh.bobSecret;
  const A = modPow(g, a, p), B = modPow(g, b, p), sAlice = modPow(B, a, p), sBob = modPow(A, b, p);

  const cPub = [235, 196, 52], cAlice = secretToRGB(a, 195), cBob = secretToRGB(b, 330);
  const cMixA = mix2(cPub, cAlice), cMixB = mix2(cPub, cBob), cShared = mix3(cPub, cAlice, cBob);

  const swatch = (rgb, label, formula) => `
    <div class="swatch-row">
      <div class="swatch-circle" style="background:${rgbToHex(rgb)}"></div>
      <div style="min-width:0;"><div class="text-xs font-bold">${label}</div><div class="text-xs font-mono tabular muted">${formula}</div></div>
    </div>
  `;

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div><span class="badge badge-c4">${d.badge}</span><h2 class="section-h2">${d.title}</h2><p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p></div>
          <div class="row-wrap">${[1, 2, 3, 4].map(st => `<button data-dh-stage="${st}" class="btn ${dh.stage === st ? 'btn-primary' : 'btn-secondary'}">${d.stageBtn(st)}</button>`).join('')}</div>
        </div>
        <div class="grid-3">
          <div>
            <label for="dh-preset" class="field-label">${d.presetLabel}</label>
            <select id="dh-preset" class="input-field font-mono text-xs">${DH_PRESETS.map((pr, i) => `<option value="${i}" ${i === dh.presetIdx ? 'selected' : ''}>${pr.textbook ? d.presetTextbook : `p=${pr.p}, g=${pr.g}`}</option>`).join('')}</select>
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;"><span class="muted font-bold">${d.aliceSecret}</span><span class="font-mono font-bold tabular">a = ${a}</span></div>
            <input id="dh-a" type="range" min="2" max="${p - 2}" value="${Math.min(a, p - 2)}" style="width:100%;" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;"><span class="muted font-bold">${d.bobSecret}</span><span class="font-mono font-bold tabular">b = ${b}</span></div>
            <input id="dh-b" type="range" min="2" max="${p - 2}" value="${Math.min(b, p - 2)}" style="width:100%;" />
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <div class="row-between"><h3 class="section-h3">${d.stages[dh.stage - 1]}</h3><span class="text-xs muted">${d.syncNote}</span></div>

        <!-- Enhanced Animated Public-Channel Exchange Bridge SVG -->
        <svg viewBox="0 0 760 80" style="width:100%;height:auto;display:block;user-select:none;">
          <rect x="8" y="16" width="120" height="48" rx="10" fill="var(--surface-subtle)" stroke="var(--chart-1)" stroke-width="1.6" />
          <text x="68" y="40" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" fill="var(--fg)">Alice</text>
          <rect x="632" y="16" width="120" height="48" rx="10" fill="var(--surface-subtle)" stroke="var(--chart-2)" stroke-width="1.6" />
          <text x="692" y="40" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="800" fill="var(--fg)">Bob</text>
          <!-- Animated A & B exchange wires -->
          <line x1="128" y1="30" x2="632" y2="30" stroke="${dh.stage >= 3 ? rgbToHex(cMixA) : 'var(--border)'}" stroke-width="2.8" class="${dh.stage >= 3 ? 'signal-animate-slow' : ''}" />
          <line x1="632" y1="52" x2="128" y2="52" stroke="${dh.stage >= 3 ? rgbToHex(cMixB) : 'var(--border)'}" stroke-width="2.8" class="${dh.stage >= 3 ? 'signal-animate-slow' : ''}" />
          ${dh.stage >= 3 ? `
            <rect x="200" y="16" width="106" height="24" rx="12" fill="${rgbToHex(cMixA)}" />
            <text x="253" y="28" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="800" fill="#0b1120">A = ${A} →</text>
            <rect x="454" y="40" width="106" height="24" rx="12" fill="${rgbToHex(cMixB)}" />
            <text x="507" y="52" text-anchor="middle" dominant-baseline="central" font-size="11.5" font-weight="800" fill="#0b1120">← B = ${B}</text>
          ` : ''}
          <circle cx="380" cy="40" r="18" fill="var(--surface)" stroke="var(--warning)" stroke-width="1.8" stroke-dasharray="3 2" />
          <text x="380" y="40" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="800" fill="var(--warning)">EVE</text>
        </svg>

        <div class="grid-3">
          <div class="party-col">
            <div class="row-between"><span class="font-bold text-sm">${d.aliceTitle}</span><span class="badge badge-c1">${d.secretBadge('a', a)}</span></div>
            ${swatch(cPub, d.pubPaint, `p = ${p}, g = ${g}`)}
            <div class="${dh.stage >= 2 ? 'lit' : 'dimmed'} stack-sm">
              ${swatch(cAlice, d.alicePaint, `a = ${a}`)}
              ${swatch(cMixA, d.mixAToBob, `A = ${g}^${a} mod ${p} = ${A}`)}
            </div>
            <div class="${dh.stage >= 4 ? 'lit' : 'dimmed'} divider-top">
              ${swatch(cShared, d.sharedKey, `B^a mod p = ${B}^${a} mod ${p} = ${sAlice}`)}
            </div>
          </div>

          <div class="party-col dashed">
            <div class="stack-sm">
              <div class="row-between"><span class="font-bold text-sm">${d.eveTitle}</span><span class="badge badge-warning">${d.eveBadge}</span></div>
              <div class="subtle-box stack-sm text-xs">
                <div class="font-bold muted">${d.eveSaw}</div>
                <div class="font-mono">• p = ${p}, g = ${g}</div>
                ${dh.stage >= 3 ? `
                  <div class="row font-mono"><span class="legend-dot" style="width:13px;height:13px;background:${rgbToHex(cMixA)};border:1px solid var(--border);"></span><span>Alice → Bob: A = <strong>${A}</strong></span></div>
                  <div class="row font-mono"><span class="legend-dot" style="width:13px;height:13px;background:${rgbToHex(cMixB)};border:1px solid var(--border);"></span><span>Bob → Alice: B = <strong>${B}</strong></span></div>
                ` : `<div class="muted">${d.eveNothing}</div>`}
              </div>
            </div>
            <div class="subtle-box text-xs stack-sm"><div class="font-bold">${d.eveWhyTitle(sAlice)}</div><div class="muted">${d.eveWhyBody(g, A, p)}</div></div>
          </div>

          <div class="party-col">
            <div class="row-between"><span class="font-bold text-sm">${d.bobTitle}</span><span class="badge badge-c2">${d.secretBadge('b', b)}</span></div>
            ${swatch(cPub, d.pubPaint, `p = ${p}, g = ${g}`)}
            <div class="${dh.stage >= 2 ? 'lit' : 'dimmed'} stack-sm">
              ${swatch(cBob, d.bobPaint, `b = ${b}`)}
              ${swatch(cMixB, d.mixBToAlice, `B = ${g}^${b} mod ${p} = ${B}`)}
            </div>
            <div class="${dh.stage >= 4 ? 'lit' : 'dimmed'} divider-top">
              ${swatch(cShared, d.sharedKey, `A^b mod p = ${A}^${b} mod ${p} = ${sBob}`)}
            </div>
          </div>
        </div>

        ${dh.stage >= 4 ? `<div class="badge-success row-between text-xs" style="padding:11px 14px;border-radius:10px;"><span>${d.verified(sAlice)}</span><span class="font-mono font-bold">Alice(${sAlice}) === Bob(${sBob})</span></div>` : ''}
      </div>
    </div>
  `;

  ws.querySelectorAll('[data-dh-stage]').forEach(btn => { btn.onclick = () => { dh.stage = Number(btn.dataset.dhStage); renderDiffieHellman(ws); }; });
  document.getElementById('dh-preset').onchange = e => {
    dh.presetIdx = Number(e.target.value);
    const maxS = DH_PRESETS[dh.presetIdx].p - 2;
    dh.aliceSecret = Math.min(dh.aliceSecret, maxS); dh.bobSecret = Math.min(dh.bobSecret, maxS);
    renderDiffieHellman(ws);
  };
  document.getElementById('dh-a').oninput = e => { dh.aliceSecret = Number(e.target.value); renderDiffieHellman(ws); };
  document.getElementById('dh-b').oninput = e => { dh.bobSecret = Number(e.target.value); renderDiffieHellman(ws); };
}

function renderRSA(ws) {
  const rs = state.rsa;
  const d = t().rsa;
  if (rs.p === rs.q) rs.q = rs.p === 19 ? 23 : 19;
  const n = rs.p * rs.q, phi = (rs.p - 1) * (rs.q - 1);
  const validEs = [];
  for (let cand = 3; cand < Math.min(phi, 120); cand += 2) {
    if (gcd(cand, phi) === 1 && modInverse(cand, phi) !== cand) { validEs.push(cand); if (validEs.length >= 10) break; }
  }
  if (!validEs.includes(rs.e)) rs.e = validEs[0] || 3;
  const privD = modInverse(rs.e, phi);

  const chars = [...(rs.text || 'HI')].slice(0, 10);
  const records = chars.map((ch, idx) => {
    const m = ch.charCodeAt(0), safe = m < n;
    const c = safe ? modPow(m, rs.e, n) : null;
    const dec = safe ? modPow(c, privD, n) : null;
    return { idx, ch, m, c, dec, decChar: dec !== null ? String.fromCharCode(dec) : '?', safe };
  });
  if (rs.selectedIdx >= records.length) rs.selectedIdx = Math.max(0, records.length - 1);
  const sel = records[rs.selectedIdx] || null;

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div><span class="badge badge-c4">${d.badge}</span><h2 class="section-h2">${d.title}</h2><p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p></div>
        <div class="grid-3">
          <div><label for="rsa-p" class="field-label">${d.primeP}</label><select id="rsa-p" class="input-field font-mono font-bold">${RSA_PRIMES.map(pr => `<option value="${pr}" ${pr === rs.p ? 'selected' : ''} ${pr === rs.q ? 'disabled' : ''}>p = ${pr}</option>`).join('')}</select></div>
          <div><label for="rsa-q" class="field-label">${d.primeQ}</label><select id="rsa-q" class="input-field font-mono font-bold">${RSA_PRIMES.map(pr => `<option value="${pr}" ${pr === rs.q ? 'selected' : ''} ${pr === rs.p ? 'disabled' : ''}>q = ${pr}</option>`).join('')}</select></div>
          <div><label for="rsa-e" class="field-label">${d.pubE}</label><select id="rsa-e" class="input-field font-mono font-bold">${validEs.map(ev => `<option value="${ev}" ${ev === rs.e ? 'selected' : ''}>e = ${ev}</option>`).join('')}</select></div>
        </div>
        <div class="grid-4">
          <div class="subtle-box stack-sm"><div class="text-xs muted">${d.step1}</div><div class="font-mono font-bold text-sm">n = ${rs.p} × ${rs.q} = <span class="text-primary">${n}</span></div><div class="text-xs muted">${d.step1Sub}</div></div>
          <div class="subtle-box stack-sm"><div class="text-xs muted">${d.step2}</div><div class="font-mono font-bold text-sm">φ(n) = ${rs.p - 1} × ${rs.q - 1} = ${phi}</div><div class="text-xs muted">${d.step2Sub}</div></div>
          <div class="badge-c2 stack-sm" style="padding:12px;border-radius:10px;"><div class="text-xs font-bold">${d.step3}</div><div class="font-mono font-bold text-sm">(e = ${rs.e}, n = ${n})</div><div class="text-xs">${d.step3Sub}</div></div>
          <div class="badge-c4 stack-sm" style="padding:12px;border-radius:10px;"><div class="text-xs font-bold">${d.step4}</div><div class="font-mono font-bold text-sm">(d = ${privD}, n = ${n})</div><div class="text-xs font-mono">${rs.e} × ${privD} ≡ 1 (mod ${phi})</div></div>
        </div>
      </div>

      <div class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${d.flowTitle}</h3>
          <div class="row"><label for="rsa-msg" class="text-xs muted">${d.msgLabel}</label><input id="rsa-msg" type="text" maxlength="10" value="${escapeHtml(rs.text)}" class="input-field font-mono" style="width:140px;padding:6px 10px;" /></div>
        </div>
        ${n <= 127 ? `<div class="badge-warning text-xs" style="padding:10px 12px;border-radius:9px;">${d.smallNWarn(n)}</div>` : ''}
        <div class="grid-5-cards">
          ${records.map(rec => `
            <button data-rsa-idx="${rec.idx}" class="rsa-card ${rec.idx === rs.selectedIdx ? 'selected' : ''}">
              <div class="row-between"><span class="font-mono font-bold text-lg">${rec.ch === ' ' ? '␣' : escapeHtml(rec.ch)}</span><span class="text-xs font-mono muted">M=${rec.m}</span></div>
              <div class="text-xs font-mono text-c2" style="margin-top:6px;">C = ${rec.safe ? rec.c : d.outOfRange}</div>
              <div class="text-xs font-mono text-success">${d.restored}: ${rec.safe ? `${rec.dec} ('${rec.decChar === ' ' ? '␣' : escapeHtml(rec.decChar)}')` : '—'}</div>
            </button>
          `).join('')}
        </div>
        ${sel && sel.safe ? `
          <div class="grid-3 divider-top">
            <div class="subtle-box stack-sm"><div class="text-xs font-bold muted">${d.card1}</div><div class="font-mono font-bold text-xl">'${sel.ch === ' ' ? '␣' : escapeHtml(sel.ch)}' → M = ${sel.m}</div><div class="text-xs muted">${d.card1Sub(sel.m, n)}</div></div>
            <div class="badge-c2 stack-sm" style="padding:13px;border-radius:10px;"><div class="text-xs font-bold">${d.card2(rs.e, n)}</div><div class="font-mono font-bold text-lg">C = ${sel.m}^${rs.e} mod ${n} = ${sel.c}</div><div class="text-xs">${d.card2Sub(sel.c)}</div></div>
            <div class="badge-c4 stack-sm" style="padding:13px;border-radius:10px;"><div class="text-xs font-bold">${d.card3(privD, n)}</div><div class="font-mono font-bold text-lg">M = ${sel.c}^${privD} mod ${n} = ${sel.dec}</div><div class="text-xs">${d.card3Sub(sel.decChar === ' ' ? '␣' : escapeHtml(sel.decChar))}</div></div>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  document.getElementById('rsa-p').onchange = e => { rs.p = Number(e.target.value); renderRSA(ws); };
  document.getElementById('rsa-q').onchange = e => { rs.q = Number(e.target.value); renderRSA(ws); };
  document.getElementById('rsa-e').onchange = e => { rs.e = Number(e.target.value); renderRSA(ws); };
  document.getElementById('rsa-msg').oninput = e => { rs.text = e.target.value; renderRSA(ws); const el = document.getElementById('rsa-msg'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  ws.querySelectorAll('[data-rsa-idx]').forEach(btn => { btn.onclick = () => { rs.selectedIdx = Number(btn.dataset.rsaIdx); renderRSA(ws); }; });
}

function renderAES(ws) {
  const ae = state.aes;
  const d = t().aes;
  const plainBytes = aesTextTo16Bytes(ae.text), keyBytes = aesTextTo16Bytes(ae.key);
  const trace = aesRunTrace(plainBytes, keyBytes);
  const curStage = trace.stages[ae.stageIdx];
  const [stageName, stageDesc] = d.stageMeta[curStage.id];

  const flippedBytes = [...plainBytes];
  flippedBytes[ae.flipByteIdx] ^= (1 << ae.flipBitIdx);
  const traceFlip = aesRunTrace(flippedBytes, keyBytes);
  const flipStage = traceFlip.stages[ae.stageIdx];

  const countMatrixBitDiff = (m1, m2) => {
    let total = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) total += countDiffBits(m1[r][c], m2[r][c]);
    return total;
  };
  const curDiffBits = countMatrixBitDiff(curStage.matrix, flipStage.matrix);
  const finalDiffBits = countMatrixBitDiff(trace.stages[6].matrix, traceFlip.stages[6].matrix);

  const { r: selR, c: selC } = ae.selectedCell;
  const selVal = curStage.matrix[selR][selC];
  const prevVal = curStage.prevMatrix ? curStage.prevMatrix[selR][selC] : null;
  const keyVal = curStage.keyMatrix ? curStage.keyMatrix[selR][selC] : null;

  let cellDetail = '';
  if (curStage.id === 'init') {
    const ch = (selVal >= 32 && selVal <= 126) ? escapeHtml(String.fromCharCode(selVal)) : '·';
    cellDetail = d.cellDetail.init(selR, selC, selC * 4 + selR, ch, toHex(selVal), toBin(selVal));
  } else if (curStage.id === 'r0' || curStage.id === 'add') {
    cellDetail = d.cellDetail.xor(toHex(prevVal), toBin(prevVal), toHex(keyVal), toBin(keyVal), toHex(selVal), toBin(selVal));
  } else if (curStage.id === 'sub') {
    cellDetail = d.cellDetail.sub(toHex(prevVal), ((prevVal >> 4) & 0xf).toString(16).toUpperCase(), (prevVal & 0xf).toString(16).toUpperCase(), toHex(selVal));
  } else if (curStage.id === 'shift') {
    const srcCol = (selC + selR) % 4;
    cellDetail = d.cellDetail.shift(selR, srcCol, toHex(curStage.prevMatrix[selR][srcCol]), selC);
  } else if (curStage.id === 'mix') {
    const colVals = [0,1,2,3].map(rr => `0x${toHex(curStage.prevMatrix[rr][selC])}`).join(', ');
    cellDetail = d.cellDetail.mix(selC, colVals, toHex(selVal));
  } else {
    cellDetail = d.cellDetail.final(toHex(selVal), toBin(selVal));
  }

  const renderMatrixGrid = (matrix, compareMatrix = null, interactive = true) => `
    <div class="aes-grid">
      ${[0,1,2,3].map(r => [0,1,2,3].map(c => {
        const val = matrix[r][c], isSel = interactive && r === selR && c === selC;
        const dBits = compareMatrix ? countDiffBits(val, compareMatrix[r][c]) : 0;
        let extraCls = compareMatrix ? (dBits >= 4 ? 'diff-high' : (dBits > 0 ? 'diff-mid' : '')) : '';
        return `<button ${interactive ? `data-aes-cell="${r},${c}"` : 'disabled'} class="aes-cell ${isSel ? 'selected' : ''} ${extraCls}"><span class="font-mono font-bold text-sm tabular">${toHex(val)}</span><span class="text-xs font-mono muted tabular">${compareMatrix ? (dBits ? `${dBits}bit↑` : d.sameLbl) : `(${r},${c})`}</span></button>`;
      }).join('')).join('')}
    </div>
  `;

  ws.innerHTML = `
    <div class="stack-md view-enter">
      <div class="card stack-md">
        <div class="row-between">
          <div><span class="badge badge-success">${d.badge}</span><h2 class="section-h2">${d.title}</h2><p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p></div>
          <button id="aes-toggle-avalanche" class="btn ${ae.avalancheMode ? 'btn-primary' : 'btn-secondary'}">${ae.avalancheMode ? d.avalancheOn : d.avalancheOff}</button>
        </div>
        <div class="grid-2">
          <div><label for="aes-text" class="field-label">${d.plainLabel}</label><input id="aes-text" type="text" maxlength="16" value="${escapeHtml(ae.text)}" class="input-field font-mono" /></div>
          <div><label for="aes-key" class="field-label">${d.keyLabel}</label><input id="aes-key" type="text" maxlength="16" value="${escapeHtml(ae.key)}" class="input-field font-mono" /></div>
        </div>
        <div class="row-wrap">${trace.stages.map((st, idx) => `<button data-aes-stage="${idx}" class="btn ${idx === ae.stageIdx ? 'btn-primary' : 'btn-secondary'}">${d.stageMeta[st.id][0]}</button>`).join('')}</div>
      </div>

      <div class="card stack-md">
        <div class="row-between">
          <div><h3 class="section-h3">${stageName}</h3><p class="text-xs muted" style="margin:3px 0 0;">${stageDesc}</p></div>
          <div class="row"><button id="aes-prev" class="btn btn-secondary">${d.prevStage}</button><button id="aes-next" class="btn btn-secondary">${d.nextStage}</button></div>
        </div>
        ${ae.avalancheMode ? `
          <div class="grid-2">
            <div class="subtle-box stack-sm"><div class="text-xs font-bold" style="text-align:center;">${d.origMatrix}</div>${renderMatrixGrid(curStage.matrix, null, true)}</div>
            <div class="subtle-box stack-sm"><div class="text-xs font-bold" style="text-align:center;">${d.flipMatrix}</div>${renderMatrixGrid(flipStage.matrix, curStage.matrix, false)}</div>
          </div>
          <div class="subtle-box stack-sm">
            <div class="row-between text-xs"><span class="font-bold">${d.bitDiffLbl(stageName, curDiffBits, (curDiffBits / 128 * 100).toFixed(1))}</span><span class="muted">${d.finalDiffLbl(finalDiffBits, (finalDiffBits / 128 * 100).toFixed(1))}</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${(curDiffBits / 128 * 100).toFixed(1)}%;"></div></div>
            <div class="text-xs muted">${d.avalancheNote}</div>
          </div>
        ` : `
          <div class="grid-aes-flow">
            <div class="subtle-box stack-sm"><div class="text-xs font-bold muted" style="text-align:center;">${curStage.prevMatrix ? d.prevMatrixLbl : d.initMatrixLbl}</div>${renderMatrixGrid(curStage.prevMatrix || curStage.matrix, null, false)}</div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;"><span class="text-xl font-bold text-primary">→</span><span class="text-xs font-mono muted">${curStage.id.toUpperCase()}</span></div>
            <div class="subtle-box stack-sm"><div class="text-xs font-bold" style="text-align:center;">${d.curMatrixLbl}</div>${renderMatrixGrid(curStage.matrix, null, true)}</div>
          </div>
          ${curStage.id === 'shift' ? `<div class="grid-4 text-xs" style="text-align:center;"><div class="subtle-box" style="padding:7px;">${d.shiftHints[0]}</div><div class="badge-c1" style="padding:7px;border-radius:8px;">${d.shiftHints[1]}</div><div class="badge-c2" style="padding:7px;border-radius:8px;">${d.shiftHints[2]}</div><div class="badge-c3" style="padding:7px;border-radius:8px;">${d.shiftHints[3]}</div></div>` : ''}
          <div class="subtle-box text-xs">${cellDetail}</div>
        `}
      </div>
    </div>
  `;

  document.getElementById('aes-toggle-avalanche').onclick = () => { ae.avalancheMode = !ae.avalancheMode; renderAES(ws); };
  document.getElementById('aes-text').oninput = e => { ae.text = e.target.value; renderAES(ws); const el = document.getElementById('aes-text'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  document.getElementById('aes-key').oninput = e => { ae.key = e.target.value; renderAES(ws); const el = document.getElementById('aes-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); };
  document.getElementById('aes-prev').onclick = () => { ae.stageIdx = Math.max(0, ae.stageIdx - 1); renderAES(ws); };
  document.getElementById('aes-next').onclick = () => { ae.stageIdx = Math.min(trace.stages.length - 1, ae.stageIdx + 1); renderAES(ws); };
  ws.querySelectorAll('[data-aes-stage]').forEach(btn => { btn.onclick = () => { ae.stageIdx = Number(btn.dataset.aesStage); renderAES(ws); }; });
  ws.querySelectorAll('[data-aes-cell]').forEach(btn => { btn.onclick = () => { const [r, c] = btn.dataset.aesCell.split(',').map(Number); ae.selectedCell = { r, c }; renderAES(ws); }; });
}

// ============================================================================
// GLOBAL EVENTS & BOOTSTRAP
// ============================================================================

document.getElementById('lang-en').onclick = () => {
  state.lang = 'en';
  try { localStorage.setItem('cryptolab-lang', 'en'); } catch {}
  renderChrome(); renderNav(); renderWorkspace();
};

document.getElementById('lang-ko').onclick = () => {
  state.lang = 'ko';
  try { localStorage.setItem('cryptolab-lang', 'ko'); } catch {}
  renderChrome(); renderNav(); renderWorkspace();
};

document.getElementById('btn-theme').onclick = () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('cryptolab-theme', state.theme); } catch {}
  applyTheme();
  renderWorkspace(); // Redraw HiDPI Canvas views with live theme colors!
};

const compareModal = document.getElementById('compare-modal');
document.getElementById('btn-compare').onclick = () => compareModal.classList.remove('hidden');
document.getElementById('btn-close-compare').onclick = () => compareModal.classList.add('hidden');
compareModal.onclick = e => { if (e.target === compareModal) compareModal.classList.add('hidden'); };

const mobileDrawer = document.getElementById('mobile-drawer');
document.getElementById('mob-open-drawer').onclick = () => setDrawerOpen(true);
document.getElementById('btn-close-drawer').onclick = () => setDrawerOpen(false);
mobileDrawer.onclick = e => { if (e.target === mobileDrawer) setDrawerOpen(false); };

document.getElementById('mob-prev-algo').onclick = () => {
  stopAutoPlay();
  const idx = Math.max(0, ALGO_META.findIndex(a => a.id === state.activeAlgo));
  state.activeAlgo = ALGO_META[(idx - 1 + ALGO_META.length) % ALGO_META.length].id;
  state.activeCat = 'all';
  renderNav();
  renderWorkspace();
};

document.getElementById('mob-next-algo').onclick = () => {
  stopAutoPlay();
  const idx = Math.max(0, ALGO_META.findIndex(a => a.id === state.activeAlgo));
  state.activeAlgo = ALGO_META[(idx + 1) % ALGO_META.length].id;
  state.activeCat = 'all';
  renderNav();
  renderWorkspace();
};

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    compareModal.classList.add('hidden');
    setDrawerOpen(false);
  }
});

renderChrome();
renderNav();
renderWorkspace();
setDrawerOpen(state.drawerOpen);
