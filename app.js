'use strict';

// ============================================================================
// 1. CORE CRYPTOGRAPHIC ENGINES (MATHEMATICALLY AUTHENTIC)
// ============================================================================

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function mod(n, m) {
  return ((n % m) + m) % m;
}

// --- 1A. Caesar Cipher ---
function caesarProcess(text, shift, mode = 'encrypt') {
  const s = mode === 'encrypt' ? mod(shift, 26) : mod(-shift, 26);
  const steps = [];
  let output = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const up = ch.toUpperCase();
    const idx = ALPHABET.indexOf(up);
    if (idx === -1) {
      output += ch;
      steps.push({ index: i, inChar: ch, outChar: ch, isAlpha: false, inIdx: -1, outIdx: -1 });
    } else {
      const outIdx = mod(idx + s, 26);
      const outChar = ALPHABET[outIdx];
      output += outChar;
      steps.push({ index: i, inChar: up, outChar, isAlpha: true, inIdx: idx, outIdx, shift: s });
    }
  }
  return { output, steps };
}

// --- 1B. Vigenere Cipher ---
function sanitizeKey(key) {
  const cleaned = (key || '').toUpperCase().replace(/[^A-Z]/g, '');
  return cleaned.length > 0 ? cleaned : 'KEY';
}

function vigenereProcess(text, rawKey, mode = 'encrypt') {
  const key = sanitizeKey(rawKey);
  const steps = [];
  let output = '';
  let keyPos = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const up = ch.toUpperCase();
    const pIdx = ALPHABET.indexOf(up);
    if (pIdx === -1) {
      output += ch;
      steps.push({ index: i, inChar: ch, keyChar: '·', outChar: ch, isAlpha: false, pIdx: -1, kIdx: -1, outIdx: -1 });
    } else {
      const kChar = key[keyPos % key.length];
      const kIdx = ALPHABET.indexOf(kChar);
      const outIdx = mode === 'encrypt' ? mod(pIdx + kIdx, 26) : mod(pIdx - kIdx, 26);
      const outChar = ALPHABET[outIdx];
      output += outChar;
      steps.push({
        index: i,
        inChar: up,
        keyChar: kChar,
        keyIndex: keyPos % key.length,
        outChar,
        isAlpha: true,
        pIdx,
        kIdx,
        outIdx,
        mode
      });
      keyPos++;
    }
  }
  return { output, key, steps };
}

// --- 1C. Rail Fence Cipher ---
function railFencePattern(len, rails) {
  const pattern = [];
  if (rails <= 1) {
    for (let i = 0; i < len; i++) pattern.push(0);
    return pattern;
  }
  const cycle = 2 * (rails - 1);
  for (let i = 0; i < len; i++) {
    const m = i % cycle;
    pattern.push(m < rails ? m : cycle - m);
  }
  return pattern;
}

function railFenceProcess(text, rails, mode = 'encrypt') {
  const clean = text.replace(/\n/g, ' ');
  const n = clean.length;
  const r = Math.max(2, Math.min(6, rails));
  const pattern = railFencePattern(n, r);
  const grid = Array.from({ length: r }, () => Array(n).fill(null));

  if (mode === 'encrypt') {
    const railBuckets = Array.from({ length: r }, () => []);
    for (let i = 0; i < n; i++) {
      const row = pattern[i];
      grid[row][i] = { char: clean[i], col: i, row };
      railBuckets[row].push({ char: clean[i], col: i, row });
    }
    const readOrder = railBuckets.flat();
    const output = readOrder.map(item => item.char).join('');
    return { output, grid, pattern, readOrder, rails: r, clean };
  } else {
    const positionsByRow = Array.from({ length: r }, () => []);
    pattern.forEach((row, col) => positionsByRow[row].push(col));
    let idx = 0;
    const readOrder = [];
    for (let row = 0; row < r; row++) {
      for (const col of positionsByRow[row]) {
        const ch = clean[idx++] || '';
        grid[row][col] = { char: ch, col, row };
        readOrder.push({ char: ch, col, row });
      }
    }
    let output = '';
    for (let col = 0; col < n; col++) {
      output += grid[pattern[col]][col]?.char || '';
    }
    return { output, grid, pattern, readOrder, rails: r, clean };
  }
}

// --- 1D. Enigma Machine (Historical Enigma I: Rotors I, II, III + UKW-B) ---
const ENIGMA_ROTORS = [
  { name: 'I', wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 16 },
  { name: 'II', wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 4 },
  { name: 'III', wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 21 }
].map(r => {
  const fwd = [...r.wiring].map(c => ALPHABET.indexOf(c));
  const inv = Array(26).fill(0);
  fwd.forEach((out, inp) => { inv[out] = inp; });
  return { ...r, fwd, inv };
});

const ENIGMA_REFLECTOR_B = [...'YRUHQSLDPXNGOKMIEBFZCWVJAT'].map(c => ALPHABET.indexOf(c));

function parsePlugboard(str) {
  const map = Array.from({ length: 26 }, (_, i) => i);
  const pairs = [];
  const used = new Set();
  const tokens = (str || '').toUpperCase().split(/[\s,]+/).filter(Boolean);
  for (const tok of tokens) {
    if (tok.length === 2 && ALPHABET.includes(tok[0]) && ALPHABET.includes(tok[1]) && tok[0] !== tok[1]) {
      const a = ALPHABET.indexOf(tok[0]);
      const b = ALPHABET.indexOf(tok[1]);
      if (!used.has(a) && !used.has(b)) {
        map[a] = b;
        map[b] = a;
        used.add(a);
        used.add(b);
        pairs.push(tok);
      }
    }
  }
  return { map, pairs };
}

function enigmaProcess(text, initPositions, plugStr) {
  const pos = [...initPositions];
  const { map: plug, pairs } = parsePlugboard(plugStr);
  const steps = [];
  let output = '';

  for (let i = 0; i < text.length; i++) {
    const up = text[i].toUpperCase();
    const inIdx = ALPHABET.indexOf(up);
    if (inIdx === -1) {
      output += text[i];
      steps.push({ index: i, isAlpha: false, inChar: text[i], outChar: text[i], posAfter: [...pos] });
      continue;
    }

    const midAtNotch = pos[1] === ENIGMA_ROTORS[1].notch;
    const rightAtNotch = pos[2] === ENIGMA_ROTORS[2].notch;
    const stepped = [false, false, true];
    if (midAtNotch) {
      pos[0] = mod(pos[0] + 1, 26);
      pos[1] = mod(pos[1] + 1, 26);
      stepped[0] = true;
      stepped[1] = true;
    } else if (rightAtNotch) {
      pos[1] = mod(pos[1] + 1, 26);
      stepped[1] = true;
    }
    pos[2] = mod(pos[2] + 1, 26);

    const p1 = plug[inIdx];
    const r3Fwd = mod(ENIGMA_ROTORS[2].fwd[mod(p1 + pos[2], 26)] - pos[2], 26);
    const r2Fwd = mod(ENIGMA_ROTORS[1].fwd[mod(r3Fwd + pos[1], 26)] - pos[1], 26);
    const r1Fwd = mod(ENIGMA_ROTORS[0].fwd[mod(r2Fwd + pos[0], 26)] - pos[0], 26);
    const refOut = ENIGMA_REFLECTOR_B[r1Fwd];
    const r1Bwd = mod(ENIGMA_ROTORS[0].inv[mod(refOut + pos[0], 26)] - pos[0], 26);
    const r2Bwd = mod(ENIGMA_ROTORS[1].inv[mod(r1Bwd + pos[1], 26)] - pos[1], 26);
    const r3Bwd = mod(ENIGMA_ROTORS[2].inv[mod(r2Bwd + pos[2], 26)] - pos[2], 26);
    const p2 = plug[r3Bwd];
    const outChar = ALPHABET[p2];
    output += outChar;

    steps.push({
      index: i,
      isAlpha: true,
      inChar: up,
      outChar,
      posAfter: [...pos],
      stepped,
      path: { inIdx, p1, r3Fwd, r2Fwd, r1Fwd, refOut, r1Bwd, r2Bwd, r3Bwd, p2 }
    });
  }
  return { output, steps, pairs };
}

// --- 1E. BigInt Modular Arithmetic (Diffie-Hellman & RSA) ---
function modPow(base, exp, modulus) {
  let b = BigInt(base) % BigInt(modulus);
  let e = BigInt(exp);
  const m = BigInt(modulus);
  let result = 1n;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % m;
    e >>= 1n;
    b = (b * b) % m;
  }
  return Number(result);
}

function gcd(a, b) {
  let x = Math.abs(a), y = Math.abs(b);
  while (y !== 0) { const t = y; y = x % y; x = t; }
  return x;
}

function modInverse(e, phi) {
  let t = 0, newT = 1;
  let r = phi, newR = e;
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1) return null;
  return t < 0 ? t + phi : t;
}

function rgbToHex([r, g, b]) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function mix2(c1, c2) {
  return [0, 1, 2].map(i => (c1[i] + c2[i]) / 2);
}
function mix3(c1, c2, c3) {
  return [0, 1, 2].map(i => (c1[i] + c2[i] + c3[i]) / 3);
}
function secretToRGB(secret, offsetHue = 0) {
  const h = mod(secret * 37 + offsetHue, 360);
  const s = 0.72, l = 0.52;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

// --- 1F. Authentic AES-128 Engine (FIPS 197) ---
const AES_SBOX = [
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16
];
const AES_RCON = [0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36];

function aesTextTo16Bytes(str) {
  const encoder = new TextEncoder();
  const raw = Array.from(encoder.encode(str || ''));
  const out = new Array(16).fill(0x20);
  for (let i = 0; i < Math.min(16, raw.length); i++) out[i] = raw[i];
  return out;
}

function aesBytesToMatrix(bytes) {
  const m = [[], [], [], []];
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) m[r][c] = bytes[c * 4 + r];
  }
  return m;
}

function aesMatrixToBytes(m) {
  const out = [];
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) out.push(m[r][c]);
  }
  return out;
}

function aesCloneMatrix(m) {
  return m.map(row => [...row]);
}

function aesXtime(b) {
  return ((b << 1) ^ ((b & 0x80) ? 0x1b : 0)) & 0xff;
}

function aesSubBytes(m) {
  return m.map(row => row.map(b => AES_SBOX[b]));
}

function aesShiftRows(m) {
  return m.map((row, r) => row.map((_, c) => row[(c + r) % 4]));
}

function aesMixColumns(m) {
  const out = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
  for (let c = 0; c < 4; c++) {
    const a0 = m[0][c], a1 = m[1][c], a2 = m[2][c], a3 = m[3][c];
    const mul2 = aesXtime;
    const mul3 = x => aesXtime(x) ^ x;
    out[0][c] = mul2(a0) ^ mul3(a1) ^ a2 ^ a3;
    out[1][c] = a0 ^ mul2(a1) ^ mul3(a2) ^ a3;
    out[2][c] = a0 ^ a1 ^ mul2(a2) ^ mul3(a3);
    out[3][c] = mul3(a0) ^ a1 ^ a2 ^ mul2(a3);
  }
  return out;
}

function aesAddRoundKey(m, keyMatrix) {
  return m.map((row, r) => row.map((b, c) => b ^ keyMatrix[r][c]));
}

function aesExpandKey(keyBytes) {
  const w = [];
  for (let i = 0; i < 4; i++) {
    w.push([keyBytes[4*i], keyBytes[4*i+1], keyBytes[4*i+2], keyBytes[4*i+3]]);
  }
  for (let i = 4; i < 44; i++) {
    let temp = [...w[i - 1]];
    if (i % 4 === 0) {
      temp = [AES_SBOX[temp[1]] ^ AES_RCON[i / 4 - 1], AES_SBOX[temp[2]], AES_SBOX[temp[3]], AES_SBOX[temp[0]]];
    }
    w.push([0,1,2,3].map(j => w[i - 4][j] ^ temp[j]));
  }
  const roundKeys = [];
  for (let round = 0; round <= 10; round++) {
    const flat = [];
    for (let col = 0; col < 4; col++) flat.push(...w[round * 4 + col]);
    roundKeys.push(aesBytesToMatrix(flat));
  }
  return roundKeys;
}

function aesRunTrace(plainBytes, keyBytes) {
  const roundKeys = aesExpandKey(keyBytes);
  const initState = aesBytesToMatrix(plainBytes);
  const r0 = aesAddRoundKey(initState, roundKeys[0]);
  const r1Sub = aesSubBytes(r0);
  const r1Shift = aesShiftRows(r1Sub);
  const r1Mix = aesMixColumns(r1Shift);
  const r1Add = aesAddRoundKey(r1Mix, roundKeys[1]);

  let st = aesCloneMatrix(r1Add);
  for (let round = 2; round <= 10; round++) {
    st = aesSubBytes(st);
    st = aesShiftRows(st);
    if (round < 10) st = aesMixColumns(st);
    st = aesAddRoundKey(st, roundKeys[round]);
  }

  return {
    roundKeys,
    stages: [
      { id: 'init', matrix: initState },
      { id: 'r0', matrix: r0, keyMatrix: roundKeys[0], prevMatrix: initState },
      { id: 'sub', matrix: r1Sub, prevMatrix: r0 },
      { id: 'shift', matrix: r1Shift, prevMatrix: r1Sub },
      { id: 'mix', matrix: r1Mix, prevMatrix: r1Shift },
      { id: 'add', matrix: r1Add, keyMatrix: roundKeys[1], prevMatrix: r1Mix },
      { id: 'final', matrix: st, prevMatrix: r1Add }
    ]
  };
}

function countDiffBits(b1, b2) {
  let x = b1 ^ b2, count = 0;
  while (x) { count += x & 1; x >>= 1; }
  return count;
}

function toHex(b) {
  return b.toString(16).toUpperCase().padStart(2, '0');
}

function toBin(b) {
  return b.toString(2).padStart(8, '0');
}

// ============================================================================
// 2. BILINGUAL I18N DICTIONARY (ENGLISH DEFAULT + KOREAN)
// ============================================================================

const I18N = {
  en: {
    pageTitle: 'Cryptography Visualizer Lab — From Classical Ciphers to Modern Encryption',
    eyebrow: 'CRYPTOGRAPHY LAB · CLASSICAL TO MODERN',
    appTitle: 'Cryptography Visualizer Lab',
    compareBtn: 'Compare All',
    closeBtn: 'Close',
    themeLight: '☀ Light',
    themeDark: '☾ Dark',
    footerNote: 'Authentic FIPS 197 AES-128 · Historical Enigma I (Rotors I–III, UKW-B) · Interactive Modular Arithmetic',
    modalTitle: 'Historical Cryptography Comparison',
    modalSub: 'How encryption design principles evolved from ancient Rome to modern internet security',
    modalCols: ['Algorithm', 'Era', 'Category', 'Core Mechanism', 'Limitation / Modern Significance'],
    compareRows: [
      ['Caesar Cipher', '1st C. BC', 'badge-c1', 'Monoalphabetic', 'Shifts every alphabet letter by a fixed offset', 'Only 25 keys — instantly broken by brute-force inspection'],
      ['Vigenère Cipher', '16th C.', 'badge-c1', 'Polyalphabetic', 'Repeats a keyword to apply position-dependent shifts', 'Defeats basic frequency analysis, yet vulnerable to Kasiski period attacks'],
      ['Rail Fence', '19th C.', 'badge-c2', 'Transposition', 'Keeps characters intact and scrambles order via zigzag rows', 'Early ancestor of diffusion; easily broken by guessing rail count'],
      ['Enigma I', '1930–40s', 'badge-c3', 'Rotor Machine', 'Stepping electro-mechanical rotors rewire circuits every keypress', 'No letter encrypts to itself; cracked at Bletchley Park using cribs'],
      ['Diffie-Hellman', '1976', 'badge-c4', 'Key Exchange', 'Agrees on a shared secret over a public channel via discrete logs', 'Foundation of TLS/HTTPS handshakes (paired with authentication)'],
      ['RSA', '1977', 'badge-c4', 'Public-Key', 'Locks with public key (e, n), unlocks only with private key (d, n)', 'Powers certificates & signatures; paired with AES for bulk data'],
      ['AES-128', '2001', 'badge-success', 'Block Cipher', 'Repeats SubBytes, ShiftRows, MixColumns, AddRoundKey on 4×4 matrix', 'Global symmetric standard with strong confusion, diffusion & avalanche']
    ],
    tabs: [
      { id: 'caesar', era: 'BC 1C', title: 'Caesar' },
      { id: 'vigenere', era: '16C', title: 'Vigenère' },
      { id: 'railfence', era: '19C', title: 'Rail Fence' },
      { id: 'enigma', era: '1930s', title: 'Enigma' },
      { id: 'dh', era: '1976', title: 'Diffie-Hellman' },
      { id: 'rsa', era: '1977', title: 'RSA' },
      { id: 'aes', era: '2001', title: 'AES-128' }
    ],
    common: {
      encrypt: 'Encrypt',
      decrypt: 'Decrypt',
      plaintext: 'Plaintext',
      ciphertext: 'Ciphertext',
      input: 'Input',
      output: 'Output',
      result: 'Result',
      prev: '◀ Prev',
      next: 'Next ▶',
      play: '▶ Step Play',
      pause: '❚❚ Pause',
      step: 'Step',
      swapToInput: 'Send output to input'
    },
    caesar: {
      badge: '1st Century BC · Monoalphabetic Substitution',
      title: 'Caesar Cipher',
      desc: 'Used by Julius Caesar for military dispatches — shifts each letter around the alphabet ring.',
      placeholder: 'e.g., HELLO ROME',
      shiftLabel: 'Shift Key',
      traceTitle: 'Letter-by-Letter Trace (click any tile or wheel letter)',
      wheelTitle: 'Interactive Dual Cipher Wheel',
      outerLegend: 'Outer Ring: Input',
      innerLegend: 'Inner Ring: Output',
      encShift: 'Encrypt Shift',
      decShift: 'Decrypt Shift',
      wheelIdle: 'Ready',
      bruteTitle: 'Why is Caesar so easy to break? — Brute-Force Cracker',
      bruteDesc: 'Because only 25 shifts exist, listing every possibility reveals the readable message immediately.',
      bruteShow: 'Crack All 25 Shifts',
      bruteHide: 'Hide',
      explainAlpha: (c, mode, shift) => `Letter <strong class="font-mono">${c.inChar}</strong> (index ${c.inIdx}) shifted by ${mode === 'encrypt' ? '+' : '−'}${shift} → (${c.inIdx} ${mode === 'encrypt' ? '+' : '−'} ${shift}) mod 26 = <strong>${c.outIdx}</strong> → <strong class="font-mono text-primary">${c.outChar}</strong>`,
      explainNonAlpha: ch => `Spaces and punctuation (<strong class="font-mono">${ch}</strong>) pass through unchanged.`,
      explainEmpty: 'Type text above to watch each letter map across the cipher wheel.'
    },
    vigenere: {
      badge: '16th Century · Polyalphabetic Substitution',
      title: 'Vigenère Cipher',
      desc: 'Known for 300 years as "le chiffre indéchiffrable" — uses a repeating keyword for varying shifts.',
      keyword: 'Keyword',
      activeKey: 'Active Key',
      swapTest: 'Test decrypt with output',
      keyStrip: 'Key',
      insightTitle: 'Key Insight:',
      insightBody: 'Unlike Caesar, the same plaintext letter (such as A or T) encrypts to different ciphertext letters depending on the aligned keyword letter, defeating simple frequency analysis.',
      tableTitle: 'Tabula Recta (26×26 Vigenère Square)',
      legendRow: 'Key (Row)',
      legendCol: 'Plaintext (Col)',
      legendCross: 'Intersection',
      explainEnc: c => `Key row <strong class="font-mono">${c.keyChar}</strong> (+${c.kIdx}) intersects plaintext column <strong class="font-mono">${c.inChar}</strong> (${c.pIdx}) → <strong class="font-mono text-primary">${c.outChar}</strong>`,
      explainDec: c => `Find ciphertext <strong class="font-mono">${c.inChar}</strong> inside key row <strong class="font-mono">${c.keyChar}</strong> (−${c.kIdx}) → column header gives plaintext <strong class="font-mono text-primary">${c.outChar}</strong>`,
      explainNonAlpha: 'Spaces and symbols do not consume a keyword letter and remain unchanged.',
      explainEmpty: 'Enter plaintext and a keyword to inspect the Tabula Recta crosshair.'
    },
    railfence: {
      badge: '19th Century · Transposition Cipher',
      title: 'Rail Fence Cipher',
      desc: 'Leaves every character unchanged — instead writes along a zigzag wave and reads row by row to scramble positions.',
      railsLabel: 'Number of Rails (Key)',
      railsUnit: r => `${r} rails`,
      swapBtn: 'Swap output & mode',
      animateBtn: '▶ Animate',
      endBtn: 'End',
      railPrefix: r => `Rail ${r}`,
      phaseWriteEnc: (w, n) => `Phase 1 (Zigzag Write): Placing plaintext along the wave (${w}/${n})`,
      phaseReadEnc: (rc, r, n) => `Phase 2 (Row Read): Reading Rail 1 → Rail ${r} left-to-right (${rc}/${n})`,
      phaseWriteDec: (w, n) => `Phase 1 (Row Fill): Filling ciphertext sequentially into rails (${w}/${n})`,
      phaseReadDec: (rc, n) => `Phase 2 (Zigzag Read): Tracing the wave to recover plaintext (${rc}/${n})`,
      partialLabel: 'Output So Far',
      partialWait: 'Phase 1: Filling the rail grid...',
      finalEncLabel: 'Final Ciphertext',
      finalDecLabel: 'Final Recovered Plaintext',
      progress: 'Progress'
    },
    enigma: {
      badge: '1930–40s · Electro-Mechanical Rotor Cipher',
      title: 'Enigma I Machine',
      desc: 'Authentic Rotors I·II·III wiring & Reflector UKW-B — feeding the ciphertext back into the same initial settings recovers the exact plaintext.',
      symBtn: 'Feed Output Back (Verify Symmetry)',
      inputLabel: 'Message (A–Z)',
      rotorsLabel: 'Initial Rotor Positions (I · II · III)',
      plugLabel: 'Plugboard Pairs',
      plugPlaceholder: 'e.g., AB CD EF',
      prevBtn: '◀ Prev Letter',
      nextBtn: 'Next Letter ▶',
      playBtn: '▶ Rotate & Play',
      circuitTitle: 'Live Round-Trip Electrical Signal Path',
      legFwd: 'Forward (Key → Reflector)',
      legRef: 'Reflector Turn',
      legBwd: 'Return (Reflector → Lamp)',
      boxRef: 'Reflector',
      boxRotor: n => `Rotor ${n}`,
      boxPlug: 'Plugboard',
      boxIO: 'Key / Lamp',
      winLbl: ch => `Win: ${ch}`,
      pairsLbl: n => `${n} pairs`,
      idleLbl: 'Idle',
      pickLabel: 'Inspect letter:',
      traceAlpha: (cur, posStr, p, A) => `<strong>Signal Trace:</strong> Key <strong class="font-mono">${cur.inChar}</strong> pressed → Rotor III steps (windows <strong class="font-mono">${posStr}</strong>) → Plugboard (${A[p.p1]}) → Rotor III (${A[p.r3Fwd]}) → Rotor II (${A[p.r2Fwd]}) → Rotor I (${A[p.r1Fwd]}) → <strong>Reflector (${A[p.refOut]})</strong> → Return through rotors & plugboard → Lamp <strong class="font-mono text-primary">${cur.outChar}</strong> lights up!`,
      traceIdle: 'Spaces pass without stepping rotors. Try typing repeated letters like AAAAA to see each press yield a completely different output.'
    },
    dh: {
      badge: '1976 · Public-Key Key Exchange',
      title: 'Diffie-Hellman Key Exchange',
      desc: 'How Alice and Bob agree on an identical secret key over an insecure channel while Eve eavesdrops on every message.',
      stageBtn: n => `Step ${n}`,
      stages: [
        'Step 1: Agree on Public Base Parameters',
        'Step 2: Choose Private Secrets & Mix Colors',
        'Step 3: Exchange Mixed Values Over Public Channel',
        'Step 4: Arrive at the Identical Shared Secret Key'
      ],
      syncNote: 'Paint Mixing Metaphor + Live Modular Arithmetic',
      presetLabel: 'Public Prime p & Generator g',
      presetTextbook: 'p=23, g=5 (Textbook Classic)',
      aliceSecret: 'Alice Secret Exponent (a)',
      bobSecret: 'Bob Secret Exponent (b)',
      aliceTitle: 'Alice (Sender)',
      bobTitle: 'Bob (Receiver)',
      eveTitle: 'Public Channel · Eve',
      eveBadge: 'Eavesdropping',
      secretBadge: (name, v) => `Secret ${name} = ${v}`,
      pubPaint: 'Common Public Paint',
      alicePaint: 'Alice Private Paint (Hidden)',
      bobPaint: 'Bob Private Paint (Hidden)',
      mixAToBob: 'Send Mixed Paint A →',
      mixBToAlice: '← Send Mixed Paint B',
      sharedKey: 'Final Shared Secret S',
      eveSaw: 'What Eve Intercepted:',
      eveNothing: 'No mixed values exchanged yet.',
      eveWhyTitle: s => `Why can't Eve compute S = ${s}?`,
      eveWhyBody: (g, A, p) => `Just as unmixing paint A (${A}) back into its exact secret tint is impractical, recovering <strong>a</strong> from <span class="font-mono">${g}^a ≡ ${A} (mod ${p})</span> (the Discrete Logarithm Problem) becomes computationally infeasible for large primes.`,
      verified: s => `<strong>Verified:</strong> (g^b)^a mod p = g^(ab) mod p = (g^a)^b mod p — both parties reach <strong>S = ${s}</strong> without ever transmitting a or b!`
    },
    rsa: {
      badge: '1977 · Asymmetric Public-Key Cryptography',
      title: 'RSA Public-Key Cryptosystem',
      desc: 'Anyone can lock a message using the Public Key (padlock), but only the holder of the Private Key can unlock it.',
      primeP: 'Secret Prime p',
      primeQ: 'Secret Prime q',
      pubE: 'Public Exponent e (coprime with φ(n))',
      step1: '① Compute Modulus n',
      step1Sub: 'Multiplying p × q is instant; factoring n back is hard',
      step2: '② Euler Totient φ(n)',
      step2Sub: 'Requires knowing secret primes p and q',
      step3: '③ Public Key (Padlock · Shared)',
      step3Sub: 'Distributed openly for encryption',
      step4: '④ Private Key (Secret Key)',
      flowTitle: 'Live Per-Character Encryption & Decryption Trace',
      msgLabel: 'Plaintext (ASCII, max 10 chars):',
      smallNWarn: n => `Current modulus n = ${n} is too small for some ASCII codes (up to 126). Choose larger primes p or q.`,
      outOfRange: 'Out of range',
      restored: 'Dec',
      card1: '1. Encode as Number (ASCII)',
      card1Sub: (m, n) => `Convert character to integer M (${m} < n=${n}).`,
      card2: (e, n) => `2. Lock with Public Key (e=${e}, n=${n})`,
      card2Sub: c => `Only ciphertext <strong>${c}</strong> travels across the network.`,
      card3: (d, n) => `3. Unlock with Private Key (d=${d}, n=${n})`,
      card3Sub: ch => `Euler's theorem restores the exact character <strong>'${ch}'</strong>!`
    },
    aes: {
      badge: '2001 · Modern Symmetric Block Cipher (FIPS 197)',
      title: 'AES-128 Round Transformations & Avalanche Effect',
      desc: 'Authentic FIPS 197 S-Box & GF(2⁸) math on a 4×4 byte state matrix, plus a live 1-bit flip Avalanche Effect lab.',
      avalancheOn: 'Avalanche Mode: ON',
      avalancheOff: 'Compare Avalanche Effect (1-Bit Flip)',
      plainLabel: '16-Byte Plaintext Block',
      keyLabel: '128-Bit Symmetric Key (16 Bytes)',
      prevStage: '◀ Prev Stage',
      nextStage: 'Next Stage ▶',
      origMatrix: 'Original Plaintext State Matrix',
      flipMatrix: 'Plaintext with Only 1 Bit Flipped (Byte #0, Bit #0)',
      prevMatrixLbl: 'Previous Stage Matrix',
      initMatrixLbl: 'Initial 16-Byte Input',
      curMatrixLbl: 'Current Result (Click any byte to inspect)',
      sameLbl: 'same',
      bitDiffLbl: (stageName, cur, pct) => `Bit difference at ${stageName}: <span class="font-mono text-primary">${cur} / 128 bits (${pct}%)</span>`,
      finalDiffLbl: (fin, pct) => `After 10 rounds: <strong class="font-mono">${fin}/128 (${pct}%)</strong>`,
      avalancheNote: 'In a strong block cipher, flipping just 1 input bit should flip ~<strong>50% (64 bits)</strong> of the output unpredictably. Step from Stage 0 to Stage 6 (10 rounds) to watch diffusion explode!',
      shiftHints: ['Row 0: no shift (0)', 'Row 1: ← shift 1 left', 'Row 2: ←← shift 2 left', 'Row 3: ←←← shift 3 left'],
      stageMeta: {
        init: ['0. Initial State', 'Loads the 16-byte (128-bit) input block column-by-column into a 4×4 byte matrix.'],
        r0: ['1. Initial AddRoundKey', 'XORs the initial state matrix with Round Key 0 before the main rounds begin.'],
        sub: ['2. SubBytes', 'Replaces every byte using the non-linear FIPS 197 S-Box lookup table to create Confusion.'],
        shift: ['3. ShiftRows', 'Cyclically shifts rows 0, 1, 2, 3 left by 0, 1, 2, 3 bytes to spread bytes across columns.'],
        mix: ['4. MixColumns', 'Multiplies each 4-byte column in Galois Field GF(2⁸) so one byte change diffuses across the whole column.'],
        add: ['5. AddRoundKey (R1)', 'XORs the mixed state with expanded Round Key 1 to finish Round 1 (AES-128 runs 10 rounds total).'],
        final: ['6. Final Ciphertext (10R)', 'Final 128-bit AES-128 ciphertext block after all 10 rounds of confusion, diffusion, and key mixing.']
      },
      cellDetail: {
        init: (r, c, idx, ch, hex, bin) => `Row ${r}, Col ${c} = input byte #${idx} ('${ch}') → hex <strong class="font-mono">0x${hex}</strong> (binary <span class="font-mono">${bin}</span>)`,
        xor: (pHex, pBin, kHex, kBin, sHex, sBin) => `<strong>AddRoundKey (XOR):</strong> previous <span class="font-mono">0x${pHex}</span> (${pBin}) ⊕ round key <span class="font-mono">0x${kHex}</span> (${kBin}) = <strong class="font-mono text-primary">0x${sHex}</strong> (${sBin})`,
        sub: (pHex, hi, lo, sHex) => `<strong>SubBytes (S-Box):</strong> input <span class="font-mono">0x${pHex}</span> → S-Box[row ${hi}][col ${lo}] → <strong class="font-mono text-primary">0x${sHex}</strong>`,
        shift: (r, srcCol, valHex, c) => `<strong>ShiftRows (Row ${r} shifts left ${r}):</strong> byte <span class="font-mono">0x${valHex}</span> moved from column ${srcCol} to column ${c}.`,
        mix: (c, cols, sHex) => `<strong>MixColumns (Col ${c}):</strong> previous column [${cols}] multiplied by the GF(2⁸) MDS matrix → <strong class="font-mono text-primary">0x${sHex}</strong>`,
        final: (sHex, sBin) => `<strong>Final AES-128 Output Byte:</strong> after 10 complete rounds → <strong class="font-mono text-primary">0x${sHex}</strong> (${sBin})`
      }
    }
  },

  ko: {
    pageTitle: '암호 알고리즘 시각화 연구실 — 고전에서 현대까지',
    eyebrow: 'CRYPTOGRAPHY LAB · 고전 치환부터 현대 블록 암호까지',
    appTitle: '암호 알고리즘 시각화 연구실',
    compareBtn: '한눈에 비교',
    closeBtn: '닫기',
    themeLight: '☀ 라이트',
    themeDark: '☾ 다크',
    footerNote: 'FIPS 197 공식 AES-128 · 에니그마 I 실제 로터(I–III, UKW-B) · 인터랙티브 모듈러 연산',
    modalTitle: '역사적 암호 알고리즘 한눈에 비교',
    modalSub: '고대 로마부터 현대 인터넷 보안까지 암호 설계 철학의 발전 과정',
    modalCols: ['알고리즘', '시대', '분류', '핵심 원리', '한계 및 현대적 의의'],
    compareRows: [
      ['시저 암호', 'BC 1세기', 'badge-c1', '단일 치환', '알파벳을 고정 칸수만큼 밀어 치환', '키가 25개뿐이라 전수 조사(Brute-Force)로 즉시 해독'],
      ['비즈네르 암호', '16세기', 'badge-c1', '다중 치환', '키워드를 반복 적용해 위치마다 다른 시프트 사용', '단순 빈도 분석을 방어했으나 주기 반복으로 카시스키 공격에 취약'],
      ['레일 펜스', '19세기', 'badge-c2', '전치 암호', '글자는 유지하고 지그재그 배치 후 행 단위로 재배열', '확산(Diffusion) 개념의 시초, 레일 수 추측으로 해독 가능'],
      ['에니그마 I', '1930–40s', 'badge-c3', '기계식 로터', '매 글자마다 로터가 회전해 배선이 바뀌는 전기 회로', '자기 자신으로 암호화되지 않는 약점과 크립(Crib)으로 해독됨'],
      ['디피-헬만', '1976', 'badge-c4', '키 교환', '도청되는 채널에서 이산 대수 난제로 공통 비밀키 합의', 'TLS/HTTPS 보안 핸드셰이크의 기반 (인증과 결합해 MITM 방어)'],
      ['RSA', '1977', 'badge-c4', '비대칭 공개키', '공개키(e, n)로 잠그고 개인키(d, n)로만 푸는 소인수분해 암호', '디지털 서명·인증서 표준 (대용량 암호화는 AES와 함께 사용)'],
      ['AES-128', '2001', 'badge-success', '현대 블록 암호', '4×4 행렬에 SubBytes·ShiftRows·MixColumns·AddRoundKey 반복', '전 세계 표준 대칭키 암호, 강력한 혼돈·확산·눈사태 효과']
    ],
    tabs: [
      { id: 'caesar', era: 'BC 1C', title: '시저 암호' },
      { id: 'vigenere', era: '16C', title: '비즈네르' },
      { id: 'railfence', era: '19C', title: '레일 펜스' },
      { id: 'enigma', era: '1930s', title: '에니그마' },
      { id: 'dh', era: '1976', title: '디피-헬만' },
      { id: 'rsa', era: '1977', title: 'RSA' },
      { id: 'aes', era: '2001', title: 'AES-128' }
    ],
    common: {
      encrypt: '암호화',
      decrypt: '복호화',
      plaintext: '평문',
      ciphertext: '암호문',
      input: '입력',
      output: '출력',
      result: '결과',
      prev: '◀ 이전',
      next: '다음 ▶',
      play: '▶ 단계 재생',
      pause: '❚❚ 정지',
      step: '단계',
      swapToInput: '출력값을 입력으로 보내기'
    },
    caesar: {
      badge: 'BC 1세기 · 단일 치환 암호',
      title: '시저 암호 (Caesar Cipher)',
      desc: '율리우스 카이사르가 군사 전령에 사용한 알파벳 이동 암호입니다.',
      placeholder: '예: HELLO ROME',
      shiftLabel: '이동 칸수 (Shift Key)',
      traceTitle: '글자별 변환 추적 (타일 또는 원판 글자 클릭)',
      wheelTitle: '인터랙티브 이중 회전 암호 원판',
      outerLegend: '바깥 링: 입력',
      innerLegend: '안쪽 링: 출력',
      encShift: '암호화 시프트',
      decShift: '복호화 시프트',
      wheelIdle: '대기 중',
      bruteTitle: '왜 시저 암호는 쉽게 깨질까? — 전수 조사(Brute-Force) 해독기',
      bruteDesc: '가능한 키가 25개뿐이라 모든 경우를 나열하면 의미 있는 문장이 즉시 드러납니다.',
      bruteShow: '25가지 모두 해독해 보기',
      bruteHide: '접기',
      explainAlpha: (c, mode, shift) => `입력 글자 <strong class="font-mono">${c.inChar}</strong>(알파벳 ${c.inIdx}번)를 ${mode === 'encrypt' ? '+' : '−'}${shift}칸 이동 → (${c.inIdx} ${mode === 'encrypt' ? '+' : '−'} ${shift}) mod 26 = <strong>${c.outIdx}</strong> → 출력 <strong class="font-mono text-primary">${c.outChar}</strong>`,
      explainNonAlpha: ch => `공백 또는 특수문자(<strong class="font-mono">${ch}</strong>)는 치환하지 않고 그대로 유지합니다.`,
      explainEmpty: '영문 텍스트를 입력하면 글자별 치환 과정을 원판 위에서 확인할 수 있습니다.'
    },
    vigenere: {
      badge: '16세기 · 다중 치환 암호',
      title: '비즈네르 암호 (Vigenère Cipher)',
      desc: '300년간 "해독 불가능한 암호"로 불렸던 키워드 기반 다중 시프트 암호입니다.',
      keyword: '키워드',
      activeKey: '적용된 키',
      swapTest: '출력값으로 복호화 테스트',
      keyStrip: '반복키',
      insightTitle: '핵심 포인트:',
      insightBody: '같은 평문 글자(예: A, T)라도 반복되는 키 위치에 따라 매번 다른 암호문 글자로 변환되어 단순 빈도 분석을 무력화합니다.',
      tableTitle: '비즈네르 사각표 (Tabula Recta 26×26)',
      legendRow: '키 (행)',
      legendCol: '평문 (열)',
      legendCross: '교차점',
      explainEnc: c => `키 행 <strong class="font-mono">${c.keyChar}</strong>(+${c.kIdx})와 평문 열 <strong class="font-mono">${c.inChar}</strong>(${c.pIdx})이 교차하는 칸 → <strong class="font-mono text-primary">${c.outChar}</strong>`,
      explainDec: c => `키 행 <strong class="font-mono">${c.keyChar}</strong>(−${c.kIdx})에서 암호문 <strong class="font-mono">${c.inChar}</strong>을 찾으면 열 헤더가 평문 <strong class="font-mono text-primary">${c.outChar}</strong>`,
      explainNonAlpha: '공백과 기호는 키를 소모하지 않고 그대로 유지합니다.',
      explainEmpty: '평문과 키워드를 입력하면 사각표 교차점을 확인할 수 있습니다.'
    },
    railfence: {
      badge: '19세기 · 전치(Transposition) 암호',
      title: '레일 펜스 암호 (Rail Fence Cipher)',
      desc: '글자를 바꾸지 않고 울타리 파형으로 배치한 뒤 행 순서대로 읽어 위치를 뒤섞습니다.',
      railsLabel: '레일 개수 (키)',
      railsUnit: r => `${r}개`,
      swapBtn: '출력값으로 전환',
      animateBtn: '▶ 애니메이션',
      endBtn: '끝',
      railPrefix: r => `레일 ${r}`,
      phaseWriteEnc: (w, n) => `1단계 (배치): 평문을 지그재그 파형으로 배치 (${w}/${n})`,
      phaseReadEnc: (rc, r, n) => `2단계 (추출): 레일 1 → 레일 ${r} 순으로 가로로 읽기 (${rc}/${n})`,
      phaseWriteDec: (w, n) => `1단계 (채우기): 암호문을 레일 1부터 순서대로 채움 (${w}/${n})`,
      phaseReadDec: (rc, n) => `2단계 (복원): 지그재그 경로를 따라 평문 읽기 (${rc}/${n})`,
      partialLabel: '현재까지 추출된 결과',
      partialWait: '1단계: 격자에 글자를 배치하는 중...',
      finalEncLabel: '최종 완성 암호문',
      finalDecLabel: '최종 복원 평문',
      progress: '진행'
    },
    enigma: {
      badge: '1930–40년대 · 전자기계식 로터 암호',
      title: '에니그마 머신 (Enigma I)',
      desc: '실제 로터 I·II·III 배선과 반사판(UKW-B) 구현 — 암호문을 같은 초기 설정에 넣으면 원문이 완벽히 복원됩니다.',
      symBtn: '출력값 다시 넣어 대칭성 확인',
      inputLabel: '입력 메시지 (영문)',
      rotorsLabel: '초기 로터 위치 (I · II · III)',
      plugLabel: '플러그보드 쌍',
      plugPlaceholder: '예: AB CD EF',
      prevBtn: '◀ 이전 글자',
      nextBtn: '다음 글자 ▶',
      playBtn: '▶ 로터 회전 재생',
      circuitTitle: '실시간 전기 신호 왕복 회로도',
      legFwd: '정방향 (키→반사판)',
      legRef: '반사',
      legBwd: '역방향 (반사판→램프)',
      boxRef: '반사판',
      boxRotor: n => `로터 ${n}`,
      boxPlug: '플러그보드',
      boxIO: '키/램프',
      winLbl: ch => `창: ${ch}`,
      pairsLbl: n => `${n}쌍 연결`,
      idleLbl: '대기',
      pickLabel: '글자 선택:',
      traceAlpha: (cur, posStr, p, A) => `<strong>신호 추적:</strong> 키 <strong class="font-mono">${cur.inChar}</strong> 누름 → 로터 III 회전(현재 창 <strong class="font-mono">${posStr}</strong>) → 플러그보드(${A[p.p1]}) → 로터 III(${A[p.r3Fwd]}) → 로터 II(${A[p.r2Fwd]}) → 로터 I(${A[p.r1Fwd]}) → <strong>반사판(${A[p.refOut]})</strong> → 역방향 통과 → 램프 <strong class="font-mono text-primary">${cur.outChar}</strong> 점등!`,
      traceIdle: '공백은 로터를 회전시키지 않고 통과합니다. AAAAA처럼 같은 글자를 연속 입력해 매번 다른 결과가 나오는 것을 확인해 보세요.'
    },
    dh: {
      badge: '1976 · 공개키 키 교환 프로토콜',
      title: '디피-헬만 키 교환 (Diffie-Hellman)',
      desc: '도청자 Eve가 모든 대화를 엿듣는 공개 네트워크에서 Alice와 Bob이 비밀리에 같은 열쇠를 만드는 원리입니다.',
      stageBtn: n => `${n}단계`,
      stages: [
        '1단계: 공개 기준값 합의',
        '2단계: 각자의 비밀키 생성 및 혼합',
        '3단계: 공개 채널로 혼합값 교환 (도청 가능)',
        '4단계: 동일한 최종 공유 비밀키 완성'
      ],
      syncNote: '물감 혼합 비유 + 실제 모듈러 연산 동기화',
      presetLabel: '공개 소수 p & 원시근 g',
      presetTextbook: 'p=23, g=5 (교과서 기본)',
      aliceSecret: 'Alice 비밀 지수 (a)',
      bobSecret: 'Bob 비밀 지수 (b)',
      aliceTitle: 'Alice (송신자)',
      bobTitle: 'Bob (수신자)',
      eveTitle: '공개 채널 · 도청자 Eve',
      eveBadge: '모두 감청 중',
      secretBadge: (name, v) => `비밀 ${name} = ${v}`,
      pubPaint: '공개 물감 (공통)',
      alicePaint: 'Alice 비밀 물감 (비공개)',
      bobPaint: 'Bob 비밀 물감 (비공개)',
      mixAToBob: '혼합 물감 A 전송 →',
      mixBToAlice: '← 혼합 물감 B 전송',
      sharedKey: '최종 공유 비밀키 S',
      eveSaw: 'Eve가 가로챈 정보:',
      eveNothing: '아직 교환된 메시지가 없습니다.',
      eveWhyTitle: s => `왜 Eve는 최종 키(${s})를 못 구할까?`,
      eveWhyBody: (g, A, p) => `섞인 물감 A(${A})에서 원래 비밀 물감을 분리하기 어렵듯, 큰 소수에서는 <span class="font-mono">${g}^a ≡ ${A} (mod ${p})</span>로부터 <strong>a</strong>를 역산하는 것(이산 대수 문제)이 계산적으로 불가능하기 때문입니다.`,
      verified: s => `<strong>검증 완료:</strong> (g^b)^a mod p = g^(ab) mod p = (g^a)^b mod p — 비밀 a, b를 한 번도 전송하지 않고 양쪽 모두 <strong>S = ${s}</strong>에 도달했습니다!`
    },
    rsa: {
      badge: '1977 · 비대칭 공개키 암호',
      title: 'RSA 공개키 암호',
      desc: '누구나 볼 수 있는 공개키(자물쇠)로 잠그고, 오직 개인키(열쇠)를 가진 수신자만 풀 수 있는 비대칭 구조입니다.',
      primeP: '비밀 소수 p',
      primeQ: '비밀 소수 q',
      pubE: '공개 지수 e (φ(n)과 서로소)',
      step1: '① 모듈러스 n 계산',
      step1Sub: '곱하기는 쉽지만 소인수분해는 매우 어려움',
      step2: '② 오일러 피 함수 φ(n)',
      step2Sub: '비밀 소수 p, q를 알아야만 계산 가능',
      step3: '③ 공개키 (자물쇠 · 배포)',
      step3Sub: '누구나 암호화에 사용 가능',
      step4: '④ 개인키 (열쇠 · 절대 비밀)',
      flowTitle: '문자별 암호화 · 복호화 실시간 추적',
      msgLabel: '평문 (영문/숫자, 최대 10자):',
      smallNWarn: n => `현재 n = ${n}이 작아 일부 ASCII 코드(최대 126)를 표현할 수 없습니다. 더 큰 소수 p, q를 선택해 주세요.`,
      outOfRange: '범위초과',
      restored: '복원',
      card1: '1. 평문 숫자화 (ASCII)',
      card1Sub: (m, n) => `문자를 숫자 M (${m} < n=${n})으로 변환합니다.`,
      card2: (e, n) => `2. 공개키 (e=${e}, n=${n})로 잠금`,
      card2Sub: c => `암호문 <strong>${c}</strong>만 공개 채널로 전송됩니다.`,
      card3: (d, n) => `3. 개인키 (d=${d}, n=${n})로 해제`,
      card3Sub: ch => `오일러 정리에 의해 원래 문자 <strong>'${ch}'</strong>로 완벽 복원!`
    },
    aes: {
      badge: '2001 · 현대 표준 블록 암호 (FIPS 197)',
      title: 'AES-128 라운드 변환 & 눈사태 효과',
      desc: '실제 FIPS 197 S-Box와 GF(2⁸) 연산으로 4×4 상태 행렬이 변환되는 과정과 1비트 반전의 파급력을 확인합니다.',
      avalancheOn: '눈사태 효과 비교 켜짐',
      avalancheOff: '눈사태 효과(1비트 반전) 비교',
      plainLabel: '16바이트 평문 블록',
      keyLabel: '128비트 대칭키 (16바이트)',
      prevStage: '◀ 이전 단계',
      nextStage: '다음 단계 ▶',
      origMatrix: '원본 평문 상태 행렬',
      flipMatrix: '딱 1비트만 반전시킨 평문 (Byte #0, Bit #0)',
      prevMatrixLbl: '이전 단계 행렬',
      initMatrixLbl: '초기 입력 평문 (16바이트)',
      curMatrixLbl: '현재 단계 결과 (셀 클릭하여 상세 분석)',
      sameLbl: '동일',
      bitDiffLbl: (stageName, cur, pct) => `현재 단계(${stageName}) 비트 차이: <span class="font-mono text-primary">${cur} / 128 비트 (${pct}%)</span>`,
      finalDiffLbl: (fin, pct) => `10라운드 최종 차이: <strong class="font-mono">${fin}/128 (${pct}%)</strong>`,
      avalancheNote: '이상적인 블록 암호는 입력이 단 1비트만 바뀌어도 출력 비트의 약 <strong>50%(64비트)</strong>가 무작위로 뒤집혀야 합니다. 0단계에서 6단계(10라운드)로 넘기며 확산 속도를 관찰해 보세요!',
      shiftHints: ['0행: 이동 없음 (0칸)', '1행: ← 왼쪽 1칸 순환', '2행: ←← 왼쪽 2칸 순환', '3행: ←←← 왼쪽 3칸 순환'],
      stageMeta: {
        init: ['0. 초기 평문 행렬', '16바이트(128비트) 입력을 열(Column) 우선 순서로 4×4 바이트 행렬에 배치합니다.'],
        r0: ['1. 초기 AddRoundKey', '초기 상태 행렬과 0번 라운드 키를 바이트별 XOR 연산하여 암호화를 시작합니다.'],
        sub: ['2. SubBytes (치환)', '모든 바이트를 비선형 S-Box 표로 치환해 입력·출력의 선형 관계를 깨뜨리는 혼돈(Confusion)을 만듭니다.'],
        shift: ['3. ShiftRows (행 이동)', '0~3행을 각각 0, 1, 2, 3칸 왼쪽으로 순환 이동해 열 간 바이트를 분산합니다.'],
        mix: ['4. MixColumns (열 혼합)', '각 열의 4바이트를 유한체 GF(2⁸) 행렬로 곱해 한 바이트 변화가 열 전체로 퍼지는 확산(Diffusion)을 일으킵니다.'],
        add: ['5. AddRoundKey (1R)', '확장된 1번 라운드 키와 XOR하여 1라운드를 마칩니다. AES-128은 총 10라운드를 반복합니다.'],
        final: ['6. 최종 암호문 (10R)', '총 10라운드를 모두 거친 최종 128비트 AES-128 암호문 블록입니다.']
      },
      cellDetail: {
        init: (r, c, idx, ch, hex, bin) => `행 ${r}, 열 ${c} = 입력 ${idx}번 바이트 ('${ch}') → 16진수 <strong class="font-mono">0x${hex}</strong> (2진수 <span class="font-mono">${bin}</span>)`,
        xor: (pHex, pBin, kHex, kBin, sHex, sBin) => `<strong>AddRoundKey (XOR):</strong> 이전 값 <span class="font-mono">0x${pHex}</span> (${pBin}) ⊕ 라운드키 <span class="font-mono">0x${kHex}</span> (${kBin}) = <strong class="font-mono text-primary">0x${sHex}</strong> (${sBin})`,
        sub: (pHex, hi, lo, sHex) => `<strong>SubBytes (S-Box 치환):</strong> 입력 <span class="font-mono">0x${pHex}</span> → S-Box[행 ${hi}][열 ${lo}] → <strong class="font-mono text-primary">0x${sHex}</strong>`,
        shift: (r, srcCol, valHex, c) => `<strong>ShiftRows (행 ${r}은 왼쪽 ${r}칸 이동):</strong> 이전 열 ${srcCol}의 값 <span class="font-mono">0x${valHex}</span>이 현재 열 ${c}로 이동했습니다.`,
        mix: (c, cols, sHex) => `<strong>MixColumns (열 ${c} 혼합):</strong> 이전 열 [${cols}]가 GF(2⁸) 행렬과 곱해져 <strong class="font-mono text-primary">0x${sHex}</strong>을 생성합니다.`,
        final: (sHex, sBin) => `<strong>최종 AES-128 출력:</strong> 10라운드를 모두 거친 최종 바이트 <strong class="font-mono text-primary">0x${sHex}</strong> (${sBin})`
      }
    }
  }
};

// ============================================================================
// 3. STATE & INITIALIZATION FROM URL / LOCALSTORAGE
// ============================================================================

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

const state = {
  lang: params.get('lang') === 'ko' ? 'ko' : (params.get('lang') === 'en' ? 'en' : (savedLang === 'ko' ? 'ko' : 'en')),
  theme: params.get('theme') === 'light' ? 'light' : (params.get('theme') === 'dark' ? 'dark' : (savedTheme === 'light' ? 'light' : 'dark')),
  activeAlgo: ['caesar', 'vigenere', 'railfence', 'enigma', 'dh', 'rsa', 'aes'].includes(params.get('algo')) ? params.get('algo') : 'caesar',
  playTimer: null,
  caesar: { text: 'HELLO ROME', shift: 3, mode: 'encrypt', step: 0, showBrute: params.get('brute') === '1' },
  vigenere: { text: 'ATTACK AT DAWN', key: 'LEMON', mode: 'encrypt', step: 0 },
  railfence: { text: 'WE ARE DISCOVERED', rails: 3, mode: 'encrypt', step: 17 },
  enigma: { text: 'HELLO ENIGMA', initPos: [0, 0, 0], plugboard: 'AB CD EF', step: 0 },
  dh: { presetIdx: 0, aliceSecret: 6, bobSecret: 15, stage: 4 },
  rsa: { p: 17, q: 19, e: 5, text: 'CRYPTO', selectedIdx: 0 },
  aes: {
    text: 'CRYPTO VISUALIZE',
    key: 'SECRET KEY 12345',
    stageIdx: params.get('avalanche') === '1' ? 6 : 2,
    selectedCell: { r: 1, c: 2 },
    avalancheMode: params.get('avalanche') === '1',
    flipByteIdx: 0,
    flipBitIdx: 0
  }
};

function t() {
  return I18N[state.lang];
}

function stopAutoPlay() {
  if (state.playTimer) {
    clearInterval(state.playTimer);
    state.playTimer = null;
  }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function applyTheme() {
  document.documentElement.classList.toggle('light', state.theme === 'light');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', state.theme === 'light' ? '#f6f8fb' : '#0c1220');
  const btn = document.getElementById('btn-theme');
  if (btn) btn.textContent = state.theme === 'light' ? t().themeDark : t().themeLight;
}

function renderChrome() {
  const dict = t();
  document.documentElement.lang = state.lang;
  document.title = dict.pageTitle;
  document.getElementById('hdr-eyebrow').textContent = dict.eyebrow;
  document.getElementById('hdr-title').textContent = dict.appTitle;
  document.getElementById('hdr-compare-label').textContent = dict.compareBtn;
  document.getElementById('footer-note').textContent = dict.footerNote;
  document.getElementById('modal-title').textContent = dict.modalTitle;
  document.getElementById('modal-sub').textContent = dict.modalSub;
  document.getElementById('btn-close-compare').textContent = dict.closeBtn;
  document.getElementById('lang-en').classList.toggle('active', state.lang === 'en');
  document.getElementById('lang-ko').classList.toggle('active', state.lang === 'ko');
  applyTheme();
  renderCompareTable();
}

function renderCompareTable() {
  const dict = t();
  const wrap = document.getElementById('modal-table-wrap');
  wrap.innerHTML = `
    <table class="compare-table">
      <thead>
        <tr>${dict.modalCols.map(c => `<th>${c}</th>`).join('')}</tr>
      </thead>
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
  `;
}

function renderTabs() {
  const container = document.getElementById('algo-tabs');
  container.innerHTML = t().tabs.map(a => `
    <button data-algo="${a.id}" class="algo-tab ${state.activeAlgo === a.id ? 'active' : ''}">
      <span class="era-tag">${a.era}</span>
      <span>${a.title}</span>
    </button>
  `).join('');

  container.querySelectorAll('button[data-algo]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoPlay();
      state.activeAlgo = btn.dataset.algo;
      renderTabs();
      renderWorkspace();
    });
  });
}

function renderWorkspace() {
  const ws = document.getElementById('workspace');
  switch (state.activeAlgo) {
    case 'caesar': renderCaesar(ws); break;
    case 'vigenere': renderVigenere(ws); break;
    case 'railfence': renderRailFence(ws); break;
    case 'enigma': renderEnigma(ws); break;
    case 'dh': renderDiffieHellman(ws); break;
    case 'rsa': renderRSA(ws); break;
    case 'aes': renderAES(ws); break;
  }
}

// ============================================================================
// 4. CAESAR CIPHER VIEW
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
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isActive ? 15 : 12}"
          fill="${isActive ? 'var(--primary)' : 'transparent'}" />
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
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isActive ? 14 : 11}"
          fill="${isActive ? 'var(--chart-2)' : 'transparent'}" />
        <text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
          transform="rotate(${(-rotDeg).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})"
          font-size="12" font-weight="${isActive ? '800' : '600'}"
          fill="${isActive ? 'var(--primary-fg)' : 'var(--fg-muted)'}">${ch}</text>
      </g>
    `;
  }).join('');

  let pointerLine = '';
  if (cur && cur.isAlpha) {
    const ang = (cur.inIdx * 360 / 26 - 90) * Math.PI / 180;
    const x1 = cx + (outerR - 16) * Math.cos(ang);
    const y1 = cy + (outerR - 16) * Math.sin(ang);
    const x2 = cx + (innerR + 15) * Math.cos(ang);
    const y2 = cy + (innerR + 15) * Math.sin(ang);
    pointerLine = `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" />`;
  }

  const ticks = Array.from({ length: 26 }, (_, i) => {
    const ang = ((i + 0.5) * 360 / 26 - 90) * Math.PI / 180;
    return `<line x1="${(cx + 156 * Math.cos(ang)).toFixed(1)}" y1="${(cy + 156 * Math.sin(ang)).toFixed(1)}" x2="${(cx + 196 * Math.cos(ang)).toFixed(1)}" y2="${(cy + 196 * Math.sin(ang)).toFixed(1)}" stroke="var(--border-subtle)" stroke-width="1" />`;
  }).join('');

  const explanation = cur
    ? (cur.isAlpha ? d.explainAlpha(cur, cs.mode, cs.shift) : d.explainNonAlpha(escapeHtml(cur.inChar)))
    : d.explainEmpty;

  ws.innerHTML = `
    <div class="grid-split-12">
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
          <div class="stack-sm">
            <div class="row">
              <span class="text-xs muted" style="width:42px;flex-shrink:0;">${cm.input}</span>
              <div class="tile-strip">
                ${steps.map((st, idx) => `<button data-cs-step="${idx}" class="char-tile ${idx === cs.step ? 'active' : idx < cs.step ? 'processed' : ''}">${st.inChar === ' ' ? '␣' : escapeHtml(st.inChar)}</button>`).join('')}
              </div>
            </div>
            <div class="row">
              <span class="text-xs muted" style="width:42px;flex-shrink:0;">${cm.output}</span>
              <div class="tile-strip">
                ${steps.map((st, idx) => `<button data-cs-step="${idx}" class="char-tile ${idx === cs.step ? 'active' : idx < cs.step ? 'processed' : ''}">${st.outChar === ' ' ? '␣' : escapeHtml(st.outChar)}</button>`).join('')}
              </div>
            </div>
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
            <circle cx="${cx}" cy="${cy}" r="198" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5" />
            <circle cx="${cx}" cy="${cy}" r="156" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5" />
            ${ticks}
            ${outerLabels}
            <circle cx="${cx}" cy="${cy}" r="146" fill="color-mix(in srgb, var(--chart-2) 7%, var(--bg))" stroke="var(--border)" stroke-width="1.5" />
            <g class="wheel-inner-group" style="transform: rotate(${rotDeg.toFixed(3)}deg);">${innerLabels}</g>
            <circle cx="${cx}" cy="${cy}" r="96" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5" />
            ${pointerLine}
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
  ws.querySelectorAll('[data-cs-step]').forEach(el => {
    el.onclick = () => { stopAutoPlay(); cs.step = Number(el.dataset.csStep); renderCaesar(ws); };
  });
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

// ============================================================================
// 5. VIGENERE CIPHER VIEW
// ============================================================================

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
    <div class="grid-split-12">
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
          <div style="grid-column: span 2;">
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

        <div class="stack-sm">
          <div class="row">
            <span class="text-xs muted" style="width:44px;flex-shrink:0;">${cm.input}</span>
            <div class="tile-strip">${steps.map((s, i) => `<button data-vg-step="${i}" class="char-tile ${i === vg.step ? 'active' : i < vg.step ? 'processed' : ''}">${s.inChar === ' ' ? '␣' : escapeHtml(s.inChar)}</button>`).join('')}</div>
          </div>
          <div class="row">
            <span class="text-xs muted" style="width:44px;flex-shrink:0;">${d.keyStrip}</span>
            <div class="tile-strip">${steps.map((s, i) => `<button data-vg-step="${i}" class="char-tile text-c1 ${i === vg.step ? 'active' : ''}">${s.keyChar}</button>`).join('')}</div>
          </div>
          <div class="row">
            <span class="text-xs muted" style="width:44px;flex-shrink:0;">${cm.output}</span>
            <div class="tile-strip">${steps.map((s, i) => `<button data-vg-step="${i}" class="char-tile ${i === vg.step ? 'active' : i < vg.step ? 'processed' : ''}">${s.outChar === ' ' ? '␣' : escapeHtml(s.outChar)}</button>`).join('')}</div>
          </div>
        </div>

        <div class="subtle-box text-xs">${expText}</div>
        <div class="text-xs muted"><strong style="color:var(--fg)">${d.insightTitle}</strong> ${d.insightBody}</div>
      </section>

      <section class="card stack-sm">
        <div class="row-between">
          <h3 class="section-h3">${d.tableTitle}</h3>
          <div class="row text-xs muted">
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-1)"></span>${d.legendRow}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--chart-2)"></span>${d.legendCol}</span>
            <span class="row" style="gap:5px;"><span class="legend-dot" style="background:var(--primary)"></span>${d.legendCross}</span>
          </div>
        </div>
        <div class="matrix-scroll">
          <table class="vig-table">
            <thead>${matrixHeader}</thead>
            <tbody>${matrixRows}</tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  document.getElementById('vg-enc').onclick = () => { stopAutoPlay(); vg.mode = 'encrypt'; renderVigenere(ws); };
  document.getElementById('vg-dec').onclick = () => { stopAutoPlay(); vg.mode = 'decrypt'; renderVigenere(ws); };
  document.getElementById('vg-swap').onclick = () => { stopAutoPlay(); vg.text = output; vg.mode = vg.mode === 'encrypt' ? 'decrypt' : 'encrypt'; vg.step = 0; renderVigenere(ws); };
  document.getElementById('vg-input').oninput = e => {
    stopAutoPlay(); vg.text = e.target.value; renderVigenere(ws);
    const el = document.getElementById('vg-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('vg-key').oninput = e => {
    stopAutoPlay(); vg.key = e.target.value; renderVigenere(ws);
    const el = document.getElementById('vg-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('vg-prev').onclick = () => { stopAutoPlay(); vg.step = Math.max(0, vg.step - 1); renderVigenere(ws); };
  document.getElementById('vg-next').onclick = () => { stopAutoPlay(); vg.step = Math.min(Math.max(0, steps.length - 1), vg.step + 1); renderVigenere(ws); };
  document.getElementById('vg-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderVigenere(ws); return; }
    if (!steps.length) return;
    if (vg.step >= steps.length - 1) vg.step = 0;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'vigenere') { stopAutoPlay(); return; }
      if (vg.step < steps.length - 1) { vg.step++; renderVigenere(ws); }
      else { stopAutoPlay(); renderVigenere(ws); }
    }, 700);
    renderVigenere(ws);
  };
  ws.querySelectorAll('[data-vg-step]').forEach(el => {
    el.onclick = () => { stopAutoPlay(); vg.step = Number(el.dataset.vgStep); renderVigenere(ws); };
  });
}

// ============================================================================
// 6. RAIL FENCE CIPHER VIEW
// ============================================================================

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
    return `
      <line x1="${padX - 10}" y1="${y}" x2="${svgW - 20}" y2="${y}" stroke="var(--border-subtle)" stroke-width="1.5" stroke-dasharray="4 4" />
      <text x="10" y="${y}" dominant-baseline="central" font-size="12" font-weight="700" fill="${railColors[r % railColors.length]}">${d.railPrefix(r + 1)}</text>
    `;
  }).join('');

  const writeCount = Math.min(n, rf.step);
  const readCount = Math.max(0, rf.step - n);

  const zigPoints = [];
  for (let col = 0; col < (rf.mode === 'encrypt' ? writeCount : n); col++) {
    const x = padX + col * cellW + cellW / 2;
    const y = padY + res.pattern[col] * cellH + cellH / 2;
    zigPoints.push(`${x},${y}`);
  }
  const zigLine = zigPoints.length > 1
    ? `<polyline points="${zigPoints.join(' ')}" fill="none" stroke="var(--border)" stroke-width="2.5" stroke-linejoin="round" />`
    : '';

  let nodesSvg = '';
  for (let col = 0; col < n; col++) {
    const row = res.pattern[col];
    const x = padX + col * cellW + cellW / 2;
    const y = padY + row * cellH + cellH / 2;
    const ch = res.grid[row][col]?.char || '';

    let visible = false, isCurrent = false, isReadDone = false;
    if (rf.mode === 'encrypt') {
      visible = col < writeCount;
      if (rf.step <= n) isCurrent = col === writeCount - 1;
      else {
        const readIdx = res.readOrder.findIndex(item => item.col === col && item.row === row);
        isReadDone = readIdx < readCount;
        isCurrent = readIdx === readCount - 1;
      }
    } else {
      const fillIdx = res.readOrder.findIndex(item => item.col === col && item.row === row);
      visible = fillIdx < writeCount;
      if (rf.step <= n) isCurrent = fillIdx === writeCount - 1;
      else {
        isReadDone = col < readCount;
        isCurrent = col === readCount - 1;
      }
    }

    const color = railColors[row % railColors.length];
    if (!visible) {
      nodesSvg += `<circle cx="${x}" cy="${y}" r="12" fill="var(--bg)" stroke="var(--border)" stroke-width="1.5" stroke-dasharray="2 2" />`;
    } else {
      const fill = isCurrent ? 'var(--primary)' : isReadDone ? color : 'var(--surface)';
      const textFill = (isCurrent || isReadDone) ? 'var(--primary-fg)' : 'var(--fg)';
      nodesSvg += `
        <g>
          <circle cx="${x}" cy="${y}" r="${isCurrent ? 17 : 15}" fill="${fill}" stroke="${isCurrent ? 'var(--primary)' : color}" stroke-width="2" />
          <text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" font-family="ui-monospace, monospace" fill="${textFill}">${ch === ' ' ? '␣' : escapeHtml(ch)}</text>
        </g>
      `;
    }
  }

  const partialOutput = rf.step <= n ? d.partialWait : res.output.slice(0, readCount);
  const phaseLabel = rf.step <= n
    ? (rf.mode === 'encrypt' ? d.phaseWriteEnc(writeCount, n) : d.phaseWriteDec(writeCount, n))
    : (rf.mode === 'encrypt' ? d.phaseReadEnc(readCount, res.rails, n) : d.phaseReadDec(readCount, n));

  ws.innerHTML = `
    <div class="stack-md">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c2">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="seg-group">
            <button id="rf-enc" class="seg-btn ${rf.mode === 'encrypt' ? 'active' : ''}">${cm.encrypt}</button>
            <button id="rf-dec" class="seg-btn ${rf.mode === 'decrypt' ? 'active' : ''}">${cm.decrypt}</button>
          </div>
        </div>

        <div class="grid-rf-controls">
          <div>
            <div class="row-between" style="margin-bottom:4px;">
              <label for="rf-input" class="field-label" style="margin:0;">${rf.mode === 'encrypt' ? cm.plaintext : cm.ciphertext}</label>
              <button id="rf-swap" class="link-btn">${d.swapBtn}</button>
            </div>
            <input id="rf-input" type="text" maxlength="26" value="${escapeHtml(rf.text)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;">
              <span class="muted font-bold">${d.railsLabel}</span>
              <span class="font-mono font-bold tabular">${d.railsUnit(rf.rails)}</span>
            </div>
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
        <div class="row-between text-xs">
          <span class="font-bold">${phaseLabel}</span>
          <span class="font-mono tabular muted">${d.progress} ${rf.step} / ${totalSteps}</span>
        </div>
        <div class="matrix-scroll">
          <svg viewBox="0 0 ${svgW} ${svgH}" style="min-width:${svgW}px;height:${svgH}px;display:block;margin:0 auto;user-select:none;">
            ${railGuides}
            ${zigLine}
            ${nodesSvg}
          </svg>
        </div>
        <div class="grid-2 divider-top">
          <div class="subtle-box">
            <div class="text-xs muted">${d.partialLabel}</div>
            <div class="font-mono font-bold text-sm tracking-wide" style="margin-top:4px;word-break:break-all;">${escapeHtml(partialOutput || '—')}</div>
          </div>
          <div class="subtle-box">
            <div class="text-xs muted">${rf.mode === 'encrypt' ? d.finalEncLabel : d.finalDecLabel}</div>
            <div class="font-mono font-bold text-sm tracking-wide text-primary" style="margin-top:4px;word-break:break-all;">${escapeHtml(res.output)}</div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('rf-enc').onclick = () => { stopAutoPlay(); rf.mode = 'encrypt'; rf.step = res.clean.length * 2; renderRailFence(ws); };
  document.getElementById('rf-dec').onclick = () => { stopAutoPlay(); rf.mode = 'decrypt'; rf.step = res.clean.length * 2; renderRailFence(ws); };
  document.getElementById('rf-swap').onclick = () => { stopAutoPlay(); rf.text = res.output; rf.mode = rf.mode === 'encrypt' ? 'decrypt' : 'encrypt'; rf.step = rf.text.length * 2; renderRailFence(ws); };
  document.getElementById('rf-input').oninput = e => {
    stopAutoPlay(); rf.text = e.target.value; rf.step = rf.text.length * 2; renderRailFence(ws);
    const el = document.getElementById('rf-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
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
      if (rf.step < totalSteps) { rf.step++; renderRailFence(ws); }
      else { stopAutoPlay(); renderRailFence(ws); }
    }, 260);
    renderRailFence(ws);
  };
}

// ============================================================================
// 7. ENIGMA MACHINE VIEW
// ============================================================================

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
    const dIO = sep(p.inIdx, p.p2);
    const dPlug = sep(p.p1, p.p2);
    const dR3 = sep(p.r3Fwd, p.r3Bwd);
    const dR2 = sep(p.r2Fwd, p.r2Bwd);
    const dR1 = sep(p.r1Fwd, p.r1Bwd);

    const fwdPts = [
      [cols.io + dIO, yFor(p.inIdx)],
      [cols.plug + dPlug, yFor(p.p1)],
      [cols.r3 + dR3, yFor(p.r3Fwd)],
      [cols.r2 + dR2, yFor(p.r2Fwd)],
      [cols.r1 + dR1, yFor(p.r1Fwd)],
      [cols.ref + 26, yFor(p.r1Fwd)]
    ];
    const ry1 = yFor(p.r1Fwd), ry2 = yFor(p.refOut);
    const refArc = `M ${cols.ref + 26} ${ry1.toFixed(1)} C ${cols.ref - 18} ${ry1.toFixed(1)}, ${cols.ref - 18} ${ry2.toFixed(1)}, ${cols.ref + 26} ${ry2.toFixed(1)}`;
    const bwdPts = [
      [cols.ref + 26, yFor(p.refOut)],
      [cols.r1 - dR1, yFor(p.r1Bwd)],
      [cols.r2 - dR2, yFor(p.r2Bwd)],
      [cols.r3 - dR3, yFor(p.r3Bwd)],
      [cols.plug - dPlug, yFor(p.p2)],
      [cols.io - dIO, yFor(p.p2)]
    ];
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
      ${nodes.map(nd => `
        <g>
          <circle cx="${nd.x}" cy="${nd.y.toFixed(1)}" r="11.5" fill="${nd.color}" />
          <text x="${nd.x}" y="${nd.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="800" fill="var(--primary-fg)">${nd.lbl}</text>
        </g>
      `).join('')}
    `;
  }

  const stageBoxes = [
    { x: cols.ref - 32, w: 66, title: d.boxRef, sub: 'UKW-B' },
    { x: cols.r1 - 36, w: 72, title: d.boxRotor('I'), sub: d.winLbl(ALPHABET[curPos[0]] + (cur?.stepped?.[0] ? ' ▲' : '')) },
    { x: cols.r2 - 36, w: 72, title: d.boxRotor('II'), sub: d.winLbl(ALPHABET[curPos[1]] + (cur?.stepped?.[1] ? ' ▲' : '')) },
    { x: cols.r3 - 36, w: 72, title: d.boxRotor('III'), sub: d.winLbl(ALPHABET[curPos[2]] + (cur?.stepped?.[2] ? ' ▲' : '')) },
    { x: cols.plug - 36, w: 72, title: d.boxPlug, sub: d.pairsLbl(pairs.length) },
    { x: cols.io - 34, w: 68, title: d.boxIO, sub: p ? `${cur.inChar} → ${cur.outChar}` : d.idleLbl }
  ].map(b => `
    <rect x="${b.x}" y="44" width="${b.w}" height="232" rx="10" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.2" />
    <text x="${b.x + b.w / 2}" y="20" text-anchor="middle" font-size="12" font-weight="700" fill="var(--fg)">${b.title}</text>
    <text x="${b.x + b.w / 2}" y="36" text-anchor="middle" font-size="12" fill="var(--fg-muted)">${b.sub}</text>
  `).join('');

  const posStr = `${ALPHABET[curPos[0]]}${ALPHABET[curPos[1]]}${ALPHABET[curPos[2]]}`;

  ws.innerHTML = `
    <div class="stack-md">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c3">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <button id="en-test-sym" class="btn btn-secondary">${d.symBtn}</button>
        </div>

        <div class="grid-12-controls">
          <div>
            <label for="en-input" class="field-label">${d.inputLabel}</label>
            <input id="en-input" type="text" maxlength="24" value="${escapeHtml(en.text)}" class="input-field font-mono uppercase tracking-wide" />
          </div>
          <div>
            <span class="field-label">${d.rotorsLabel}</span>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
              ${[0, 1, 2].map(idx => `
                <select data-en-rotor="${idx}" class="input-field font-mono font-bold" style="text-align:center;">
                  ${[...ALPHABET].map((c, ci) => `<option value="${ci}" ${en.initPos[idx] === ci ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
              `).join('')}
            </div>
          </div>
          <div>
            <label for="en-plug" class="field-label">${d.plugLabel}</label>
            <input id="en-plug" type="text" value="${escapeHtml(en.plugboard)}" placeholder="${d.plugPlaceholder}" class="input-field font-mono uppercase" />
          </div>
        </div>

        <div class="row-between divider-top">
          <div class="row">
            <button id="en-prev" class="btn btn-secondary">${d.prevBtn}</button>
            <button id="en-play" class="btn btn-primary">${state.playTimer ? cm.pause : d.playBtn}</button>
            <button id="en-next" class="btn btn-secondary">${d.nextBtn}</button>
          </div>
          <div class="row text-xs">
            <span class="muted">${cm.output}:</span>
            <span class="font-mono font-bold text-sm text-primary tracking-wide">${escapeHtml(output)}</span>
          </div>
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

        <div class="matrix-scroll">
          <svg viewBox="0 0 720 290" style="min-width:640px;width:100%;height:auto;display:block;user-select:none;">
            ${stageBoxes}
            ${pathSvg}
          </svg>
        </div>

        <div class="row divider-top">
          <span class="text-xs muted" style="flex-shrink:0;">${d.pickLabel}</span>
          <div class="tile-strip">
            ${steps.map((s, i) => `<button data-en-step="${i}" class="char-tile ${i === en.step ? 'active' : i < en.step ? 'processed' : ''}">${s.inChar === ' ' ? '␣' : `${s.inChar}→${s.outChar}`}</button>`).join('')}
          </div>
        </div>

        <div class="subtle-box text-xs">
          ${p ? d.traceAlpha(cur, posStr, p, ALPHABET) : d.traceIdle}
        </div>
      </div>
    </div>
  `;

  document.getElementById('en-input').oninput = e => {
    stopAutoPlay(); en.text = e.target.value; en.step = Math.min(en.step, Math.max(0, en.text.length - 1)); renderEnigma(ws);
    const el = document.getElementById('en-input'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('en-plug').oninput = e => {
    stopAutoPlay(); en.plugboard = e.target.value; renderEnigma(ws);
    const el = document.getElementById('en-plug'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  ws.querySelectorAll('[data-en-rotor]').forEach(sel => {
    sel.onchange = e => { stopAutoPlay(); en.initPos[Number(sel.dataset.enRotor)] = Number(e.target.value); renderEnigma(ws); };
  });
  document.getElementById('en-test-sym').onclick = () => { stopAutoPlay(); en.text = output; en.step = 0; renderEnigma(ws); };
  document.getElementById('en-prev').onclick = () => { stopAutoPlay(); en.step = Math.max(0, en.step - 1); renderEnigma(ws); };
  document.getElementById('en-next').onclick = () => { stopAutoPlay(); en.step = Math.min(Math.max(0, steps.length - 1), en.step + 1); renderEnigma(ws); };
  document.getElementById('en-play').onclick = () => {
    if (state.playTimer) { stopAutoPlay(); renderEnigma(ws); return; }
    if (!steps.length) return;
    if (en.step >= steps.length - 1) en.step = 0;
    state.playTimer = setInterval(() => {
      if (state.activeAlgo !== 'enigma') { stopAutoPlay(); return; }
      if (en.step < steps.length - 1) { en.step++; renderEnigma(ws); }
      else { stopAutoPlay(); renderEnigma(ws); }
    }, 850);
    renderEnigma(ws);
  };
  ws.querySelectorAll('[data-en-step]').forEach(btn => {
    btn.onclick = () => { stopAutoPlay(); en.step = Number(btn.dataset.enStep); renderEnigma(ws); };
  });
}

// ============================================================================
// 8. DIFFIE-HELLMAN VIEW
// ============================================================================

function renderDiffieHellman(ws) {
  const dh = state.dh;
  const d = t().dh;
  const preset = DH_PRESETS[dh.presetIdx];
  const p = preset.p, g = preset.g;
  const a = dh.aliceSecret, b = dh.bobSecret;

  const A = modPow(g, a, p);
  const B = modPow(g, b, p);
  const sAlice = modPow(B, a, p);
  const sBob = modPow(A, b, p);

  const cPub = [235, 196, 52];
  const cAlice = secretToRGB(a, 195);
  const cBob = secretToRGB(b, 330);
  const cMixA = mix2(cPub, cAlice);
  const cMixB = mix2(cPub, cBob);
  const cShared = mix3(cPub, cAlice, cBob);

  const swatch = (rgb, label, formula) => `
    <div class="swatch-row">
      <div class="swatch-circle" style="background:${rgbToHex(rgb)}"></div>
      <div style="min-width:0;">
        <div class="text-xs font-bold">${label}</div>
        <div class="text-xs font-mono tabular muted">${formula}</div>
      </div>
    </div>
  `;

  ws.innerHTML = `
    <div class="stack-md">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-c4">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <div class="row-wrap">
            ${[1, 2, 3, 4].map(st => `<button data-dh-stage="${st}" class="btn ${dh.stage === st ? 'btn-primary' : 'btn-secondary'}">${d.stageBtn(st)}</button>`).join('')}
          </div>
        </div>

        <div class="grid-3">
          <div>
            <label for="dh-preset" class="field-label">${d.presetLabel}</label>
            <select id="dh-preset" class="input-field font-mono text-xs">
              ${DH_PRESETS.map((pr, i) => `<option value="${i}" ${i === dh.presetIdx ? 'selected' : ''}>${pr.textbook ? d.presetTextbook : `p=${pr.p}, g=${pr.g}`}</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;">
              <span class="muted font-bold">${d.aliceSecret}</span>
              <span class="font-mono font-bold tabular">a = ${a}</span>
            </div>
            <input id="dh-a" type="range" min="2" max="${p - 2}" value="${Math.min(a, p - 2)}" style="width:100%;" />
          </div>
          <div>
            <div class="row-between text-xs" style="margin-bottom:6px;">
              <span class="muted font-bold">${d.bobSecret}</span>
              <span class="font-mono font-bold tabular">b = ${b}</span>
            </div>
            <input id="dh-b" type="range" min="2" max="${p - 2}" value="${Math.min(b, p - 2)}" style="width:100%;" />
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${d.stages[dh.stage - 1]}</h3>
          <span class="text-xs muted">${d.syncNote}</span>
        </div>

        <div class="grid-3">
          <div class="party-col">
            <div class="row-between">
              <span class="font-bold text-sm">${d.aliceTitle}</span>
              <span class="badge badge-c1">${d.secretBadge('a', a)}</span>
            </div>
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
              <div class="row-between">
                <span class="font-bold text-sm">${d.eveTitle}</span>
                <span class="badge badge-warning">${d.eveBadge}</span>
              </div>
              <div class="subtle-box stack-sm text-xs">
                <div class="font-bold muted">${d.eveSaw}</div>
                <div class="font-mono">• p = ${p}, g = ${g}</div>
                ${dh.stage >= 3 ? `
                  <div class="row font-mono">
                    <span class="legend-dot" style="width:13px;height:13px;background:${rgbToHex(cMixA)};border:1px solid var(--border);"></span>
                    <span>Alice → Bob: A = <strong>${A}</strong></span>
                  </div>
                  <div class="row font-mono">
                    <span class="legend-dot" style="width:13px;height:13px;background:${rgbToHex(cMixB)};border:1px solid var(--border);"></span>
                    <span>Bob → Alice: B = <strong>${B}</strong></span>
                  </div>
                ` : `<div class="muted">${d.eveNothing}</div>`}
              </div>
            </div>

            <div class="subtle-box text-xs stack-sm">
              <div class="font-bold">${d.eveWhyTitle(sAlice)}</div>
              <div class="muted">${d.eveWhyBody(g, A, p)}</div>
            </div>
          </div>

          <div class="party-col">
            <div class="row-between">
              <span class="font-bold text-sm">${d.bobTitle}</span>
              <span class="badge badge-c2">${d.secretBadge('b', b)}</span>
            </div>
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

        ${dh.stage >= 4 ? `
          <div class="badge-success row-between text-xs" style="padding:11px 14px;border-radius:10px;">
            <span>${d.verified(sAlice)}</span>
            <span class="font-mono font-bold">Alice(${sAlice}) === Bob(${sBob})</span>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  ws.querySelectorAll('[data-dh-stage]').forEach(btn => {
    btn.onclick = () => { dh.stage = Number(btn.dataset.dhStage); renderDiffieHellman(ws); };
  });
  document.getElementById('dh-preset').onchange = e => {
    dh.presetIdx = Number(e.target.value);
    const maxS = DH_PRESETS[dh.presetIdx].p - 2;
    dh.aliceSecret = Math.min(dh.aliceSecret, maxS);
    dh.bobSecret = Math.min(dh.bobSecret, maxS);
    renderDiffieHellman(ws);
  };
  document.getElementById('dh-a').oninput = e => { dh.aliceSecret = Number(e.target.value); renderDiffieHellman(ws); };
  document.getElementById('dh-b').oninput = e => { dh.bobSecret = Number(e.target.value); renderDiffieHellman(ws); };
}

// ============================================================================
// 9. RSA PUBLIC-KEY CRYPTOGRAPHY VIEW
// ============================================================================

function renderRSA(ws) {
  const rs = state.rsa;
  const d = t().rsa;
  if (rs.p === rs.q) rs.q = rs.p === 19 ? 23 : 19;
  const n = rs.p * rs.q;
  const phi = (rs.p - 1) * (rs.q - 1);

  const validEs = [];
  for (let cand = 3; cand < Math.min(phi, 120); cand += 2) {
    if (gcd(cand, phi) === 1 && modInverse(cand, phi) !== cand) {
      validEs.push(cand);
      if (validEs.length >= 10) break;
    }
  }
  if (!validEs.includes(rs.e)) rs.e = validEs[0] || 3;
  const privD = modInverse(rs.e, phi);

  const chars = [...(rs.text || 'HI')].slice(0, 10);
  const records = chars.map((ch, idx) => {
    const m = ch.charCodeAt(0);
    const safe = m < n;
    const c = safe ? modPow(m, rs.e, n) : null;
    const dec = safe ? modPow(c, privD, n) : null;
    return { idx, ch, m, c, dec, decChar: dec !== null ? String.fromCharCode(dec) : '?', safe };
  });
  if (rs.selectedIdx >= records.length) rs.selectedIdx = Math.max(0, records.length - 1);
  const sel = records[rs.selectedIdx] || null;

  ws.innerHTML = `
    <div class="stack-md">
      <div class="card stack-md">
        <div>
          <span class="badge badge-c4">${d.badge}</span>
          <h2 class="section-h2">${d.title}</h2>
          <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
        </div>

        <div class="grid-3">
          <div>
            <label for="rsa-p" class="field-label">${d.primeP}</label>
            <select id="rsa-p" class="input-field font-mono font-bold">
              ${RSA_PRIMES.map(pr => `<option value="${pr}" ${pr === rs.p ? 'selected' : ''} ${pr === rs.q ? 'disabled' : ''}>p = ${pr}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="rsa-q" class="field-label">${d.primeQ}</label>
            <select id="rsa-q" class="input-field font-mono font-bold">
              ${RSA_PRIMES.map(pr => `<option value="${pr}" ${pr === rs.q ? 'selected' : ''} ${pr === rs.p ? 'disabled' : ''}>q = ${pr}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="rsa-e" class="field-label">${d.pubE}</label>
            <select id="rsa-e" class="input-field font-mono font-bold">
              ${validEs.map(ev => `<option value="${ev}" ${ev === rs.e ? 'selected' : ''}>e = ${ev}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="grid-4">
          <div class="subtle-box stack-sm">
            <div class="text-xs muted">${d.step1}</div>
            <div class="font-mono font-bold text-sm">n = ${rs.p} × ${rs.q} = <span class="text-primary">${n}</span></div>
            <div class="text-xs muted">${d.step1Sub}</div>
          </div>
          <div class="subtle-box stack-sm">
            <div class="text-xs muted">${d.step2}</div>
            <div class="font-mono font-bold text-sm">φ(n) = ${rs.p - 1} × ${rs.q - 1} = ${phi}</div>
            <div class="text-xs muted">${d.step2Sub}</div>
          </div>
          <div class="badge-c2 stack-sm" style="padding:12px;border-radius:10px;">
            <div class="text-xs font-bold">${d.step3}</div>
            <div class="font-mono font-bold text-sm">(e = ${rs.e}, n = ${n})</div>
            <div class="text-xs">${d.step3Sub}</div>
          </div>
          <div class="badge-c4 stack-sm" style="padding:12px;border-radius:10px;">
            <div class="text-xs font-bold">${d.step4}</div>
            <div class="font-mono font-bold text-sm">(d = ${privD}, n = ${n})</div>
            <div class="text-xs font-mono">${rs.e} × ${privD} ≡ 1 (mod ${phi})</div>
          </div>
        </div>
      </div>

      <div class="card stack-md">
        <div class="row-between">
          <h3 class="section-h3">${d.flowTitle}</h3>
          <div class="row">
            <label for="rsa-msg" class="text-xs muted">${d.msgLabel}</label>
            <input id="rsa-msg" type="text" maxlength="10" value="${escapeHtml(rs.text)}" class="input-field font-mono" style="width:140px;padding:6px 10px;" />
          </div>
        </div>

        ${n <= 127 ? `<div class="badge-warning text-xs" style="padding:10px 12px;border-radius:9px;">${d.smallNWarn(n)}</div>` : ''}

        <div class="grid-5-cards">
          ${records.map(rec => `
            <button data-rsa-idx="${rec.idx}" class="rsa-card ${rec.idx === rs.selectedIdx ? 'selected' : ''}">
              <div class="row-between">
                <span class="font-mono font-bold text-lg">${rec.ch === ' ' ? '␣' : escapeHtml(rec.ch)}</span>
                <span class="text-xs font-mono muted">M=${rec.m}</span>
              </div>
              <div class="text-xs font-mono text-c2" style="margin-top:6px;">C = ${rec.safe ? rec.c : d.outOfRange}</div>
              <div class="text-xs font-mono text-success">${d.restored}: ${rec.safe ? `${rec.dec} ('${rec.decChar === ' ' ? '␣' : escapeHtml(rec.decChar)}')` : '—'}</div>
            </button>
          `).join('')}
        </div>

        ${sel && sel.safe ? `
          <div class="grid-3 divider-top">
            <div class="subtle-box stack-sm">
              <div class="text-xs font-bold muted">${d.card1}</div>
              <div class="font-mono font-bold text-xl">'${sel.ch === ' ' ? '␣' : escapeHtml(sel.ch)}' → M = ${sel.m}</div>
              <div class="text-xs muted">${d.card1Sub(sel.m, n)}</div>
            </div>
            <div class="badge-c2 stack-sm" style="padding:13px;border-radius:10px;">
              <div class="text-xs font-bold">${d.card2(rs.e, n)}</div>
              <div class="font-mono font-bold text-lg">C = ${sel.m}^${rs.e} mod ${n} = ${sel.c}</div>
              <div class="text-xs">${d.card2Sub(sel.c)}</div>
            </div>
            <div class="badge-c4 stack-sm" style="padding:13px;border-radius:10px;">
              <div class="text-xs font-bold">${d.card3(privD, n)}</div>
              <div class="font-mono font-bold text-lg">M = ${sel.c}^${privD} mod ${n} = ${sel.dec}</div>
              <div class="text-xs">${d.card3Sub(sel.decChar === ' ' ? '␣' : escapeHtml(sel.decChar))}</div>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  document.getElementById('rsa-p').onchange = e => { rs.p = Number(e.target.value); renderRSA(ws); };
  document.getElementById('rsa-q').onchange = e => { rs.q = Number(e.target.value); renderRSA(ws); };
  document.getElementById('rsa-e').onchange = e => { rs.e = Number(e.target.value); renderRSA(ws); };
  document.getElementById('rsa-msg').oninput = e => {
    rs.text = e.target.value; renderRSA(ws);
    const el = document.getElementById('rsa-msg'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  ws.querySelectorAll('[data-rsa-idx]').forEach(btn => {
    btn.onclick = () => { rs.selectedIdx = Number(btn.dataset.rsaIdx); renderRSA(ws); };
  });
}

// ============================================================================
// 10. AES-128 BLOCK CIPHER VIEW
// ============================================================================

function renderAES(ws) {
  const ae = state.aes;
  const d = t().aes;
  const plainBytes = aesTextTo16Bytes(ae.text);
  const keyBytes = aesTextTo16Bytes(ae.key);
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
        const val = matrix[r][c];
        const isSel = interactive && r === selR && c === selC;
        const dBits = compareMatrix ? countDiffBits(val, compareMatrix[r][c]) : 0;
        let extraCls = '';
        if (compareMatrix && dBits >= 4) extraCls = 'diff-high';
        else if (compareMatrix && dBits > 0) extraCls = 'diff-mid';
        return `
          <button ${interactive ? `data-aes-cell="${r},${c}"` : 'disabled'} class="aes-cell ${isSel ? 'selected' : ''} ${extraCls}">
            <span class="font-mono font-bold text-sm tabular">${toHex(val)}</span>
            <span class="text-xs font-mono muted tabular">${compareMatrix ? (dBits ? `${dBits}bit↑` : d.sameLbl) : `(${r},${c})`}</span>
          </button>
        `;
      }).join('')).join('')}
    </div>
  `;

  ws.innerHTML = `
    <div class="stack-md">
      <div class="card stack-md">
        <div class="row-between">
          <div>
            <span class="badge badge-success">${d.badge}</span>
            <h2 class="section-h2">${d.title}</h2>
            <p class="text-xs muted" style="margin:4px 0 0;">${d.desc}</p>
          </div>
          <button id="aes-toggle-avalanche" class="btn ${ae.avalancheMode ? 'btn-primary' : 'btn-secondary'}">${ae.avalancheMode ? d.avalancheOn : d.avalancheOff}</button>
        </div>

        <div class="grid-2">
          <div>
            <label for="aes-text" class="field-label">${d.plainLabel}</label>
            <input id="aes-text" type="text" maxlength="16" value="${escapeHtml(ae.text)}" class="input-field font-mono" />
          </div>
          <div>
            <label for="aes-key" class="field-label">${d.keyLabel}</label>
            <input id="aes-key" type="text" maxlength="16" value="${escapeHtml(ae.key)}" class="input-field font-mono" />
          </div>
        </div>

        <div class="row-wrap">
          ${trace.stages.map((st, idx) => `<button data-aes-stage="${idx}" class="btn ${idx === ae.stageIdx ? 'btn-primary' : 'btn-secondary'}">${d.stageMeta[st.id][0]}</button>`).join('')}
        </div>
      </div>

      <div class="card stack-md">
        <div class="row-between">
          <div>
            <h3 class="section-h3">${stageName}</h3>
            <p class="text-xs muted" style="margin:3px 0 0;">${stageDesc}</p>
          </div>
          <div class="row">
            <button id="aes-prev" class="btn btn-secondary">${d.prevStage}</button>
            <button id="aes-next" class="btn btn-secondary">${d.nextStage}</button>
          </div>
        </div>

        ${ae.avalancheMode ? `
          <div class="grid-2">
            <div class="subtle-box stack-sm">
              <div class="text-xs font-bold" style="text-align:center;">${d.origMatrix}</div>
              ${renderMatrixGrid(curStage.matrix, null, true)}
            </div>
            <div class="subtle-box stack-sm">
              <div class="text-xs font-bold" style="text-align:center;">${d.flipMatrix}</div>
              ${renderMatrixGrid(flipStage.matrix, curStage.matrix, false)}
            </div>
          </div>
          <div class="subtle-box stack-sm">
            <div class="row-between text-xs">
              <span class="font-bold">${d.bitDiffLbl(stageName, curDiffBits, (curDiffBits / 128 * 100).toFixed(1))}</span>
              <span class="muted">${d.finalDiffLbl(finalDiffBits, (finalDiffBits / 128 * 100).toFixed(1))}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${(curDiffBits / 128 * 100).toFixed(1)}%;"></div>
            </div>
            <div class="text-xs muted">${d.avalancheNote}</div>
          </div>
        ` : `
          <div class="grid-aes-flow">
            <div class="subtle-box stack-sm">
              <div class="text-xs font-bold muted" style="text-align:center;">${curStage.prevMatrix ? d.prevMatrixLbl : d.initMatrixLbl}</div>
              ${renderMatrixGrid(curStage.prevMatrix || curStage.matrix, null, false)}
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
              <span class="text-xl font-bold text-primary">→</span>
              <span class="text-xs font-mono muted">${curStage.id.toUpperCase()}</span>
            </div>
            <div class="subtle-box stack-sm">
              <div class="text-xs font-bold" style="text-align:center;">${d.curMatrixLbl}</div>
              ${renderMatrixGrid(curStage.matrix, null, true)}
            </div>
          </div>

          ${curStage.id === 'shift' ? `
            <div class="grid-4 text-xs" style="text-align:center;">
              <div class="subtle-box" style="padding:7px;">${d.shiftHints[0]}</div>
              <div class="badge-c1" style="padding:7px;border-radius:8px;">${d.shiftHints[1]}</div>
              <div class="badge-c2" style="padding:7px;border-radius:8px;">${d.shiftHints[2]}</div>
              <div class="badge-c3" style="padding:7px;border-radius:8px;">${d.shiftHints[3]}</div>
            </div>
          ` : ''}

          <div class="subtle-box text-xs">${cellDetail}</div>
        `}
      </div>
    </div>
  `;

  document.getElementById('aes-toggle-avalanche').onclick = () => { ae.avalancheMode = !ae.avalancheMode; renderAES(ws); };
  document.getElementById('aes-text').oninput = e => {
    ae.text = e.target.value; renderAES(ws);
    const el = document.getElementById('aes-text'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('aes-key').oninput = e => {
    ae.key = e.target.value; renderAES(ws);
    const el = document.getElementById('aes-key'); el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  document.getElementById('aes-prev').onclick = () => { ae.stageIdx = Math.max(0, ae.stageIdx - 1); renderAES(ws); };
  document.getElementById('aes-next').onclick = () => { ae.stageIdx = Math.min(trace.stages.length - 1, ae.stageIdx + 1); renderAES(ws); };
  ws.querySelectorAll('[data-aes-stage]').forEach(btn => {
    btn.onclick = () => { ae.stageIdx = Number(btn.dataset.aesStage); renderAES(ws); };
  });
  ws.querySelectorAll('[data-aes-cell]').forEach(btn => {
    btn.onclick = () => {
      const [r, c] = btn.dataset.aesCell.split(',').map(Number);
      ae.selectedCell = { r, c };
      renderAES(ws);
    };
  });
}

// ============================================================================
// 11. GLOBAL EVENTS & BOOTSTRAP
// ============================================================================

document.getElementById('lang-en').onclick = () => {
  state.lang = 'en';
  try { localStorage.setItem('cryptolab-lang', 'en'); } catch {}
  renderChrome();
  renderTabs();
  renderWorkspace();
};

document.getElementById('lang-ko').onclick = () => {
  state.lang = 'ko';
  try { localStorage.setItem('cryptolab-lang', 'ko'); } catch {}
  renderChrome();
  renderTabs();
  renderWorkspace();
};

document.getElementById('btn-theme').onclick = () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('cryptolab-theme', state.theme); } catch {}
  applyTheme();
};

const compareModal = document.getElementById('compare-modal');
document.getElementById('btn-compare').onclick = () => compareModal.classList.remove('hidden');
document.getElementById('btn-close-compare').onclick = () => compareModal.classList.add('hidden');
compareModal.onclick = e => { if (e.target === compareModal) compareModal.classList.add('hidden'); };
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') compareModal.classList.add('hidden');
});

renderChrome();
renderTabs();
renderWorkspace();
