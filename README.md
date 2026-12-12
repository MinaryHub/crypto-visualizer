<p align="center">
  <img src="./icon-192.png" alt="Cryptography Visualizer Lab Icon" width="96" height="96" />
</p>

<h1 align="center">Cryptography Visualizer Lab</h1>
<p align="center">
  <em>암호 알고리즘 시각화 연구실 — From Classical Ciphers to Modern Encryption</em>
</p>
<p align="center">
  <a href="https://crypto-visualizer-lovat.vercel.app/"><strong>Live Demo — crypto-visualizer-lovat.vercel.app</strong></a>
</p>

An interactive, zero-dependency static web application that visualizes **7 landmark cryptographic algorithms** across history—from Julius Caesar's ancient substitution wheel to WWII Enigma rotors, Diffie-Hellman key exchange, RSA public-key math, and authentic FIPS 197 AES-128 with live Avalanche Effect analysis.

- **English default** with instant **EN / 한국어 (Korean)** language switching
- **Dark & Light themes** with crisp SVG/DOM visualizers
- **100% authentic algorithms** verified against historical Enigma I and official FIPS 197 AES-128 test vectors

## 7 Interactive Algorithms

1. **Caesar Cipher (`BC 1C`)** — Interactive dual rotating cipher wheel, step-by-step letter trace, clickable wheel characters, and a 25-shift Brute-Force cracker.
2. **Vigenère Cipher (`16C`)** — Repeating keyword alignment strip synchronized with a live **26×26 Tabula Recta** crosshair matrix.
3. **Rail Fence Cipher (`19C`)** — Two-phase animated zigzag transposition wave (Write → Row Read) supporting 2–6 rails.
4. **Enigma I Machine (`1930–40s`)** — Authentic Rotors I, II, III wiring, double-stepping, plugboard pairs, and Reflector UKW-B with an animated round-trip electrical signal circuit.
5. **Diffie-Hellman Key Exchange (`1976`)** — Synchronized **paint mixing metaphor** + live modular exponentiation ($g^a \bmod p$) across Alice, Eve (eavesdropper), and Bob.
6. **RSA Public-Key Cryptosystem (`1977`)** — Interactive prime selector ($p, q, e$), 4-step key generation pipeline ($n, \phi(n), d$), and per-character modular encryption/decryption trace.
7. **AES-128 (`2001`)** — Authentic FIPS 197 S-Box, `ShiftRows`, `MixColumns` in $GF(2^8)$, `AddRoundKey` with real key expansion, cell-level bit inspector, and a **1-Bit Flip Avalanche Effect** comparison across 10 full rounds.

## Screenshots

All screenshots are stored in [`screenshots/`](./screenshots/):

- `01-caesar-wheel.png` · `02-vigenere-square.png` · `03-rail-fence.png` · `04-enigma-circuit.png`
- `05-diffie-hellman.png` · `06-rsa-public-key.png` · `07-aes-avalanche.png` · `08-korean-mode.png`

![Caesar Cipher Wheel](./screenshots/01-caesar-wheel.png)
![Enigma I Signal Path](./screenshots/04-enigma-circuit.png)
![AES-128 Avalanche Effect](./screenshots/07-aes-avalanche.png)
![Korean Light Mode](./screenshots/08-korean-mode.png)

## Local Run

No build tools or external CDNs required—serve the static files directly:

```bash
python3 -m http.server 3000
```

Then open `http://localhost:3000`.

## Deployment (Vercel)

```bash
npm i -g vercel
vercel --prod
```

Or import this repository directly on [Vercel](https://vercel.com/new) with Framework Preset `Other` and default output directory `.`.
