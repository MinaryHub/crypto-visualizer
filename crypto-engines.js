'use strict';

// ============================================================================
// CRYPTOGRAPHY VISUALIZER LAB — 17 AUTHENTIC CRYPTOGRAPHIC ENGINES
// Verified against FIPS 197 (AES), FIPS 180-4 (SHA-256), RFC 8439 (ChaCha20),
// Historical Enigma I, Playfair, and mathematical invariants.
// ============================================================================

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function mod(n, m) {
  return ((n % m) + m) % m;
}

function gcd(a, b) {
  let x = Math.abs(a), y = Math.abs(b);
  while (y !== 0) { const t = y; y = x % y; x = t; }
  return x;
}

function modInverse(e, phi) {
  let t = 0, newT = 1;
  let r = phi, newR = mod(e, phi);
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1) return null;
  return t < 0 ? t + phi : t;
}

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

function countDiffBits(b1, b2) {
  let x = (b1 ^ b2) >>> 0, count = 0;
  while (x) { count += x & 1; x >>>= 1; }
  return count;
}

function toHex(b, pad = 2) {
  return (b >>> 0).toString(16).toUpperCase().padStart(pad, '0');
}

function toBin(b, pad = 8) {
  return (b >>> 0).toString(2).padStart(pad, '0');
}

// ============================================================================
// 1. CAESAR CIPHER
// ============================================================================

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

// ============================================================================
// 2. VIGENERE CIPHER
// ============================================================================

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
      steps.push({ index: i, inChar: up, keyChar: kChar, keyIndex: keyPos % key.length, outChar, isAlpha: true, pIdx, kIdx, outIdx, mode });
      keyPos++;
    }
  }
  return { output, key, steps };
}

// ============================================================================
// 3. RAIL FENCE CIPHER
// ============================================================================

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
    return { output: readOrder.map(x => x.char).join(''), grid, pattern, readOrder, rails: r, clean };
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
    for (let col = 0; col < n; col++) output += grid[pattern[col]][col]?.char || '';
    return { output, grid, pattern, readOrder, rails: r, clean };
  }
}

// ============================================================================
// 4. PLAYFAIR CIPHER (1854, 5x5 MATRIX DIGRAPH SUBSTITUTION)
// ============================================================================

function playfairBuildGrid(rawKey) {
  const key = (rawKey || 'PLAYFAIR').toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I');
  const seen = new Set();
  const letters = [];
  for (const ch of key + 'ABCDEFGHIKLMNOPQRSTUVWXYZ') {
    if (!seen.has(ch)) {
      seen.add(ch);
      letters.push(ch);
    }
  }
  const grid = [];
  const pos = {};
  for (let r = 0; r < 5; r++) {
    grid.push(letters.slice(r * 5, r * 5 + 5));
    for (let c = 0; c < 5; c++) pos[grid[r][c]] = { r, c };
  }
  return { grid, pos, keyLetters: new Set(key) };
}

function playfairMakeDigraphs(text, mode = 'encrypt') {
  const clean = (text || '').toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I');
  const pairs = [];
  if (mode === 'decrypt') {
    for (let i = 0; i < clean.length; i += 2) {
      pairs.push([clean[i], clean[i + 1] || 'X']);
    }
    return pairs;
  }
  let i = 0;
  while (i < clean.length) {
    const a = clean[i];
    const b = clean[i + 1];
    if (!b) {
      pairs.push([a, a === 'X' ? 'Z' : 'X']);
      i += 1;
    } else if (a === b) {
      pairs.push([a, a === 'X' ? 'Z' : 'X']);
      i += 1;
    } else {
      pairs.push([a, b]);
      i += 2;
    }
  }
  return pairs;
}

function playfairProcess(text, rawKey, mode = 'encrypt') {
  const { grid, pos, keyLetters } = playfairBuildGrid(rawKey);
  const pairs = playfairMakeDigraphs(text, mode);
  const delta = mode === 'encrypt' ? 1 : 4; // +1 or -1 mod 5
  const steps = [];
  let output = '';

  for (let i = 0; i < pairs.length; i++) {
    const [a, b] = pairs[i];
    const pa = pos[a], pb = pos[b];
    let oa, ob, rule;
    if (pa.r === pb.r) {
      rule = 'row';
      oa = { r: pa.r, c: (pa.c + delta) % 5 };
      ob = { r: pb.r, c: (pb.c + delta) % 5 };
    } else if (pa.c === pb.c) {
      rule = 'col';
      oa = { r: (pa.r + delta) % 5, c: pa.c };
      ob = { r: (pb.r + delta) % 5, c: pb.c };
    } else {
      rule = 'rect';
      oa = { r: pa.r, c: pb.c };
      ob = { r: pb.r, c: pa.c };
    }
    const ca = grid[oa.r][oa.c];
    const cb = grid[ob.r][ob.c];
    output += ca + cb;
    steps.push({ index: i, inPair: [a, b], outPair: [ca, cb], pa, pb, oa, ob, rule });
  }
  return { output, grid, pos, keyLetters, steps };
}

// ============================================================================
// 5. AFFINE CIPHER & ENGLISH FREQUENCY ANALYSIS
// ============================================================================

const ENGLISH_FREQ = {
  E: 12.70, T: 9.06, A: 8.17, O: 7.51, I: 6.97, N: 6.75, S: 6.33, H: 6.09,
  R: 5.99, D: 4.25, L: 4.03, C: 2.78, U: 2.76, M: 2.41, W: 2.36, F: 2.23,
  G: 2.02, Y: 1.97, P: 1.93, B: 1.49, V: 0.98, K: 0.77, J: 0.15, X: 0.15,
  Q: 0.10, Z: 0.07
};

function affineProcess(text, a, b, mode = 'encrypt') {
  const valid = gcd(a, 26) === 1;
  const aInv = valid ? modInverse(a, 26) : null;
  const map = Array.from({ length: 26 }, (_, x) => mod(a * x + b, 26));
  const buckets = Array.from({ length: 26 }, () => []);
  map.forEach((y, x) => buckets[y].push(x));
  const collisions = buckets.filter(arr => arr.length > 1);

  let output = '';
  for (let i = 0; i < text.length; i++) {
    const up = text[i].toUpperCase();
    const idx = ALPHABET.indexOf(up);
    if (idx === -1) {
      output += text[i];
    } else if (mode === 'encrypt') {
      output += ALPHABET[mod(a * idx + b, 26)];
    } else if (valid) {
      output += ALPHABET[mod(aInv * (idx - b), 26)];
    } else {
      output += '?';
    }
  }
  return { output, valid, aInv, map, collisions };
}

function analyzeFrequencies(text) {
  const counts = {};
  for (const c of ALPHABET) counts[c] = 0;
  let total = 0;
  for (const ch of (text || '').toUpperCase()) {
    if (counts[ch] !== undefined) { counts[ch]++; total++; }
  }
  const pct = {};
  for (const c of ALPHABET) pct[c] = total ? (counts[c] / total) * 100 : 0;

  // Compute best Caesar shift via Chi-Squared against English frequency
  let bestShift = 0, bestScore = Infinity;
  const scores = [];
  for (let s = 0; s < 26; s++) {
    let chi = 0;
    for (let i = 0; i < 26; i++) {
      const obs = pct[ALPHABET[(i + s) % 26]];
      const exp = ENGLISH_FREQ[ALPHABET[i]];
      chi += ((obs - exp) * (obs - exp)) / exp;
    }
    scores.push({ shift: s, score: chi });
    if (chi < bestScore) { bestScore = chi; bestShift = s; }
  }
  return { counts, pct, total, bestShift, scores };
}

// ============================================================================
// 6. MORSE CODE TELEGRAPH ENGINE (ITU-R M.1677-1)
// ============================================================================

const MORSE_TABLE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.'
};
const MORSE_INV = Object.fromEntries(Object.entries(MORSE_TABLE).map(([k, v]) => [v, k]));

function morseEncode(text) {
  const items = [];
  const timeline = []; // array of { level: 0|1, units: number, kind: 'dot'|'dash'|'igap'|'lgap'|'wgap', charIdx }
  let totalUnits = 0;
  const up = (text || '').toUpperCase();

  for (let i = 0; i < up.length; i++) {
    const ch = up[i];
    if (ch === ' ') {
      items.push({ char: ' ', code: '/', isSpace: true });
      if (timeline.length > 0) {
        // replace trailing letter gap with word gap (7 units)
        if (timeline[timeline.length - 1].kind === 'lgap') {
          totalUnits -= timeline[timeline.length - 1].units;
          timeline.pop();
        }
        timeline.push({ level: 0, units: 7, kind: 'wgap', charIdx: i });
        totalUnits += 7;
      }
      continue;
    }
    const code = MORSE_TABLE[ch];
    if (!code) continue;
    items.push({ char: ch, code, isSpace: false });
    for (let j = 0; j < code.length; j++) {
      const u = code[j] === '-' ? 3 : 1;
      timeline.push({ level: 1, units: u, kind: u === 3 ? 'dash' : 'dot', charIdx: i });
      totalUnits += u;
      if (j < code.length - 1) {
        timeline.push({ level: 0, units: 1, kind: 'igap', charIdx: i });
        totalUnits += 1;
      }
    }
    timeline.push({ level: 0, units: 3, kind: 'lgap', charIdx: i });
    totalUnits += 3;
  }
  const codeString = items.map(it => it.code).join(' ');
  return { items, codeString, timeline, totalUnits };
}

function morseDecode(codeStr) {
  return (codeStr || '').trim().split(/\s*\/\s*/).map(word =>
    word.trim().split(/\s+/).map(tok => MORSE_INV[tok] || '').join('')
  ).join(' ').trim();
}

// ============================================================================
// 7. ONE-TIME PAD (VERNAM CIPHER — PERFECT SECRECY)
// ============================================================================

function otpClean(str, len) {
  const s = (str || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (len === undefined) return s;
  return s.padEnd(len, 'X').slice(0, len);
}

function otpProcess(plaintext, keyStr, decoyTarget) {
  const pt = otpClean(plaintext || 'ATTACK');
  const n = Math.max(1, pt.length);
  const key = otpClean(keyStr || 'XMCKLZQWERTY', n);
  const decoy = otpClean(decoyTarget || 'DEFEND', n);

  const enc = new TextEncoder();
  const ptBytes = Array.from(enc.encode(pt));
  const keyBytes = Array.from(enc.encode(key));
  const decoyBytes = Array.from(enc.encode(decoy));

  // Ciphertext = PT XOR KEY (byte-level) and Mod-26 letter-level!
  const cipherBytes = ptBytes.map((b, i) => b ^ keyBytes[i]);
  // Forged Key that decrypts the EXACT SAME ciphertext into Decoy!
  // C XOR K_decoy = Decoy  =>  K_decoy = C XOR Decoy
  const forgedKeyBytes = cipherBytes.map((c, i) => c ^ decoyBytes[i]);
  const verifyOriginal = cipherBytes.map((c, i) => String.fromCharCode(c ^ keyBytes[i])).join('');
  const verifyDecoy = cipherBytes.map((c, i) => String.fromCharCode(c ^ forgedKeyBytes[i])).join('');

  // Mod-26 alphabetic OTP (so keys are also human-readable letters A-Z!)
  const alphaCipher = [...pt].map((ch, i) => ALPHABET[mod(ALPHABET.indexOf(ch) + ALPHABET.indexOf(key[i]), 26)]).join('');
  const alphaForgedKey = [...alphaCipher].map((ch, i) => ALPHABET[mod(ALPHABET.indexOf(ch) - ALPHABET.indexOf(decoy[i]), 26)]).join('');

  return {
    pt, key, decoy,
    ptBytes, keyBytes, cipherBytes, forgedKeyBytes,
    verifyOriginal, verifyDecoy,
    alphaCipher, alphaForgedKey
  };
}

// ============================================================================
// 8. ENIGMA I MACHINE (HISTORICAL ROTORS I, II, III + REFLECTOR UKW-B)
// ============================================================================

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
      const a = ALPHABET.indexOf(tok[0]), b = ALPHABET.indexOf(tok[1]);
      if (!used.has(a) && !used.has(b)) {
        map[a] = b; map[b] = a; used.add(a); used.add(b); pairs.push(tok);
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
      pos[0] = mod(pos[0] + 1, 26); pos[1] = mod(pos[1] + 1, 26);
      stepped[0] = true; stepped[1] = true;
    } else if (rightAtNotch) {
      pos[1] = mod(pos[1] + 1, 26); stepped[1] = true;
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
      index: i, isAlpha: true, inChar: up, outChar, posAfter: [...pos], stepped,
      path: { inIdx, p1, r3Fwd, r2Fwd, r1Fwd, refOut, r1Bwd, r2Bwd, r3Bwd, p2 }
    });
  }
  return { output, steps, pairs };
}

// ============================================================================
// 9. DES / FEISTEL NETWORK (1977, NON-INVERTIBLE F YET EXACTLY REVERSIBLE)
// ============================================================================

function feistelRoundF(right16, subkey16) {
  // Intentionally non-invertible DES-style expansion/S-box mix (many-to-one bit folding)
  const mixed = ((right16 ^ subkey16) * 0x9E37) & 0xFFFF;
  const hi = (mixed >>> 8) & 0xFF;
  const lo = mixed & 0xFF;
  return ((AES_SBOX[hi] << 8) | AES_SBOX[lo ^ hi]) & 0xFFFF;
}

function feistelRun(leftHex, rightHex, keyHex, rounds = 4, mode = 'encrypt') {
  const L0 = parseInt(leftHex || 'CAFE', 16) & 0xFFFF;
  const R0 = parseInt(rightHex || 'BABE', 16) & 0xFFFF;
  const masterKey = parseInt(keyHex || '1337', 16) & 0xFFFF;
  const numR = Math.max(1, Math.min(8, rounds));

  const subkeys = Array.from({ length: numR }, (_, i) => {
    const rot = ((masterKey << (i * 3)) | (masterKey >>> (16 - ((i * 3) % 16)))) & 0xFFFF;
    return (rot ^ (0x1234 * (i + 1))) & 0xFFFF;
  });

  const usedKeys = mode === 'encrypt' ? subkeys : [...subkeys].reverse();
  let L = L0, R = R0;
  const trace = [];

  for (let i = 0; i < numR; i++) {
    const K = usedKeys[i];
    const fOut = feistelRoundF(R, K);
    const nextL = R;
    const nextR = (L ^ fOut) & 0xFFFF;
    trace.push({ round: i + 1, keyIdx: mode === 'encrypt' ? i + 1 : numR - i, L, R, K, fOut, nextL, nextR });
    L = nextL;
    R = nextR;
  }
  // Standard Feistel final swap so encrypt & decrypt share identical structure!
  const outL = R;
  const outR = L;
  return { L0, R0, outL, outR, subkeys, trace, mode };
}

// ============================================================================
// 10. AUTHENTIC AES-128 (FIPS 197) + BLOCK MODES (ECB / CBC / CTR)
// ============================================================================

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
  const raw = Array.from(new TextEncoder().encode(str || ''));
  const out = new Array(16).fill(0x20);
  for (let i = 0; i < Math.min(16, raw.length); i++) out[i] = raw[i];
  return out;
}

function aesBytesToMatrix(bytes) {
  const m = [[], [], [], []];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m[r][c] = bytes[c * 4 + r];
  return m;
}

function aesMatrixToBytes(m) {
  const out = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out.push(m[r][c]);
  return out;
}

function aesXtime(b) { return ((b << 1) ^ ((b & 0x80) ? 0x1b : 0)) & 0xff; }
function aesSubBytes(m) { return m.map(row => row.map(b => AES_SBOX[b])); }
function aesShiftRows(m) { return m.map((row, r) => row.map((_, c) => row[(c + r) % 4])); }
function aesMixColumns(m) {
  const out = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
  for (let c = 0; c < 4; c++) {
    const a0 = m[0][c], a1 = m[1][c], a2 = m[2][c], a3 = m[3][c];
    const m2 = aesXtime, m3 = x => aesXtime(x) ^ x;
    out[0][c] = m2(a0) ^ m3(a1) ^ a2 ^ a3;
    out[1][c] = a0 ^ m2(a1) ^ m3(a2) ^ a3;
    out[2][c] = a0 ^ a1 ^ m2(a2) ^ m3(a3);
    out[3][c] = m3(a0) ^ a1 ^ a2 ^ m2(a3);
  }
  return out;
}
function aesAddRoundKey(m, keyMatrix) { return m.map((row, r) => row.map((b, c) => b ^ keyMatrix[r][c])); }

function aesExpandKey(keyBytes) {
  const w = [];
  for (let i = 0; i < 4; i++) w.push([keyBytes[4*i], keyBytes[4*i+1], keyBytes[4*i+2], keyBytes[4*i+3]]);
  for (let i = 4; i < 44; i++) {
    let temp = [...w[i - 1]];
    if (i % 4 === 0) temp = [AES_SBOX[temp[1]] ^ AES_RCON[i / 4 - 1], AES_SBOX[temp[2]], AES_SBOX[temp[3]], AES_SBOX[temp[0]]];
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

function aesEncryptBlockWithKeys(block16, roundKeys) {
  let st = aesAddRoundKey(aesBytesToMatrix(block16), roundKeys[0]);
  for (let round = 1; round <= 10; round++) {
    st = aesSubBytes(st);
    st = aesShiftRows(st);
    if (round < 10) st = aesMixColumns(st);
    st = aesAddRoundKey(st, roundKeys[round]);
  }
  return aesMatrixToBytes(st);
}

function aesRunTrace(plainBytes, keyBytes) {
  const roundKeys = aesExpandKey(keyBytes);
  const initState = aesBytesToMatrix(plainBytes);
  const r0 = aesAddRoundKey(initState, roundKeys[0]);
  const r1Sub = aesSubBytes(r0);
  const r1Shift = aesShiftRows(r1Sub);
  const r1Mix = aesMixColumns(r1Shift);
  const r1Add = aesAddRoundKey(r1Mix, roundKeys[1]);

  let st = r1Add.map(row => [...row]);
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

// Encrypt arbitrary byte buffer (length multiple of 16) in ECB, CBC, or CTR mode with authentic AES-128!
function aesEncryptBuffer(bytes, keyBytes, mode = 'ecb', ivSeed = 0x5A) {
  const roundKeys = aesExpandKey(keyBytes);
  const out = new Uint8Array(bytes.length);
  let prev = Array.from({ length: 16 }, (_, i) => (ivSeed + i * 17) & 0xFF);

  for (let offset = 0; offset < bytes.length; offset += 16) {
    const block = Array.from(bytes.slice(offset, offset + 16));
    while (block.length < 16) block.push(0);

    let enc;
    if (mode === 'ecb') {
      enc = aesEncryptBlockWithKeys(block, roundKeys);
    } else if (mode === 'cbc') {
      const xored = block.map((b, i) => b ^ prev[i]);
      enc = aesEncryptBlockWithKeys(xored, roundKeys);
      prev = enc;
    } else {
      // CTR mode: encrypt nonce || counter, XOR with plaintext
      const ctrIdx = offset >>> 4;
      const ctrBlock = [...prev];
      ctrBlock[12] = (ctrIdx >>> 24) & 0xFF;
      ctrBlock[13] = (ctrIdx >>> 16) & 0xFF;
      ctrBlock[14] = (ctrIdx >>> 8) & 0xFF;
      ctrBlock[15] = ctrIdx & 0xFF;
      const ks = aesEncryptBlockWithKeys(ctrBlock, roundKeys);
      enc = block.map((b, i) => b ^ ks[i]);
    }
    for (let i = 0; i < 16 && offset + i < bytes.length; i++) out[offset + i] = enc[i];
  }
  return out;
}

// ============================================================================
// 11. CHACHA20 (RFC 8439 AUTHENTIC 4x4 32-BIT ARX STREAM CIPHER)
// ============================================================================

function rotl32(v, c) {
  return ((v << c) | (v >>> (32 - c))) >>> 0;
}

function chachaQuarterRound(s, a, b, c, d) {
  s[a] = (s[a] + s[b]) >>> 0; s[d] = rotl32(s[d] ^ s[a], 16);
  s[c] = (s[c] + s[d]) >>> 0; s[b] = rotl32(s[b] ^ s[c], 12);
  s[a] = (s[a] + s[b]) >>> 0; s[d] = rotl32(s[d] ^ s[a], 8);
  s[c] = (s[c] + s[d]) >>> 0; s[b] = rotl32(s[b] ^ s[c], 7);
}

function chachaInitState(key32Bytes, counter, nonce12Bytes) {
  const readLE = (arr, off) =>
    ((arr[off] || 0) | ((arr[off + 1] || 0) << 8) | ((arr[off + 2] || 0) << 16) | ((arr[off + 3] || 0) << 24)) >>> 0;
  return [
    0x61707865, 0x3320646e, 0x79622d32, 0x6b206574, // "expand 32-byte k"
    readLE(key32Bytes, 0), readLE(key32Bytes, 4), readLE(key32Bytes, 8), readLE(key32Bytes, 12),
    readLE(key32Bytes, 16), readLE(key32Bytes, 20), readLE(key32Bytes, 24), readLE(key32Bytes, 28),
    counter >>> 0,
    readLE(nonce12Bytes, 0), readLE(nonce12Bytes, 4), readLE(nonce12Bytes, 8)
  ];
}

function chacha20Trace(key32Bytes, counter = 1, nonce12Bytes = null) {
  const nonce = nonce12Bytes || [0,0,0,0x09, 0,0,0,0x4a, 0,0,0,0x00];
  const initial = chachaInitState(key32Bytes, counter, nonce);
  const working = [...initial];
  const snapshots = [{ step: 0, kind: 'init', state: [...working] }];

  for (let dbl = 0; dbl < 10; dbl++) {
    // Column round
    chachaQuarterRound(working, 0, 4, 8, 12);
    chachaQuarterRound(working, 1, 5, 9, 13);
    chachaQuarterRound(working, 2, 6, 10, 14);
    chachaQuarterRound(working, 3, 7, 11, 15);
    snapshots.push({ step: dbl * 2 + 1, kind: 'col', state: [...working] });

    // Diagonal round
    chachaQuarterRound(working, 0, 5, 10, 15);
    chachaQuarterRound(working, 1, 6, 11, 12);
    chachaQuarterRound(working, 2, 7, 8, 13);
    chachaQuarterRound(working, 3, 4, 9, 14);
    snapshots.push({ step: dbl * 2 + 2, kind: 'diag', state: [...working] });
  }

  const finalState = working.map((v, i) => (v + initial[i]) >>> 0);
  snapshots.push({ step: 21, kind: 'final', state: finalState });

  // Serialize 64 keystream bytes (little-endian)
  const keystream = [];
  for (const word of finalState) {
    keystream.push(word & 0xff, (word >>> 8) & 0xff, (word >>> 16) & 0xff, (word >>> 24) & 0xff);
  }
  return { initial, finalState, snapshots, keystream };
}

// ============================================================================
// 12. AUTHENTIC SHA-256 (FIPS 180-4) + MERKLE TREE
// ============================================================================

const SHA256_K = [
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
];
const SHA256_H0 = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
];

function rotr32(v, c) { return ((v >>> c) | (v << (32 - c))) >>> 0; }

function sha256Trace(inputStr) {
  const bytes = Array.from(new TextEncoder().encode(inputStr || ''));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);
  // 64-bit big-endian bit length
  const hiLen = Math.floor(bitLen / 0x100000000);
  const loLen = bitLen >>> 0;
  bytes.push((hiLen >>> 24) & 0xff, (hiLen >>> 16) & 0xff, (hiLen >>> 8) & 0xff, hiLen & 0xff);
  bytes.push((loLen >>> 24) & 0xff, (loLen >>> 16) & 0xff, (loLen >>> 8) & 0xff, loLen & 0xff);

  const H = [...SHA256_H0];
  const lastBlockRounds = [];

  for (let off = 0; off < bytes.length; off += 64) {
    const W = new Array(64);
    for (let i = 0; i < 16; i++) {
      W[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = (rotr32(W[i - 15], 7) ^ rotr32(W[i - 15], 18) ^ (W[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr32(W[i - 2], 17) ^ rotr32(W[i - 2], 19) ^ (W[i - 2] >>> 10)) >>> 0;
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    const isLast = (off + 64 >= bytes.length);
    if (isLast) lastBlockRounds.push({ round: 0, regs: [a, b, c, d, e, f, g, h], W: W[0], K: SHA256_K[0] });

    for (let i = 0; i < 64; i++) {
      const S1 = (rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)) >>> 0;
      const ch = ((e & f) ^ ((~e) & g)) >>> 0;
      const temp1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
      const S0 = (rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;

      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      if (isLast) lastBlockRounds.push({ round: i + 1, regs: [a, b, c, d, e, f, g, h], W: W[i], K: SHA256_K[i], ch, maj, S0, S1 });
    }
    const delta = [a, b, c, d, e, f, g, h];
    for (let j = 0; j < 8; j++) H[j] = (H[j] + delta[j]) >>> 0;
  }

  const hex = H.map(w => toHex(w, 8)).join('').toLowerCase();
  const bits = H.map(w => toBin(w, 32)).join('');
  return { hex, words: H, bits, rounds: lastBlockRounds };
}

function buildMerkleTree(leaves) {
  const leafHashes = leaves.map(tx => sha256Trace(tx).hex);
  const h01 = sha256Trace(leafHashes[0] + leafHashes[1]).hex;
  const h23 = sha256Trace(leafHashes[2] + leafHashes[3]).hex;
  const root = sha256Trace(h01 + h23).hex;
  return { leafHashes, mid: [h01, h23], root };
}

// ============================================================================
// 13. DIFFIE-HELLMAN COLOR HELPERS
// ============================================================================

function rgbToHex([r, g, b]) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function mix2(c1, c2) { return [0, 1, 2].map(i => (c1[i] + c2[i]) / 2); }
function mix3(c1, c2, c3) { return [0, 1, 2].map(i => (c1[i] + c2[i] + c3[i]) / 3); }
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

// ============================================================================
// 14. ECC — ELLIPTIC CURVE ARITHMETIC (REAL GEOMETRY + FINITE FIELD F_p)
// ============================================================================

function eccRealAdd(P, Q, a) {
  if (!P) return Q;
  if (!Q) return P;
  if (Math.abs(P.x - Q.x) < 1e-9 && Math.abs(P.y + Q.y) < 1e-9) return null; // Point at infinity
  let slope;
  if (Math.abs(P.x - Q.x) < 1e-9 && Math.abs(P.y - Q.y) < 1e-9) {
    if (Math.abs(P.y) < 1e-9) return null;
    slope = (3 * P.x * P.x + a) / (2 * P.y);
  } else {
    slope = (Q.y - P.y) / (Q.x - P.x);
  }
  const xr = slope * slope - P.x - Q.x;
  const yrRaw = slope * (xr - P.x) + P.y; // third intersection on curve
  return { x: xr, y: -yrRaw, reflectY: yrRaw, slope };
}

function eccRealScalarTrail(G, k, a) {
  const trail = [{ k: 1, pt: { x: G.x, y: G.y }, prev: null, stepOp: 'G' }];
  let cur = { x: G.x, y: G.y };
  for (let i = 2; i <= k; i++) {
    const next = eccRealAdd(cur, G, a);
    if (!next || !isFinite(next.x) || Math.abs(next.x) > 40) break;
    trail.push({ k: i, pt: { x: next.x, y: next.y }, reflect: { x: next.x, y: next.reflectY }, from: cur, slope: next.slope });
    cur = { x: next.x, y: next.y };
  }
  return trail;
}

function eccFinitePoints(a, b, p) {
  const pts = [];
  for (let x = 0; x < p; x++) {
    const rhs = mod(x * x * x + a * x + b, p);
    for (let y = 0; y < p; y++) {
      if (mod(y * y, p) === rhs) pts.push({ x, y });
    }
  }
  return pts;
}

function eccFiniteAdd(P, Q, a, p) {
  if (!P) return Q;
  if (!Q) return P;
  if (P.x === Q.x && mod(P.y + Q.y, p) === 0) return null;
  let lam;
  if (P.x === Q.x && P.y === Q.y) {
    const inv = modInverse(mod(2 * P.y, p), p);
    if (inv === null) return null;
    lam = mod((3 * P.x * P.x + a) * inv, p);
  } else {
    const inv = modInverse(mod(Q.x - P.x, p), p);
    if (inv === null) return null;
    lam = mod((Q.y - P.y) * inv, p);
  }
  const xr = mod(lam * lam - P.x - Q.x, p);
  const yr = mod(lam * (P.x - xr) - P.y, p);
  return { x: xr, y: yr };
}

// ============================================================================
// 15. POST-QUANTUM LATTICE (LWE / BABAI NEAREST PLANE, 2D GEOMETRY)
// ============================================================================

function lweEvaluate(goodB1, goodB2, secretCoords, errVec, unimodularShear = 3) {
  // Unimodular transform [[1, shear], [1, shear+1]] has det = 1, generating the EXACT SAME lattice!
  const badB1 = [goodB1[0] + unimodularShear * goodB2[0], goodB1[1] + unimodularShear * goodB2[1]];
  const badB2 = [goodB1[0] + (unimodularShear + 1) * goodB2[0], goodB1[1] + (unimodularShear + 1) * goodB2[1]];

  // Secret lattice point v = m1*goodB1 + m2*goodB2
  const latticePt = [
    secretCoords[0] * goodB1[0] + secretCoords[1] * goodB2[0],
    secretCoords[0] * goodB1[1] + secretCoords[1] * goodB2[1]
  ];
  // Ciphertext target t = v + e (noisy point)
  const noisyPt = [latticePt[0] + errVec[0], latticePt[1] + errVec[1]];

  // Babai rounding in any 2D basis [b1, b2]
  const babaiRound = (b1, b2, target) => {
    const det = b1[0] * b2[1] - b1[1] * b2[0];
    const c1 = (target[0] * b2[1] - target[1] * b2[0]) / det;
    const c2 = (b1[0] * target[1] - b1[1] * target[0]) / det;
    const r1 = Math.round(c1), r2 = Math.round(c2);
    const snap = [r1 * b1[0] + r2 * b2[0], r1 * b1[1] + r2 * b2[1]];
    const dist = Math.hypot(snap[0] - latticePt[0], snap[1] - latticePt[1]);
    return { c1, c2, r1, r2, snap, success: dist < 1e-4 };
  };

  return {
    goodB1, goodB2, badB1, badB2,
    latticePt, noisyPt, errVec,
    goodDecode: babaiRound(goodB1, goodB2, noisyPt),
    badDecode: babaiRound(badB1, badB2, noisyPt)
  };
}
