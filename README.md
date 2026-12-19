<p align="center">
  <img src="./icon-192.png" alt="Cryptography Visualizer Lab Icon" width="96" height="96" />
</p>

<h1 align="center">Cryptography Visualizer Lab <code>v2.1.1</code></h1>
<p align="center">
  <em>암호 알고리즘 시각화 연구실 — 17 Interactive Algorithms from Ancient Rome to Post-Quantum</em>
</p>
<p align="center">
  <a href="https://crypto-visualizer-lovat.vercel.app/"><strong>Live Demo — crypto-visualizer-lovat.vercel.app</strong></a>
</p>

An interactive, zero-dependency static web laboratory visualizing **17 landmark cryptographic algorithms** across history—from Julius Caesar's substitution wheel and Playfair grids to WWII Enigma rotors, One-Time Pad perfect secrecy proofs, Feistel/DES ladders, AES-128 ECB Penguin vs CBC/CTR modes, ChaCha20 ARX lanes, SHA-256 & Merkle Trees, Elliptic Curve geometry, and NIST 2024 Post-Quantum LWE Lattices.

- **English default** with instant **EN / 한국어 (Korean)** switching
- **Mobile-first touch UI** with sticky Prev/Next bar, bottom-sheet 17-algorithm drawer, 2×2 mobile comparisons, and card-style comparison view
- **Dark & Light themes** with HiDPI Canvas & SVG visualizations
- **100% authentic engines** verified against official **FIPS 197 (AES-128)**, **FIPS 180-4 (SHA-256)**, **RFC 8439 (ChaCha20)**, and historical **Enigma I / Playfair** test vectors

## 17 Interactive Algorithms

### Classical Ciphers (6)
1. **Caesar Cipher (`BC 1C`)** — Dual rotating cipher wheel with angular shift sweep arc, clickable letters, and 25-shift Brute-Force cracker.
2. **Vigenère Cipher (`16C`)** — Repeating keyword strip synchronized with a 26×26 **Tabula Recta** crosshair matrix.
3. **Rail Fence Cipher (`19C`)** — Two-phase animated zigzag transposition wave (2–6 rails).
4. **Playfair Cipher (`1854`)** — Interactive 5×5 matrix with animated SVG rectangle / row / column digraph geometry.
5. **Affine Cipher & Frequency Analysis** — 26-letter bipartite collision graph (`gcd(a, 26) = 1`) + English Chi-Squared frequency cracker bar chart.
6. **Morse Code Oscilloscope (`1844`)** — Real-time ITU timing waveform (1u dot / 3u dash / 7u gap), Web Audio telegraph synthesizer, and Enigma bridge.

### One-Time & Mechanical (2)
7. **One-Time Pad / Vernam (`1917`)** — Interactive **Perfect Secrecy Proof**: watch the exact same ciphertext decrypt cleanly into two completely different plaintexts with two valid keys.
8. **Enigma I Machine (`1930–40s`)** — Authentic Rotors I–III, double-stepping, plugboard pairs, and Reflector UKW-B with an animated round-trip electrical circuit.

### Modern Symmetric (4)
9. **Feistel Network / DES (`1977`)** — Animated multi-round Feistel ladder proving exact decryption even when round function `F` is non-invertible.
10. **AES-128 (`2001`)** — FIPS 197 4×4 state matrix (`SubBytes`, `ShiftRows`, `MixColumns`, `AddRoundKey`), byte-level inspector, and 10-round 1-bit Avalanche Effect lab.
11. **AES Block Modes — ECB vs CBC vs CTR** — Live 64×64 pixel AES-128 canvas ("ECB Penguin", Crypto Shield, Emblem Grid) showing ECB pattern leakage vs CBC/CTR noise.
12. **ChaCha20 (`2008`)** — RFC 8439 4×4 32-bit state matrix alternating color-coded Column & Diagonal ARX quarter rounds.

### Hash, Public-Key & Post-Quantum (5)
13. **SHA-256 & Merkle Tree (`2001`)** — FIPS 180-4 64-round working register inspector, 16×16 (256-bit) Avalanche Bitmap, and interactive tamper-detecting **Merkle Tree**.
14. **Diffie-Hellman Key Exchange (`1976`)** — Animated Alice–Eve–Bob public wire packet exchange + commutative paint mixing & modular exponentiation.
15. **RSA Public-Key (`1977`)** — Interactive prime selector (`p, q, e`), 4-step key generation pipeline, and per-character modular lock/unlock trace.
16. **Elliptic Curve Cryptography (`1985`)** — HiDPI Canvas chord-and-tangent reflection geometry ($y^2 = x^3 + ax + b$) + discrete finite field $\mathbb{F}_{29}$ scatter mode.
17. **Post-Quantum LWE Lattice (`2024 PQC`)** — 2D Lattice Canvas contrasting Orthogonal **Good Private Basis** vs Skewed **Bad Public Basis** under Babai nearest-plane decoding.

## Screenshots

All 22 HiDPI desktop & mobile screenshots are stored in [`screenshots/`](./screenshots/):

![AES ECB Penguin vs CBC/CTR](./screenshots/11-aes-ecb-cbc-ctr.png)
![ECC Elliptic Curve Geometry](./screenshots/17-ecc-curve.png)
![Post-Quantum LWE Lattice](./screenshots/18-lwe-lattice-pqc.png)
![SHA-256 Avalanche Bitmap](./screenshots/13-sha256-avalanche.png)
![Playfair 5x5 Geometry](./screenshots/04-playfair-grid.png)
![Korean Light Mode](./screenshots/19-korean-mode.png)

### Mobile UI (`v2.1.1`)
<p align="center">
  <img src="./screenshots/20-mobile-caesar.png" alt="Mobile Caesar Cipher" width="240" />
  <img src="./screenshots/21-mobile-drawer.png" alt="Mobile Bottom-Sheet Drawer" width="240" />
  <img src="./screenshots/22-mobile-modes-ko.png" alt="Mobile Korean Light 2x2 Modes" width="240" />
</p>

## Local Run

```bash
python3 -m http.server 3000
```

Open `http://localhost:3000`.

## Deployment (Vercel)

```bash
npm i -g vercel
vercel --prod
```
