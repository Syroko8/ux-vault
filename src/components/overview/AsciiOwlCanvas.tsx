import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ICON_PATHS } from '../ui/iconPaths';

export type VaultCategory = 'none' | 'typography' | 'components' | 'skills' | 'palettes';

export interface EyeSpot {
  /** Coordenada X normalizada sobre la imagen (0 = izquierda, 1 = derecha). */
  x: number;
  /** Coordenada Y normalizada sobre la imagen (0 = arriba, 1 = abajo). */
  y: number;
  /** Radio de influencia normalizado (por defecto 0.08). */
  radius?: number;
}

export interface AsciiOwlCanvasProps {
  /** Ruta a la imagen del búho (ej. "/images/09-dither-ascii-maker.jpg"). */
  src: string;
  /** Mapa de profundidad opcional en escala de grises (blanco = más cerca). */
  depthSrc?: string;
  /** Progreso del scroll de la pista del Hero (0 → 1). Se suaviza internamente. */
  scrollProgress?: number;
  /** Categoría activa en hover para reensamblar las partículas en un símbolo 3D. */
  activeCategory?: VaultCategory;
  /** Resolución de la rejilla ASCII (columnas). Más alto = más detalle. */
  columns?: number;
  /** Posición [x, y] (0..1) del búho en el Hero. */
  heroOrigin?: [number, number];
  /** Posición [x, y] (0..1) del símbolo al hacer hover en el menú inferior. */
  menuOrigin?: [number, number];
  /**
   * Integración: altura del símbolo de categoría como fracción de la altura del viewport
   * (p. ej. 0.3). Sin definir mantiene el tamaño original del componente.
   */
  menuSize?: number;
  /** Escala general del búho (0.6 a 1.5). */
  scale?: number;
  /** Intensidad del volumen 3D en el eje Z (0.2 a 1.5). */
  depthStrength?: number;
  /** Coordenadas aproximadas de los ojos/acentos brillantes en la imagen. */
  eyes?: EyeSpot[];
  /** Color de fondo del canvas en RGB normalizado o CSS hex (por defecto #0a0a0a). */
  background?: string;
  /** Velocidad de la animación viva de glifos y brillo (0 = estático, 1 = normal). */
  pulseSpeed?: number;
  /** Fuerza de la onda al hacer clic (0 a 2). */
  scatter?: number;
  /** Pausar el bucle de renderizado. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

const GLYPHS = ' .:+xo%#MW@';
const MAX_DPR = 2;
const STEP = 1 / 60;
const SPRING_K = 28;
const SPRING_C = 7.4;
const SHOCK_SPEED = 3.2;
const SHOCK_LIFE = 0.75;

/*
 * Coreografía del scroll (sobre `smoothScroll`, 0 → 1), en fases separadas:
 *   0.00 – 0.32  Reposo: el título se desvanece (0 – 0.22) y el búho queda quieto e intacto un poco más.
 *   0.32 – 0.80  Vuelo 3D (modo 'owl'): zoom puro; cada partícula sale estrictamente hacia fuera y
 *                hacia la cámara, disolviéndose en los bordes (viñeta) y desvaneciéndose al final.
 *   0.80 – 1.00  Polvo (modo 'dust'): al cruzar 0.80 las partículas, ya invisibles, se recolocan de golpe
 *                en el campo de polvo y aparecen con un fundido. Sin mezclas entre búho y polvo,
 *                así ninguna partícula cruza la pantalla.
 * Al volver a 'owl' (scroll hacia arriba) se colocan en su posición expandida y entran desde los bordes.
 * El morph de categoría solo se permite en modo 'dust'.
 */
const PHASE_FLY_START = 0.32;
const PHASE_FLY_END = 0.8;
const SCROLL_DAMPING = 4.5;
const AMBIENT_DIM = 0.2; // brillo del polvo de fondo
const MORPH_DIM = 0.62;  // brillo del emblema de categoría (sutil tras las tarjetas)
const OWL_FADE_SPAN = 0.06;  // el vuelo se desvanece en [FLY_END - span, FLY_END] antes del cambio de modo
const DUST_FADE_SPAN = 0.1;  // el polvo aparece en [FLY_END, FLY_END + span] tras el cambio de modo
const EMBLEM_EXTENT = 1.65;  // lado en mundo del lienzo de cada símbolo (ver generateCategoryTarget)

const DEFAULT_EYES: EyeSpot[] = [
  { x: 0.28, y: 0.50, radius: 0.085 },
  { x: 0.68, y: 0.50, radius: 0.095 },
];

/* ============================== SHADERS WebGL2 ============================== */

const VERT_SRC = `#version 300 es
layout(location = 0) in vec4 aPosEnergy; // xyz: posición mundo, w: energía/agitación (0..1)
layout(location = 1) in vec4 aMeta;      // x: luminancia base, y: random 0..1, z: peso de ojo, w: rol (1=principal, 0=halo)
layout(location = 2) in vec3 aTint;      // color RGB muestreado de la imagen original

uniform mat4 uViewProj;
uniform vec2 uShift;
uniform float uTime;
uniform float uPulseSpeed;
uniform float uPointScale;
uniform float uGlyphCount;
uniform float uEyeBlink;
uniform float uEyeGlow;
uniform float uGlobalDim;
uniform float uMorphAmount;
uniform float uVignette; // 0..1: disolución radial en los bordes de pantalla durante el vuelo

out float vGlyph;
out vec3 vColor;
out float vAlpha;
out float vGlow;

// Ruido de valor 3D ligero para animar zonas de brillo y cambio de caracteres
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}

// Paleta térmica fiel a UX Vault y al búho ASCII
vec3 thermalRamp(float t) {
  vec3 c0 = vec3(0.48, 0.07, 0.03); // brasa profunda
  vec3 c1 = vec3(1.00, 0.29, 0.12); // bermellón VAULT
  vec3 c2 = vec3(1.00, 0.68, 0.26); // ámbar cálido
  vec3 c3 = vec3(1.00, 0.96, 0.88); // blanco incandescente
  if (t < 0.35) return mix(c0, c1, t / 0.35);
  if (t < 0.72) return mix(c1, c2, (t - 0.35) / 0.37);
  return mix(c2, c3, (t - 0.72) / 0.28);
}

void main() {
  vec3 pos = aPosEnergy.xyz;
  float energy = aPosEnergy.w;
  float baseLum = aMeta.x;
  float rnd = aMeta.y;
  float eyeW = aMeta.z * (1.0 - uMorphAmount);

  vec4 clip = uViewProj * vec4(pos, 1.0);
  clip.xy += uShift * clip.w;
  gl_Position = clip;

  // Desvanece partículas demasiado cerca o detrás de la lente al atravesar el búho
  float nearFade = smoothstep(0.32, 1.15, clip.w);

  // Onda orgánica de respiración que expande y contrae las áreas de brillo
  float t = uTime * uPulseSpeed;
  float wave = noise3(pos * 2.1 + vec3(0.0, -t * 0.42, t * 0.28));
  float micro = noise3(pos * 5.2 + vec3(t * 0.6, t * 0.2, rnd * 8.0));
  float lumDelta = (wave - 0.5) * 0.42 + (micro - 0.5) * 0.14;

  float lum = clamp(baseLum + lumDelta + energy * 0.48, 0.04, 1.0);

  // Ojos: parpadeo y destello al acercar el puntero
  if (eyeW > 0.01) {
    float eyeBoost = eyeW * (0.22 + uEyeGlow * 0.65);
    lum = clamp((lum + eyeBoost) * mix(1.0, uEyeBlink, eyeW), 0.03, 1.0);
  }

  // Índice de carácter conducido por luminancia + scramble cuando la partícula vuela
  float gIdx = floor(clamp(lum, 0.05, 0.999) * uGlyphCount);
  if (energy > 0.14) {
    float scramble = floor(fract(rnd * 97.3 + floor(uTime * 16.0) * 0.37) * (uGlyphCount - 1.0)) + 1.0;
    gIdx = mix(gIdx, scramble, smoothstep(0.14, 0.48, energy));
  }
  vGlyph = clamp(floor(gIdx), 0.0, uGlyphCount - 1.0);

  // Mezcla el color térmico dinámico con el tono original muestreado del búho
  vec3 thermal = thermalRamp(lum);
  vec3 orig = aTint * (0.75 + lum * 0.65);
  vec3 col = mix(orig, thermal, clamp(0.45 + uMorphAmount * 0.5 + energy * 0.4 + abs(lumDelta), 0.0, 1.0));
  // Tinte más bermellón en ojos activos
  col = mix(col, vec3(1.0, 0.34, 0.14) * (1.2 + uEyeGlow * 0.6), eyeW * (0.5 + 0.5 * uEyeGlow));

  vColor = col;
  vGlow = clamp(lum * 0.75 + energy * 0.65 + eyeW * uEyeGlow * 0.7, 0.0, 1.4);

  // Atenuación en modo polvo ambiental / partículas de halo
  float roleVis = mix(1.0, aMeta.w, uMorphAmount * 0.75);
  vAlpha = nearFade * uGlobalDim * roleVis * (0.32 + 0.68 * lum);

  // Viñeta radial: los caracteres se disuelven al llegar a los bordes en vez de desaparecer de golpe
  vec2 ndc = clip.xy / max(clip.w, 1e-4);
  float edgeFade = 1.0 - smoothstep(0.62, 1.02, length(ndc));
  vAlpha *= mix(1.0, edgeFade, uVignette);

  float sizePx = (uPointScale / max(clip.w, 0.25)) * (0.82 + 0.38 * lum + 0.28 * energy);
  gl_PointSize = clamp(sizePx, 3.0, 54.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in float vGlyph;
in vec3 vColor;
in float vAlpha;
in float vGlow;

uniform sampler2D uAtlas;
uniform float uGlyphCount;

out vec4 outColor;

void main() {
  if (vAlpha <= 0.005) discard;
  vec2 uv = vec2((vGlyph + gl_PointCoord.x) / uGlyphCount, gl_PointCoord.y);
  float sampleA = texture(uAtlas, uv).a;
  if (sampleA <= 0.02) discard;

  // Núcleo nítido del carácter + halo cálido tipo monitor CRT
  float core = smoothstep(0.42, 0.85, sampleA);
  float halo = sampleA * 0.55 * vGlow;
  vec3 rgb = vColor * (core * 1.25 + halo);
  float alpha = clamp((core * 0.95 + halo * 0.55) * vAlpha, 0.0, 1.0);
  outColor = vec4(rgb, alpha);
}
`;

/* ============================ UTILIDADES MAT4 & RNG ============================ */

function mulberry32(seed: number) {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return [0.04, 0.04, 0.04];
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function mat4Perspective(out: Float32Array, fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
}

function mat4LookAt(out: Float32Array, eye: [number, number, number], target: [number, number, number]) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  // up = (0, 1, 0) -> x = cross(up, z)
  let xx = zz, xy = 0, xz = -zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  // y = cross(z, x)
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
}

function mat4Mul(out: Float32Array, a: Float32Array, b: Float32Array) {
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
}

/* ============================ ATLAS DE CARACTERES ============================ */

function createGlyphAtlas(gl: WebGL2RenderingContext): WebGLTexture | null {
  const cell = 64;
  const canvas = document.createElement('canvas');
  canvas.width = cell * GLYPHS.length;
  canvas.height = cell;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = `700 ${Math.round(cell * 0.7)}px "JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Halo suave integrado en el canal alfa + carácter nítido encima
  for (let i = 0; i < GLYPHS.length; i++) {
    const cx = i * cell + cell * 0.5;
    const cy = cell * 0.52;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
    ctx.shadowBlur = 9;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillText(GLYPHS[i], cx, cy);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(GLYPHS[i], cx, cy);
    ctx.restore();
  }

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

/* ====================== MUESTREO DEL BÚHO Y CATEGORÍAS ====================== */

interface ParticleCloud {
  count: number;
  homeOwl: Float32Array;  // xyz por partícula
  homeDust: Float32Array; // xyz disperso para el fondo del menú
  meta: Float32Array;     // [baseLum, rand, eyeWeight, roleWeight]
  tint: Float32Array;     // rgb
  categories: Record<Exclude<VaultCategory, 'none'>, Float32Array>;
  cellWorldSize: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function generateCategoryTarget(
  cat: Exclude<VaultCategory, 'none'>,
  count: number,
  seed: number
): Float32Array {
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.clearRect(0, 0, size, size);
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';

  if (cat === 'typography') {
    g.font = '800 92px ui-sans-serif, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Aa', size / 2, size / 2 + 4);
  } else {
    // Integración: los demás símbolos reutilizan los iconos de la barra de navegación
    // (trazos SVG 24×24 con extremos redondeados), escalados al lienzo de muestreo.
    const k = 5.6;
    g.save();
    g.translate(size / 2 - 12 * k, size / 2 - 12 * k);
    g.scale(k, k);
    g.lineWidth = 1.9;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke(new Path2D(ICON_PATHS[cat]));
    g.restore();
  }

  const data = g.getImageData(0, 0, size, size).data;
  const pts: Array<[number, number]> = [];
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      if (data[(y * size + x) * 4 + 3] > 110) {
        pts.push([(x / size - 0.5) * 1.65, (0.5 - y / size) * 1.65]);
      }
    }
  }

  const rnd = mulberry32(seed);
  // Barajado determinista para distribución uniforme
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }

  const out = new Float32Array(count * 3);
  const usable = Math.max(1, pts.length);
  for (let i = 0; i < count; i++) {
    if (i < count * 0.72) {
      const p = pts[i % usable];
      out[i * 3] = p[0] + (rnd() - 0.5) * 0.025;
      out[i * 3 + 1] = p[1] + (rnd() - 0.5) * 0.025;
      out[i * 3 + 2] = (rnd() - 0.5) * 0.35 + (1 - Math.hypot(p[0], p[1]) * 0.5) * 0.25;
    } else {
      // Halo orbital suave alrededor del símbolo
      const ang = rnd() * Math.PI * 2;
      const rad = 1.05 + rnd() * 1.1;
      out[i * 3] = Math.cos(ang) * rad;
      out[i * 3 + 1] = Math.sin(ang) * rad * 0.75;
      out[i * 3 + 2] = -0.35 + (rnd() - 0.5) * 0.8;
    }
  }
  return out;
}

function sampleOwlImage(
  img: HTMLImageElement,
  depthImg: HTMLImageElement | null,
  cols: number,
  depthStrength: number,
  eyes: EyeSpot[]
): ParticleCloud {
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const rows = Math.max(24, Math.round(cols / aspect));
  const sub = 4; // Bloque 4x4 por celda para evitar aliasing sobre imágenes ya ASCII
  const w = cols * sub;
  const h = rows * sub;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;

  let dpx: Uint8ClampedArray | null = null;
  if (depthImg) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(depthImg, 0, 0, w, h);
    dpx = ctx.getImageData(0, 0, w, h).data;
  }

  const worldW = 2.0;
  const worldH = worldW / aspect;
  const rnd = mulberry32(42);

  const owlArr: number[] = [];
  const metaArr: number[] = [];
  const tintArr: number[] = [];

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      let sumLum = 0;
      let maxLum = 0;
      let wr = 0, wg = 0, wb = 0, weightSum = 0;
      let depthAcc = 0;

      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const idx = ((gy * sub + sy) * w + (gx * sub + sx)) * 4;
          const r = px[idx] / 255;
          const g = px[idx + 1] / 255;
          const b = px[idx + 2] / 255;
          const l = 0.299 * r + 0.587 * g + 0.114 * b;
          sumLum += l;
          if (l > maxLum) maxLum = l;
          if (l > 0.04) {
            wr += r * l;
            wg += g * l;
            wb += b * l;
            weightSum += l;
          }
          if (dpx) depthAcc += dpx[idx] / 255;
        }
      }

      const avgLum = sumLum / (sub * sub);
      const lum = avgLum * 0.42 + maxLum * 0.58;
      if (lum < 0.085) continue; // Ignora fondo negro

      const u = (gx + 0.5) / cols;
      const v = (gy + 0.5) / rows;
      const wx = (u - 0.5) * worldW;
      const wy = (0.5 - v) * worldH;

      // Relieve 3D: mapa de profundidad explícito o domo facial + luminancia
      let z: number;
      if (dpx) {
        const dVal = depthAcc / (sub * sub);
        z = (dVal - 0.5) * depthStrength;
      } else {
        const dx = (u - 0.5) * 1.9;
        const dy = (v - 0.46) * 1.7;
        const dome = Math.exp(-(dx * dx + dy * dy) * 1.25);
        z = ((lum * 0.62 + dome * 0.48) - 0.48) * depthStrength + (rnd() - 0.5) * 0.06;
      }

      // Peso de ojo (por proximidad a `eyes`)
      let eyeW = 0;
      for (const eye of eyes) {
        const er = eye.radius ?? 0.08;
        const dist = Math.hypot(u - eye.x, (v - eye.y) / aspect);
        eyeW = Math.max(eyeW, 1 - smoothstep(er * 0.35, er, dist));
      }

      const cr = weightSum > 0 ? wr / weightSum : 1;
      const cg = weightSum > 0 ? wg / weightSum : 0.4;
      const cb = weightSum > 0 ? wb / weightSum : 0.18;

      owlArr.push(wx, wy, z);
      metaArr.push(clamp(lum, 0.08, 1), rnd(), eyeW, 1);
      tintArr.push(cr, cg, cb);
    }
  }

  const count = owlArr.length / 3;
  const homeOwl = new Float32Array(owlArr);
  const meta = new Float32Array(metaArr);
  const tint = new Float32Array(tintArr);

  // Marca ~28% como partículas de halo cuando se morphing a categoría
  for (let i = Math.floor(count * 0.72); i < count; i++) {
    meta[i * 4 + 3] = 0.25;
  }

  // Posiciones de polvo ambiental flotante (después de atravesar el búho)
  const homeDust = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    homeDust[i * 3] = (rnd() - 0.5) * 4.4;
    homeDust[i * 3 + 1] = (rnd() - 0.5) * 2.8;
    homeDust[i * 3 + 2] = -0.9 + (rnd() - 0.5) * 1.6;
  }

  return {
    count,
    homeOwl,
    homeDust,
    meta,
    tint,
    categories: {
      typography: generateCategoryTarget('typography', count, 101),
      components: generateCategoryTarget('components', count, 202),
      skills: generateCategoryTarget('skills', count, 303),
      palettes: generateCategoryTarget('palettes', count, 404),
    },
    cellWorldSize: worldW / cols,
  };
}

function compileProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('AsciiOwl shader error:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = mk(gl.VERTEX_SHADER, vsSrc);
  const fs = mk(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error('AsciiOwl link error:', gl.getProgramInfoLog(p));
    return null;
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return p;
}

/* ============================ COMPONENTE REACT ============================ */

export function AsciiOwlCanvas(props: AsciiOwlCanvasProps) {
  const {
    src,
    depthSrc,
    columns = 98,
    depthStrength = 0.72,
    eyes = DEFAULT_EYES,
    background = '#0a0a0a',
    className,
    style,
  } = props;

  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  // Integración: sincroniza las props más recientes fuera del render (regla react-hooks/refs).
  useLayoutEffect(() => {
    latest.current = props;
  });

  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      setFallback(true);
      return;
    }

    let disposed = false;
    let raf = 0;
    let lost = false;
    let visible = true;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bgRgb = parseHexRgb(background);

    let prog: WebGLProgram | null = null;
    let atlasTex: WebGLTexture | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let posBuf: WebGLBuffer | null = null;
    let metaBuf: WebGLBuffer | null = null;
    let tintBuf: WebGLBuffer | null = null;

    const uni: Record<string, WebGLUniformLocation | null> = {};

    // Estado de física y cámara
    let cloud: ParticleCloud | null = null;
    let posEnergy = new Float32Array(0);
    let vel = new Float32Array(0);

    interface Shock { x: number; y: number; at: number; power: number }
    let shocks: Shock[] = [];

    const proj = new Float32Array(16);
    const view = new Float32Array(16);
    const vp = new Float32Array(16);

    const mouseNDC = { x: 0, y: 0, active: false };
    const camAngles = { yaw: 0, pitch: 0 };
    const pointerWorld: [number, number] | null = [0, 0];
    let hasPointerWorld = false;

    let simTime = 0;
    let lastNow = 0;
    let acc = 0;
    let morphAmount = 0;
    let eyeGlow = 0;
    let nextBlinkAt = 3.2;
    let lastCategory: Exclude<VaultCategory, 'none'> = 'typography';
    // Scroll suavizado con amortiguación exponencial: nunca se usa el valor crudo en los objetivos.
    let smoothScroll = -1;
    // Modo de escena: 'owl' (reposo + vuelo) o 'dust' (polvo de fondo + morph). El cambio es un salto invisible.
    let sceneMode: 'owl' | 'dust' = 'owl';
    // El morph solo actúa cuando el vuelo ha terminado, para que los objetivos no compitan.
    const effectiveCategory = (): VaultCategory =>
      smoothScroll >= PHASE_FLY_END ? latest.current.activeCategory ?? 'none' : 'none';
    let shiftX = 0;
    let shiftY = 0;
    const fovY = (38 * Math.PI) / 180;
    let camDist = 3.4;
    let camEye: [number, number, number] = [0, 0, 3.4];
    // Escala del símbolo para que ocupe `menuSize` del alto del viewport con la cámara asentada.
    let menuWorldScale = 1;

    const initGL = (data: ParticleCloud) => {
      prog = compileProgram(gl, VERT_SRC, FRAG_SRC);
      atlasTex = createGlyphAtlas(gl);
      if (!prog || !atlasTex) return false;

      for (const k of [
        'uViewProj', 'uShift', 'uTime', 'uPulseSpeed', 'uPointScale',
        'uGlyphCount', 'uAtlas', 'uEyeBlink', 'uEyeGlow', 'uGlobalDim', 'uMorphAmount', 'uVignette',
      ]) {
        uni[k] = gl.getUniformLocation(prog, k);
      }

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, posEnergy.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

      metaBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.meta, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);

      tintBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, tintBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data.tint, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);

      return true;
    };

    const resize = () => {
      const r = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const W = Math.max(1, Math.round(r.width * dpr));
      const H = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
    };

    const updateCamera = (dt: number) => {
      const p = latest.current;
      const targetScroll = clamp(p.scrollProgress ?? 0, 0, 1);
      if (smoothScroll < 0) smoothScroll = targetScroll;
      smoothScroll += (targetScroll - smoothScroll) * (1 - Math.exp(-dt * SCROLL_DAMPING));
      const scroll = smoothScroll;
      const scale = clamp(p.scale ?? 1, 0.55, 1.6);
      const activeCat = effectiveCategory();

      // Transición suave entre origen del Hero, centro (polvo) y origen del menú
      const hOrg = p.heroOrigin ?? [0.68, 0.5];
      const mOrg = p.menuOrigin ?? [0.72, 0.52];
      const settle = smoothstep(PHASE_FLY_END, 1, scroll);
      const targetOrgX =
        activeCat !== 'none'
          ? mOrg[0]
          : hOrg[0] * (1 - settle) + 0.5 * settle;
      const targetOrgY =
        activeCat !== 'none'
          ? mOrg[1]
          : hOrg[1] * (1 - settle) + 0.5 * settle;

      const targetShiftX = (targetOrgX - 0.5) * 2;
      const targetShiftY = (0.5 - targetOrgY) * 2;
      const k = 1 - Math.exp(-dt * 6);
      shiftX += (targetShiftX - shiftX) * k;
      shiftY += (targetShiftY - shiftY) * k;

      // Paralaje 3D sutil siguiendo el puntero
      const targetYaw = mouseNDC.active ? mouseNDC.x * 0.28 : Math.sin(simTime * 0.35) * 0.08;
      const targetPitch = mouseNDC.active ? -mouseNDC.y * 0.18 : Math.cos(simTime * 0.28) * 0.04;
      camAngles.yaw += (targetYaw - camAngles.yaw) * k;
      camAngles.pitch += (targetPitch - camAngles.pitch) * k;

      const aspect = canvas.width / Math.max(1, canvas.height);
      const baseDist = (aspect < 1 ? 4.3 : 3.15) / scale;
      menuWorldScale = p.menuSize
        ? clamp((p.menuSize * 2 * baseDist * Math.tan(fovY / 2)) / EMBLEM_EXTENT, 0.1, 1.5)
        : 1;
      // La cámara no se mueve hasta que el título se ha ido; luego avanza a través del búho y retrocede al asentarse
      const fly = smoothstep(PHASE_FLY_START, PHASE_FLY_END, scroll);
      const push = fly * 1.17 * (1 - settle);
      camDist = Math.max(1.2, baseDist - push);

      const cy = Math.cos(camAngles.yaw), sy = Math.sin(camAngles.yaw);
      const cp = Math.cos(camAngles.pitch), sp = Math.sin(camAngles.pitch);
      camEye = [camDist * sy * cp, camDist * sp, camDist * cy * cp];

      mat4Perspective(proj, fovY, aspect, 0.1, 20.0);
      mat4LookAt(view, camEye, [0, 0, 0]);
      mat4Mul(vp, proj, view);

      // Proyecta el puntero al plano Z = 0 del búho para repulsión física
      if (mouseNDC.active && pointerWorld) {
        const tanHalf = Math.tan(fovY / 2);
        // Base de la cámara desde la matriz `view`
        const rx = view[0], ry = view[4], rz = view[8];
        const ux = view[1], uy = view[5], uz = view[9];
        const fx = -view[2], fy = -view[6], fz = -view[10];

        const sx = (mouseNDC.x - shiftX) * tanHalf * aspect;
        const syRay = (mouseNDC.y - shiftY) * tanHalf;
        const dx = fx + rx * sx + ux * syRay;
        const dy = fy + ry * sx + uy * syRay;
        const dz = fz + rz * sx + uz * syRay;

        if (Math.abs(dz) > 1e-4) {
          const t = -camEye[2] / dz;
          pointerWorld[0] = camEye[0] + dx * t;
          pointerWorld[1] = camEye[1] + dy * t;
          hasPointerWorld = true;
        }
      } else {
        hasPointerWorld = false;
      }
    };

    const stepPhysics = () => {
      if (!cloud) return;
      const scroll = smoothScroll < 0 ? 0 : smoothScroll;
      const { count, homeOwl, homeDust, meta, categories } = cloud;

      // Cambio de modo: recolocación instantánea mientras todo está invisible (fundidos en `draw`)
      const nextMode = scroll >= PHASE_FLY_END ? 'dust' : 'owl';
      if (nextMode !== sceneMode) {
        sceneMode = nextMode;
        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          const i4 = i * 4;
          const rnd = meta[i4 + 1];
          if (sceneMode === 'dust') {
            posEnergy[i4] = homeDust[i3] + Math.sin(simTime * 0.3 + rnd * 12) * 0.14;
            posEnergy[i4 + 1] = homeDust[i3 + 1] + Math.cos(simTime * 0.25 + rnd * 9) * 0.12;
            posEnergy[i4 + 2] = homeDust[i3 + 2];
          } else {
            // Posición totalmente expandida del vuelo (local = 1): entrarán desde los bordes
            const ox = homeOwl[i3], oy = homeOwl[i3 + 1], oz = homeOwl[i3 + 2];
            const radial = Math.hypot(ox, oy) || 0.001;
            const burst = 1.35 + rnd * 1.1;
            posEnergy[i4] = ox + (ox / radial) * burst;
            posEnergy[i4 + 1] = oy + (oy / radial) * burst;
            posEnergy[i4 + 2] = oz + 2.1 + rnd * 1.6;
            morphAmount = 0;
          }
          posEnergy[i4 + 3] = 0;
          vel[i3] = 0;
          vel[i3 + 1] = 0;
          vel[i3 + 2] = 0;
        }
        shocks = [];
      }

      const activeCat = effectiveCategory();
      if (activeCat !== 'none') lastCategory = activeCat;

      const targetMorph = activeCat !== 'none' ? 1 : 0;
      morphAmount += (targetMorph - morphAmount) * (1 - Math.exp(-STEP * 7));

      // Expansión radial monótona: las partículas pasan más allá de la lente y no regresan al búho.
      // Lineal (no smoothstep) para que el flujo escalonado llegue hasta el final de la fase.
      const tunnel = clamp((scroll - PHASE_FLY_START) / (PHASE_FLY_END - PHASE_FLY_START), 0, 1);
      const dustMode = sceneMode === 'dust';

      const catArr = categories[lastCategory];

      shocks = shocks.filter((s) => simTime - s.at < SHOCK_LIFE);

      const fingerR = 0.12;
      const fingerR2 = fingerR * fingerR;
      let eyeProximity = 0;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const i4 = i * 4;
        const rnd = meta[i4 + 1];

        // 1. Posición objetivo: modo 'owl' (búho → vuelo) o modo 'dust' (polvo → categoría en hover)
        let tx: number, ty: number, tz: number;
        if (!dustMode) {
          const ox = homeOwl[i3];
          const oy = homeOwl[i3 + 1];
          const oz = homeOwl[i3 + 2];
          const radial = Math.hypot(ox, oy) || 0.001;
          // Vuelo escalonado y estrictamente hacia fuera (+ hacia la cámara): un zoom puro,
          // cada partícula cruza el borde en un momento distinto según `rnd`.
          // Inicio repartido hasta casi el final para que el flujo dure hasta el fundido de salida.
          const local = smoothstep(rnd * 0.86, rnd * 0.86 + 0.14, tunnel);
          const burst = local * (1.35 + rnd * 1.1);
          tx = ox + (ox / radial) * burst;
          ty = oy + (oy / radial) * burst;
          tz = oz + local * (2.1 + rnd * 1.6);
        } else {
          // Deriva lenta en modo polvo ambiental
          tx = homeDust[i3] + Math.sin(simTime * 0.3 + rnd * 12) * 0.14;
          ty = homeDust[i3 + 1] + Math.cos(simTime * 0.25 + rnd * 9) * 0.12;
          tz = homeDust[i3 + 2];
        }

        if (dustMode && morphAmount > 0.001) {
          tx = tx * (1 - morphAmount) + catArr[i3] * menuWorldScale * morphAmount;
          ty = ty * (1 - morphAmount) + catArr[i3 + 1] * menuWorldScale * morphAmount;
          tz = tz * (1 - morphAmount) + catArr[i3 + 2] * menuWorldScale * morphAmount;
        }

        let x = posEnergy[i4];
        let y = posEnergy[i4 + 1];
        let z = posEnergy[i4 + 2];
        let e = posEnergy[i4 + 3];
        let vx = vel[i3];
        let vy = vel[i3 + 1];
        let vz = vel[i3 + 2];

        // 2. Resorte amortiguado hacia el objetivo
        vx += (SPRING_K * (tx - x) - SPRING_C * vx) * STEP;
        vy += (SPRING_K * (ty - y) - SPRING_C * vy) * STEP;
        vz += (SPRING_K * (tz - z) - SPRING_C * vz) * STEP;

        // 3. Repulsión táctil con el puntero
        if (hasPointerWorld && pointerWorld) {
          const pdx = x - pointerWorld[0];
          const pdy = y - pointerWorld[1];
          const d2 = pdx * pdx + pdy * pdy;
          if (d2 < fingerR2) {
            const d = Math.sqrt(d2) || 0.001;
            const force = (1 - d / fingerR) * 6.5;
            vx += (pdx / d) * force * STEP * 20;
            vy += (pdy / d) * force * STEP * 20;
            vz += (0.5 - rnd) * force * STEP * 14;
            e = Math.min(1, e + (1 - d / fingerR) * 0.55);
          }
          if (meta[i4 + 2] > 0.25 && d2 < 0.36) {
            eyeProximity = Math.max(eyeProximity, 1 - Math.sqrt(d2) / 0.6);
          }
        }

        // 4. Onda expansiva al hacer clic
        for (let s = 0; s < shocks.length; s++) {
          const sh = shocks[s];
          const sdx = x - sh.x;
          const sdy = y - sh.y;
          const dist = Math.hypot(sdx, sdy) || 0.001;
          const r0 = (simTime - sh.at) * SHOCK_SPEED;
          const r1 = (simTime + STEP - sh.at) * SHOCK_SPEED;
          if (dist > r0 && dist <= r1) {
            const amp = sh.power * 3.8 * Math.exp(-dist * 0.7) * (0.6 + 0.8 * rnd);
            vx += (sdx / dist) * amp;
            vy += (sdy / dist) * amp;
            vz += (0.4 + rnd) * amp * 0.9;
            e = 1;
          }
        }

        x += vx * STEP;
        y += vy * STEP;
        z += vz * STEP;

        const speed = Math.hypot(vx, vy, vz);
        e = clamp(Math.max(e * Math.exp(-STEP * 3.4), speed * 0.22), 0, 1);

        posEnergy[i4] = x;
        posEnergy[i4 + 1] = y;
        posEnergy[i4 + 2] = z;
        posEnergy[i4 + 3] = e;
        vel[i3] = vx;
        vel[i3 + 1] = vy;
        vel[i3 + 2] = vz;
      }

      eyeGlow += (eyeProximity - eyeGlow) * (1 - Math.exp(-STEP * 8));
      simTime += STEP;
    };

    const draw = () => {
      if (!cloud || !prog || !atlasTex || lost) return;
      const p = latest.current;
      const scroll = smoothScroll < 0 ? 0 : smoothScroll;

      // 'owl': brillo pleno que se funde a 0 justo antes del cambio de modo.
      // 'dust': aparece desde 0 hasta un polvo muy tenue (para no tapar el texto del menú),
      // recuperando un brillo moderado al hacer hover en una categoría.
      let globalDim: number;
      let vignette = 0;
      if (sceneMode === 'owl') {
        globalDim = 1 - smoothstep(PHASE_FLY_END - OWL_FADE_SPAN, PHASE_FLY_END, scroll);
        vignette = smoothstep(PHASE_FLY_START, PHASE_FLY_START + 0.08, scroll);
      } else {
        const settledDim = AMBIENT_DIM + (MORPH_DIM - AMBIENT_DIM) * morphAmount;
        globalDim = smoothstep(PHASE_FLY_END, PHASE_FLY_END + DUST_FADE_SPAN, scroll) * settledDim;
      }

      // Parpadeo natural cada ~4-6 segundos
      let blink = 1;
      if (!reduceMotion.matches && simTime >= nextBlinkAt) {
        const dtBlink = simTime - nextBlinkAt;
        if (dtBlink < 0.16) {
          blink = Math.abs(Math.cos((dtBlink / 0.16) * Math.PI));
        } else {
          nextBlinkAt = simTime + 3.6 + ((Math.sin(simTime * 13.7) * 0.5 + 0.5) * 2.8);
        }
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(bgRgb[0], bgRgb[1], bgRgb[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, posEnergy);

      gl.useProgram(prog);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // Mezcla aditiva CRT

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);

      const focal = (canvas.height * 0.5) / Math.tan(fovY / 2);
      // Integración: un símbolo reducido usa glifos algo más finos para conservar su forma.
      const glyphScale = 1 - morphAmount * (1 - clamp(Math.sqrt(menuWorldScale), 0.5, 1));
      const pointScale = cloud.cellWorldSize * 1.68 * focal * glyphScale;

      gl.uniformMatrix4fv(uni.uViewProj, false, vp);
      gl.uniform2f(uni.uShift, shiftX, shiftY);
      gl.uniform1f(uni.uTime, simTime);
      gl.uniform1f(uni.uPulseSpeed, reduceMotion.matches ? 0 : (p.pulseSpeed ?? 1));
      gl.uniform1f(uni.uPointScale, pointScale);
      gl.uniform1f(uni.uGlyphCount, GLYPHS.length);
      gl.uniform1i(uni.uAtlas, 0);
      gl.uniform1f(uni.uEyeBlink, blink);
      gl.uniform1f(uni.uEyeGlow, eyeGlow);
      gl.uniform1f(uni.uGlobalDim, globalDim);
      gl.uniform1f(uni.uMorphAmount, morphAmount);
      gl.uniform1f(uni.uVignette, vignette);

      gl.drawArrays(gl.POINTS, 0, cloud.count);
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed || lost || !visible || document.hidden || latest.current.paused) return;
      resize();
      const dt = lastNow ? Math.min(0.08, (now - lastNow) / 1000) : STEP;
      lastNow = now;

      updateCamera(dt);

      if (!reduceMotion.matches) {
        acc += dt;
        let steps = 0;
        while (acc >= STEP && steps < 3) {
          stepPhysics();
          acc -= STEP;
          steps++;
        }
        if (acc > STEP) acc = 0;
      }

      draw();
      raf = requestAnimationFrame(frame);
    };

    const schedule = () => {
      if (!raf && !disposed && !lost && visible && !document.hidden) {
        lastNow = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    // Eventos globales (funciona incluso con `pointer-events: none` sobre el canvas)
    const onPointerMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      mouseNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouseNDC.y = 1 - ((e.clientY - r.top) / r.height) * 2;
      mouseNDC.active =
        e.clientX >= r.left && e.clientX <= r.right &&
        e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const onPointerLeave = () => { mouseNDC.active = false; };
    const onPointerDown = (e: PointerEvent) => {
      if (reduceMotion.matches) return;
      // Evita interferir al hacer clic en enlaces o botones
      const target = e.target as HTMLElement | null;
      if (target?.closest('a, button, input, textarea, [role="listbox"]')) return;
      if (hasPointerWorld && pointerWorld) {
        shocks.push({
          x: pointerWorld[0],
          y: pointerWorld[1],
          at: simTime,
          power: latest.current.scatter ?? 1,
        });
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    const ro = new ResizeObserver(() => { resize(); if (!raf) draw(); });
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    io.observe(host);

    const onVis = () => { if (!document.hidden) schedule(); };
    document.addEventListener('visibilitychange', onVis);

    const onLost = (e: Event) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; };
    const onRestored = () => { lost = false; if (cloud && initGL(cloud)) schedule(); };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    // Carga de imagen(es) y arranque
    Promise.all([loadImage(src), depthSrc ? loadImage(depthSrc) : Promise.resolve(null)])
      .then(([img, dImg]) => {
        if (disposed) return;
        cloud = sampleOwlImage(img, dImg, columns, depthStrength, eyes);
        posEnergy = new Float32Array(cloud.count * 4);
        vel = new Float32Array(cloud.count * 3);

        // Posición inicial: entra suavemente desde ligeramente expandido en Z.
        // Integración: con reduced-motion la física no avanza, así que se coloca ya en reposo.
        const still = reduceMotion.matches;
        for (let i = 0; i < cloud.count; i++) {
          posEnergy[i * 4] = cloud.homeOwl[i * 3] * (still ? 1 : 1.15);
          posEnergy[i * 4 + 1] = cloud.homeOwl[i * 3 + 1] * (still ? 1 : 1.15);
          posEnergy[i * 4 + 2] = cloud.homeOwl[i * 3 + 2] - (still ? 0 : 0.6);
          posEnergy[i * 4 + 3] = still ? 0 : 0.4;
        }

        if (!initGL(cloud)) {
          setFallback(true);
          return;
        }
        setFallback(false);
        resize();
        schedule();
      })
      .catch(() => {
        if (!disposed) setFallback(true);
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      ro.disconnect();
      io.disconnect();
      if (posBuf) gl.deleteBuffer(posBuf);
      if (metaBuf) gl.deleteBuffer(metaBuf);
      if (tintBuf) gl.deleteBuffer(tintBuf);
      if (atlasTex) gl.deleteTexture(atlasTex);
      if (vao) gl.deleteVertexArray(vao);
      if (prog) gl.deleteProgram(prog);
    };
  }, [src, depthSrc, columns, depthStrength, background, eyes]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={className}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        background,
        ...style,
      }}
    >
      {fallback ? (
        <img
          src={src}
          alt=""
          style={{
            position: 'absolute',
            right: '6%',
            top: '50%',
            transform: 'translateY(-50%)',
            maxWidth: '48vw',
            maxHeight: '72vh',
            objectFit: 'contain',
            opacity: 0.9,
          }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          style={{ display: 'block', width: '100%', height: '100%' }}
        />
      )}
    </div>
  );
}