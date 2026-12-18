const SIZE = 1080;

const POD = {
  x: 276,
  y: 266,
  w: 528,
  h: 548,
  r: 66,
};

const CHAMBER = {
  x: 314,
  y: 304,
  w: 452,
  h: 276,
  r: 28,
};

const CAVITY = {
  x: 326,
  y: 316,
  w: 428,
  h: 252,
  r: 18,
};

const TRACK = {
  x: 336,
  y: 682,
  w: 408,
  h: 36,
  r: 18,
};

const SLIDER_X0 = 378;
const SLIDER_X1 = 702;
const THUMB = {
  w: 68,
  h: 58,
  r: 11,
  cy: 700,
};

const LED = {
  x: 336,
  y: 618,
  w: 22,
  h: 6,
  r: 3,
};

const NUM_COILS = 4;
const COIL_SEGS = 32;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function createBackdropCanvas() {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d");

  const bgGrad = ctx.createRadialGradient(540, 410, 80, 540, 540, 840);
  bgGrad.addColorStop(0, "#ECECE9");
  bgGrad.addColorStop(0.55, "#E6E6E3");
  bgGrad.addColorStop(1, "#DFDFDC");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.fillStyle = "rgba(130, 130, 124, 0.22)";
  const step = 28;
  const offset = (SIZE % step) * 0.5;
  for (let y = offset; y < SIZE; y += step) {
    for (let x = offset; x < SIZE; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return c;
}

function createHousingCanvas() {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d");

  ctx.save();
  roundRectPath(ctx, POD.x, POD.y + 20, POD.w, POD.h, POD.r);
  ctx.shadowColor = "rgba(15, 16, 18, 0.22)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = "#141518";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, POD.x + 2, POD.y + 7, POD.w - 4, POD.h - 2, POD.r);
  ctx.shadowColor = "rgba(10, 11, 13, 0.34)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#16171A";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, POD.x, POD.y, POD.w, POD.h, POD.r);
  const bodyGrad = ctx.createLinearGradient(POD.x, POD.y, POD.x, POD.y + POD.h);
  bodyGrad.addColorStop(0, "#26282C");
  bodyGrad.addColorStop(0.14, "#1F2124");
  bodyGrad.addColorStop(0.86, "#1B1C1F");
  bodyGrad.addColorStop(1, "#151619");
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.clip();

  const rng = mulberry32(4111);
  const stipple = document.createElement("canvas");
  stipple.width = 160;
  stipple.height = 160;
  const sctx = stipple.getContext("2d");
  const img = sctx.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rng() - 0.5) * 18;
    const v = n > 0 ? 255 : 0;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = Math.abs(n) * 0.72;
  }
  sctx.putImageData(img, 0, 0);
  ctx.fillStyle = ctx.createPattern(stipple, "repeat");
  ctx.fillRect(POD.x, POD.y, POD.w, POD.h);

  const topSheen = ctx.createLinearGradient(POD.x, POD.y, POD.x, POD.y + 110);
  topSheen.addColorStop(0, "rgba(255, 255, 255, 0.065)");
  topSheen.addColorStop(0.45, "rgba(255, 255, 255, 0.015)");
  topSheen.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = topSheen;
  ctx.fillRect(POD.x, POD.y, POD.w, 110);

  roundRectPath(
    ctx,
    POD.x + 1.5,
    POD.y + 1.5,
    POD.w - 3,
    POD.h - 3,
    POD.r - 1.5,
  );
  const rimGrad = ctx.createLinearGradient(POD.x, POD.y, POD.x, POD.y + POD.h);
  rimGrad.addColorStop(0, "rgba(255, 255, 255, 0.14)");
  rimGrad.addColorStop(0.28, "rgba(255, 255, 255, 0.04)");
  rimGrad.addColorStop(0.75, "rgba(0, 0, 0, 0.18)");
  rimGrad.addColorStop(1, "rgba(0, 0, 0, 0.45)");
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
  ctx.fillRect(POD.x + 28, 597, POD.w - 56, 1.5);
  ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
  ctx.fillRect(POD.x + 28, 598.5, POD.w - 56, 1.0);

  const tickBaseY = 668;
  for (let i = 0; i <= 20; i++) {
    const frac = i / 20;
    const tx = lerp(SLIDER_X0, SLIDER_X1, frac);
    const isMajor = i % 5 === 0;
    const h = isMajor ? 10 : 5.5;
    const isMax = i === 20;

    ctx.fillStyle = isMax
      ? "rgba(229, 187, 53, 0.85)"
      : isMajor
        ? "rgba(232, 232, 226, 0.56)"
        : "rgba(220, 220, 214, 0.24)";
    ctx.fillRect(
      tx - (isMajor ? 0.9 : 0.65),
      tickBaseY - h,
      isMajor ? 1.8 : 1.3,
      h,
    );
  }

  ctx.font =
    '600 11.5px "JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  const labels = [
    { frac: 0.0, text: "0" },
    { frac: 0.25, text: "25" },
    { frac: 0.5, text: "50" },
    { frac: 0.75, text: "75" },
    { frac: 1.0, text: "100" },
  ];
  for (const l of labels) {
    const tx = lerp(SLIDER_X0, SLIDER_X1, l.frac);
    ctx.fillStyle =
      l.frac === 1.0 ? "rgba(229, 187, 53, 0.88)" : "rgba(225, 225, 219, 0.44)";
    ctx.fillText(l.text, tx, tickBaseY - 14);
  }

  ctx.save();
  roundRectPath(ctx, TRACK.x, TRACK.y, TRACK.w, TRACK.h, TRACK.r);
  const trackGrad = ctx.createLinearGradient(
    TRACK.x,
    TRACK.y,
    TRACK.x,
    TRACK.y + TRACK.h,
  );
  trackGrad.addColorStop(0, "#050608");
  trackGrad.addColorStop(0.28, "#0A0B0E");
  trackGrad.addColorStop(0.82, "#0E1014");
  trackGrad.addColorStop(1, "#14161A");
  ctx.fillStyle = trackGrad;
  ctx.fill();
  ctx.clip();

  roundRectPath(ctx, TRACK.x, TRACK.y, TRACK.w, TRACK.h, TRACK.r);
  ctx.shadowColor = "rgba(0, 0, 0, 0.92)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 5;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
  ctx.fillRect(
    SLIDER_X0 - 10,
    TRACK.y + TRACK.h * 0.5 - 1.5,
    SLIDER_X1 - SLIDER_X0 + 20,
    3,
  );
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.fillRect(
    SLIDER_X0 - 10,
    TRACK.y + TRACK.h * 0.5 - 2.5,
    SLIDER_X1 - SLIDER_X0 + 20,
    1.2,
  );
  ctx.restore();

  ctx.save();
  roundRectPath(
    ctx,
    TRACK.x - 0.5,
    TRACK.y - 0.5,
    TRACK.w + 1,
    TRACK.h + 1,
    TRACK.r + 0.5,
  );
  const trackRim = ctx.createLinearGradient(
    TRACK.x,
    TRACK.y,
    TRACK.x,
    TRACK.y + TRACK.h,
  );
  trackRim.addColorStop(0, "rgba(0, 0, 0, 0.55)");
  trackRim.addColorStop(0.55, "rgba(0, 0, 0, 0.08)");
  trackRim.addColorStop(1, "rgba(255, 255, 255, 0.10)");
  ctx.strokeStyle = trackRim;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, LED.x - 2, LED.y - 2, LED.w + 4, LED.h + 4, LED.r + 2);
  ctx.fillStyle = "#08090B";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundRectPath(
    ctx,
    CHAMBER.x - 1,
    CHAMBER.y - 1,
    CHAMBER.w + 2,
    CHAMBER.h + 2,
    CHAMBER.r + 1,
  );
  const chRim = ctx.createLinearGradient(
    CHAMBER.x,
    CHAMBER.y,
    CHAMBER.x,
    CHAMBER.y + CHAMBER.h,
  );
  chRim.addColorStop(0, "rgba(0, 0, 0, 0.65)");
  chRim.addColorStop(0.45, "rgba(0, 0, 0, 0.15)");
  chRim.addColorStop(1, "rgba(255, 255, 255, 0.11)");
  ctx.strokeStyle = chRim;
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  return c;
}

function drawDynamicDeck(ctx, sliderVal, ledLevel, grabPress) {
  const thumbX = lerp(SLIDER_X0, SLIDER_X1, sliderVal);
  const tx = thumbX - THUMB.w * 0.5;
  const ty = THUMB.cy - THUMB.h * 0.5 + grabPress * 0.9;

  ctx.save();
  if (ledLevel > 0.01) {
    const ledGlow = ctx.createRadialGradient(
      LED.x + LED.w * 0.5,
      LED.y + LED.h * 0.5,
      1,
      LED.x + LED.w * 0.5,
      LED.y + LED.h * 0.5,
      24,
    );
    ledGlow.addColorStop(0, `rgba(229, 187, 53, ${0.28 * ledLevel})`);
    ledGlow.addColorStop(0.55, `rgba(229, 187, 53, ${0.07 * ledLevel})`);
    ledGlow.addColorStop(1, "rgba(229, 187, 53, 0)");
    ctx.fillStyle = ledGlow;
    ctx.beginPath();
    ctx.arc(LED.x + LED.w * 0.5, LED.y + LED.h * 0.5, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  roundRectPath(ctx, LED.x, LED.y, LED.w, LED.h, LED.r);
  if (ledLevel <= 0.01) {
    ctx.fillStyle = "#191B1F";
  } else {
    const r = Math.round(lerp(32, 242, ledLevel));
    const g = Math.round(lerp(34, 200, ledLevel));
    const b = Math.round(lerp(38, 66, ledLevel));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
  }
  ctx.fill();

  ctx.fillStyle = `rgba(255, 255, 255, ${0.12 + 0.25 * ledLevel})`;
  ctx.fillRect(LED.x + 3, LED.y + 1, LED.w - 6, 1.3);
  ctx.restore();

  if (sliderVal > 0.004) {
    ctx.save();
    roundRectPath(
      ctx,
      TRACK.x + 12,
      TRACK.y + TRACK.h * 0.5 - 1.5,
      Math.max(0, thumbX - (TRACK.x + 12)),
      3,
      1.5,
    );
    const railGrad = ctx.createLinearGradient(SLIDER_X0, 0, thumbX, 0);
    railGrad.addColorStop(0, "rgba(229, 187, 53, 0.25)");
    railGrad.addColorStop(1, `rgba(229, 187, 53, ${0.45 + 0.45 * sliderVal})`);
    ctx.fillStyle = railGrad;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  roundRectPath(ctx, tx, ty + 4, THUMB.w, THUMB.h, THUMB.r);
  ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 9;
  ctx.fillStyle = "#0C0D10";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, tx, ty + 2, THUMB.w, THUMB.h, THUMB.r);
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#111216";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, tx, ty, THUMB.w, THUMB.h, THUMB.r);
  const thumbGrad = ctx.createLinearGradient(tx, ty, tx, ty + THUMB.h);
  thumbGrad.addColorStop(0, "#34373D");
  thumbGrad.addColorStop(0.12, "#282A2F");
  thumbGrad.addColorStop(0.55, "#1E2024");
  thumbGrad.addColorStop(0.88, "#16171B");
  thumbGrad.addColorStop(1, "#101114");
  ctx.fillStyle = thumbGrad;
  ctx.fill();
  ctx.clip();

  const sideGrad = ctx.createLinearGradient(tx, ty, tx + THUMB.w, ty);
  sideGrad.addColorStop(0, "rgba(255, 255, 255, 0.08)");
  sideGrad.addColorStop(0.1, "rgba(255, 255, 255, 0.0)");
  sideGrad.addColorStop(0.9, "rgba(0, 0, 0, 0.0)");
  sideGrad.addColorStop(1, "rgba(0, 0, 0, 0.30)");
  ctx.fillStyle = sideGrad;
  ctx.fillRect(tx, ty, THUMB.w, THUMB.h);

  const knurlTop = ty + 14;
  const knurlH = THUMB.h - 24;
  const numGrooves = 11;
  const pitch = 4.5;
  const startX = thumbX - (numGrooves - 1) * pitch * 0.5;
  for (let i = 0; i < numGrooves; i++) {
    const gx = startX + i * pitch;

    ctx.fillStyle = "rgba(4, 5, 7, 0.72)";
    ctx.fillRect(gx - 1.1, knurlTop, 1.8, knurlH);

    ctx.fillStyle = "rgba(255, 255, 255, 0.095)";
    ctx.fillRect(gx + 0.7, knurlTop, 1.0, knurlH);

    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(gx + 0.6, knurlTop, 1.3, 1.6);
  }

  const notchW = 3.2;
  const notchH = 7.5;
  roundRectPath(ctx, thumbX - notchW * 0.5, ty + 3.2, notchW, notchH, 1.5);
  if (sliderVal > 0.02) {
    const k = clamp(sliderVal * 1.4, 0, 1);
    const nr = Math.round(lerp(200, 229, k));
    const ng = Math.round(lerp(200, 187, k));
    const nb = Math.round(lerp(195, 53, k));
    ctx.fillStyle = `rgb(${nr},${ng},${nb})`;
  } else {
    ctx.fillStyle = "rgba(218, 218, 212, 0.68)";
  }
  ctx.fill();

  roundRectPath(ctx, tx + 1, ty + 1, THUMB.w - 2, THUMB.h - 2, THUMB.r - 1);
  const thumbRim = ctx.createLinearGradient(tx, ty, tx, ty + THUMB.h);
  thumbRim.addColorStop(0, "rgba(255, 255, 255, 0.24)");
  thumbRim.addColorStop(0.22, "rgba(255, 255, 255, 0.05)");
  thumbRim.addColorStop(0.85, "rgba(0, 0, 0, 0.22)");
  thumbRim.addColorStop(1, "rgba(0, 0, 0, 0.55)");
  ctx.strokeStyle = thumbRim;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBaseTex;
uniform float uTime;
uniform float uMeanTemp;
uniform float uSliderVal;
uniform float uThumbX;
uniform float uCoilTemp[128]; // 4 coils x 32 horizontal segments

const float SIZE = 1080.0;

// Geometry constants matching JS
const vec2 POD_CENTER = vec2(540.0, 540.0);
const vec2 POD_HALF   = vec2(264.0, 274.0);
const float POD_R     = 66.0;

const vec2 CH_CENTER  = vec2(540.0, 442.0);
const vec2 CH_HALF    = vec2(226.0, 138.0);
const float CH_R      = 28.0;

const vec2 CAV_CENTER = vec2(540.0, 442.0);
const vec2 CAV_HALF   = vec2(214.0, 126.0);
const float CAV_R     = 18.0;

// 4 parallel horizontal coils inside cavity
const float COIL_Y[4] = float[4](356.0, 413.3, 470.7, 528.0);
const float COIL_X0   = 342.0;
const float COIL_X1   = 738.0;
const float COIL_RAD  = 13.5;

// Signed distance to rounded box
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = m * p * 2.02;
    a *= 0.5;
  }
  return v;
}

// Physically plausible blackbody emission ramp for nichrome wire
// Cold steel -> dark maroon -> cherry red -> ember orange -> #E5BB35 duck-beak yellow -> yellow-white core
vec3 blackbodyEmission(float T) {
  float t = clamp(T, 0.0, 1.15);
  vec3 c0 = vec3(0.000, 0.000, 0.000); // cold (no emission)
  vec3 c1 = vec3(0.240, 0.025, 0.012); // faint maroon (0.20)
  vec3 c2 = vec3(0.760, 0.085, 0.022); // rich cherry red (0.42)
  vec3 c3 = vec3(0.960, 0.360, 0.045); // glowing ember orange (0.65)
  vec3 c4 = vec3(0.898, 0.733, 0.208); // #E5BB35 duck-beak yellow (0.86)
  vec3 c5 = vec3(1.000, 0.945, 0.740); // incandescent yellow-white core (1.05)

  vec3 col = c0;
  col = mix(col, c1, smoothstep(0.09, 0.24, t));
  col = mix(col, c2, smoothstep(0.24, 0.44, t));
  col = mix(col, c3, smoothstep(0.44, 0.67, t));
  col = mix(col, c4, smoothstep(0.67, 0.87, t));
  col = mix(col, c5, smoothstep(0.87, 1.08, t));

  // Physical radiance intensity scaling (Stefan-Boltzmann-like punch at high T)
  float lum = smoothstep(0.09, 0.26, t) * (0.28 + 1.55 * pow(clamp(t, 0.0, 1.1), 2.1));
  return col * lum;
}

// Sample smooth coil temperature along coil c (0..3) at pixel x
float sampleCoilTemp(int c, float px) {
  float u = clamp((px - COIL_X0) / (COIL_X1 - COIL_X0), 0.0, 1.0);
  float fIdx = u * 31.0;
  int i0 = int(floor(fIdx));
  int i1 = min(31, i0 + 1);
  float frac = fIdx - float(i0);
  int base = c * 32;
  return mix(uCoilTemp[base + i0], uCoilTemp[base + i1], frac);
}

// Evaluate total warm irradiance from all 4 coils at any point p (in px)
// Returns vec3 warm light (attenuated physically by inverse-square distance)
vec3 evalCoilIrradiance(vec2 p, float zHeight) {
  vec3 total = vec3(0.0);
  float pxClamped = clamp(p.x, COIL_X0 + 8.0, COIL_X1 - 8.0);
  for (int c = 0; c < 4; c++) {
    float cy = COIL_Y[c];
    // Sample 3 horizontal points along the coil near p.x for broad realistic line-source lighting
    float dx = p.x - pxClamped;
    float dy = p.y - cy;
    float d2 = dx * dx + dy * dy + zHeight * zHeight;
    float atten = 1.0 / (1.0 + d2 * 0.00055);
    float T = sampleCoilTemp(c, pxClamped);
    // Slightly average with neighboring x for smooth line light
    float T_L = sampleCoilTemp(c, clamp(pxClamped - 46.0, COIL_X0, COIL_X1));
    float T_R = sampleCoilTemp(c, clamp(pxClamped + 46.0, COIL_X0, COIL_X1));
    float Tavg = T * 0.56 + (T_L + T_R) * 0.22;
    total += blackbodyEmission(Tavg) * atten;
  }
  return total;
}

// Braun perforated grille SDF: 17 crisp vertical elongated capsule slots
// Returns negative inside an open slot, positive on the metal grille rib
float sdGrilleSlots(vec2 p) {
  vec2 q = p - CAV_CENTER;
  const float PITCH = 23.2;
  const float SLOT_HALF_W = 6.7;
  const float SLOT_HALF_H = 104.0;

  // 17 slots: indices -8 .. +8
  float idx = clamp(round(q.x / PITCH), -8.0, 8.0);
  vec2 local = vec2(q.x - idx * PITCH, q.y);
  // Capsule = rounded box with r = SLOT_HALF_W
  return sdRoundBox(local, vec2(SLOT_HALF_W, SLOT_HALF_H), SLOT_HALF_W);
}

// Render the recessed cavity interior (floor, ceramic insulator bridges, 3D helical nichrome coils)
vec3 renderCavityInterior(vec2 p) {
  // Deep dark anodized cavity floor (#07080A) with subtle vertical ceramic bridges
  vec3 col = vec3(0.026, 0.028, 0.033);

  // Subtle cavity ambient occlusion near outer cavity perimeter
  float dCav = -sdRoundBox(p - CAV_CENTER, CAV_HALF, CAV_R);
  float edgeAO = smoothstep(0.0, 26.0, dCav);

  // Indirect warm bounce on cavity backplate from all 4 coils
  vec3 cavityLight = evalCoilIrradiance(p, 26.0);
  col += cavityLight * vec3(0.16, 0.12, 0.08) * (0.35 + 0.65 * edgeAO);

  // Ceramic insulator support bridges (matte dark technical ceramic at x=344, 472, 608, 736)
  float ceramicMask = 0.0;
  float cerX[4] = float[4](342.0, 472.0, 608.0, 738.0);
  float cerW[4] = float[4](8.5, 6.0, 6.0, 8.5);
  for (int i = 0; i < 4; i++) {
    float dx = abs(p.x - cerX[i]);
    if (dx < cerW[i] + 1.5 && abs(p.y - CAV_CENTER.y) < 114.0) {
      float m = 1.0 - smoothstep(cerW[i] - 1.0, cerW[i] + 0.8, dx);
      float cyl = sqrt(max(0.0, 1.0 - pow(clamp(dx / cerW[i], 0.0, 1.0), 2.0)));
      vec3 cerBase = vec3(0.095, 0.098, 0.105) * (0.55 + 0.45 * cyl);
      // Warm ceramic bounce from nearby coils
      vec3 cerLit = cerBase + cavityLight * vec3(0.32, 0.24, 0.16) * (0.4 + 0.6 * cyl);
      col = mix(col, cerLit, m);
      ceramicMask = max(ceramicMask, m);
    }
  }

  // Render the 4 tightly wound 3D helical nichrome heating coils
  if (p.x >= COIL_X0 - 4.0 && p.x <= COIL_X1 + 4.0) {
    for (int c = 0; c < 4; c++) {
      float cy = COIL_Y[c];
      float dy = p.y - cy;
      if (abs(dy) > COIL_RAD + 6.0) continue;

      float T = sampleCoilTemp(c, p.x);
      // Subtle organic micro-variation along turns so metal looks alive & authentic
      float microVar = 1.0 + 0.045 * sin(p.x * 0.19 + float(c) * 2.3) + 0.03 * cos(p.x * 0.47 - float(c) * 1.7);
      float Tloc = T * microVar;

      // Soft core radiance halo right inside the dark cavity around the glowing coil
      float haloR = abs(dy) / (COIL_RAD * 1.45);
      if (haloR < 1.0 && T > 0.10) {
        float h = pow(1.0 - haloR, 2.2);
        col += blackbodyEmission(Tloc * 0.92) * h * 0.22;
      }

      if (abs(dy) <= COIL_RAD + 1.5) {
        // Helical spring geometry:
        // Tightly wound nichrome spring coil: pitch ~6.6px (~60 turns across 396px), wire radius ~1.52px
        float pitch = 6.6;
        float normY = clamp(dy / COIL_RAD, -1.0, 1.0);
        // Phase along helix; front turn slopes one way, back turn slopes the opposite
        float slope = 0.17; // crisp tight helical slant
        float phaseFront = fract((p.x + dy * slope + float(c) * 3.1) / pitch) - 0.5;
        float phaseBack  = fract((p.x - dy * slope + float(c) * 3.1 + 0.5) / pitch) - 0.5;

        // Distance from wire centerline (in pitch units -> px)
        float distBack  = abs(phaseBack) * pitch;
        float distFront = abs(phaseFront) * pitch;

        // Wire radius slightly fattens visually near top/bottom turnaround of helix
        float turnFatten = 1.0 + 0.42 * pow(abs(normY), 2.4);
        float wireR = 1.52 * turnFatten;

        // Edge clip at top/bottom of coil envelope
        float envMask = 1.0 - smoothstep(COIL_RAD - 1.4, COIL_RAD + 0.6, abs(dy));

        // 1) Back half-turn (further back, slightly shadowed & cooler-looking in cavity)
        float backAlpha = (1.0 - smoothstep(wireR - 0.6, wireR + 0.6, distBack)) * envMask;
        if (backAlpha > 0.005) {
          float bz = sqrt(max(0.0, 1.0 - pow(clamp(distBack / wireR, 0.0, 1.0), 2.0)));
          vec3 coldBack = vec3(0.11, 0.115, 0.125) * (0.45 + 0.55 * bz);
          vec3 emitBack = blackbodyEmission(Tloc * 0.90) * (0.58 + 0.42 * bz);
          vec3 backCol = mix(coldBack, coldBack * 0.35, smoothstep(0.15, 0.55, T)) + emitBack;
          col = mix(col, backCol, backAlpha * 0.88);
        }

        // 2) Front half-turn (foreground cylindrical metallic nichrome wire)
        float frontAlpha = (1.0 - smoothstep(wireR - 0.55, wireR + 0.55, distFront)) * envMask;
        if (frontAlpha > 0.005) {
          float uWire = clamp((phaseFront * pitch) / wireR, -1.0, 1.0);
          float wz = sqrt(max(0.0, 1.0 - uWire * uWire));
          // Cylindrical 3D normal of the helical turn
          vec3 N = normalize(vec3(uWire * 0.82, normY * 0.45, wz));
          vec3 L = normalize(vec3(-0.28, -0.58, 0.76));
          vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
          float diff = max(dot(N, L), 0.0);
          float spec = pow(max(dot(N, H), 0.0), 28.0);

          // Cold oxidized nichrome steel (#3A3C40) with realistic metallic specular
          vec3 coldWire = vec3(0.17, 0.18, 0.195) * (0.42 + 0.72 * diff) + vec3(0.32, 0.34, 0.37) * spec;
          // Subtle self-heating & cavity ambient bounce on dark metal
          coldWire += cavityLight * vec3(0.18, 0.13, 0.08) * (0.4 + 0.6 * wz);

          // Incandescent blackbody emission: hottest along cylindrical core, slightly deeper amber at grazing rim
          float coreBoost = 0.86 + 0.20 * wz;
          vec3 emitFront = blackbodyEmission(Tloc * coreBoost);

          // Blend physical cold reflectance + self-emission
          vec3 wireCol = coldWire * (1.0 - 0.72 * smoothstep(0.18, 0.75, Tloc)) + emitFront;
          col = mix(col, wireCol, frontAlpha);
        }
      }
    }
  }

  return col;
}

// Compute subtle rising convective heat shimmer UV offset (in pixels)
vec2 evalHeatShimmer(vec2 p) {
  float heat = smoothstep(0.46, 0.96, uMeanTemp);
  if (heat <= 0.001) return vec2(0.0);

  // Shimmer concentrated over the heat chamber and gently rising ~55px above its upper rim
  vec2 q = p - vec2(540.0, 422.0);
  float xMask = 1.0 - smoothstep(160.0, 235.0, abs(q.x));
  float yMask = smoothstep(165.0, 40.0, q.y) * (1.0 - smoothstep(-165.0, -215.0, q.y));
  float mask = xMask * yMask * heat;
  if (mask <= 0.001) return vec2(0.0);

  // Upward-drifting convective plumes (t climbs -> subtract from y)
  vec2 flowUv = vec2(p.x * 0.022, p.y * 0.016 + uTime * 2.15);
  float n1 = fbm(flowUv);
  float n2 = fbm(flowUv * 1.85 + vec2(4.7, uTime * 1.35));

  vec2 disp = vec2(n1 - 0.5, (n2 - 0.5) * 0.65);
  // Restrained, photographic optical refraction (~2.0px max at peak 100% power)
  return disp * (2.6 * mask);
}

void main() {
  vec2 p = vUv * SIZE;

  // Apply subtle rising convective heat shimmer over the chamber & upper bezel
  vec2 shimmerPx = evalHeatShimmer(p);
  vec2 pSh = p + shimmerPx;
  vec2 uvSh = clamp(pSh / SIZE, 0.0005, 0.9995);

  vec3 col = texture(uBaseTex, uvSh).rgb;

  // Distances to hardware regions (using shimmered coords for chamber/upper housing)
  float dPod = sdRoundBox(pSh - POD_CENTER, POD_HALF, POD_R);
  float dCh  = sdRoundBox(pSh - CH_CENTER, CH_HALF, CH_R);
  float dCav = sdRoundBox(pSh - CAV_CENTER, CAV_HALF, CAV_R);

  // =========================================================================
  // A) Recessed Heat Chamber Interior + Slotted Braun Perforated Metal Grille
  // =========================================================================
  if (dCh < 2.0) {
    // Outward 2D gradient of chamber SDF for realistic 3D chamfered bevel lighting
    vec2 eps = vec2(1.0, 0.0);
    vec2 chGrad = normalize(vec2(
      sdRoundBox(pSh + eps.xy - CH_CENTER, CH_HALF, CH_R) - sdRoundBox(pSh - eps.xy - CH_CENTER, CH_HALF, CH_R),
      sdRoundBox(pSh + eps.yx - CH_CENTER, CH_HALF, CH_R) - sdRoundBox(pSh - eps.yx - CH_CENTER, CH_HALF, CH_R)
    ) + 1e-5);

    // 1) Anodized recessed beveled wall between outer chamber lip (dCh=0) and inner cavity (dCav=0)
    if (dCav >= -1.0) {
      // Bevel normal points inward toward cavity center and slightly upward toward camera
      vec3 bevelN = normalize(vec3(-chGrad.x * 0.72, -chGrad.y * 0.72, 0.69));
      vec3 studioL = normalize(vec3(-0.20, -0.78, 0.60));
      float studioDiff = max(dot(bevelN, studioL), 0.0);
      vec3 studioH = normalize(studioL + vec3(0.0, 0.0, 1.0));
      float studioSpec = pow(max(dot(bevelN, studioH), 0.0), 32.0);

      // Matte anodized dark charcoal bevel
      vec3 bevelCol = vec3(0.075, 0.078, 0.086) + vec3(0.085, 0.088, 0.095) * studioDiff + vec3(0.11) * studioSpec;

      // Physically directional bounce light from glowing coils hitting the inward-facing bevel!
      vec3 irr = evalCoilIrradiance(pSh, 22.0);
      // Light vector from cavity center toward this bevel pixel
      vec2 toWall = normalize(pSh - CAV_CENTER + 1e-5);
      float facing = clamp(dot(-chGrad, -toWall) * 0.5 + 0.5, 0.25, 1.0);
      float depthFactor = smoothstep(0.0, -12.0, dCh); // brighter deeper inside near coils
      bevelCol += irr * vec3(0.58, 0.44, 0.30) * facing * (0.35 + 0.65 * depthFactor);

      // Darken outer crease slightly for crisp recessed definition
      float lipShade = smoothstep(-2.0, -0.2, dCh);
      bevelCol *= mix(1.0, 0.72, lipShade * 0.5);

      float chMask = 1.0 - smoothstep(-1.0, 1.0, dCh);
      col = mix(col, bevelCol, chMask);
    }

    // 2) Inside the Cavity: 3D Helical Coils + Slotted Perforated Braun Metal Grille
    if (dCav < 1.2) {
      vec3 cavCol = renderCavityInterior(pSh);
      float dSlot = sdGrilleSlots(pSh);

      // Soft cast shadow from thick metal grille plate onto cavity just inside each slot edge
      if (dSlot < 0.0) {
        float slotAO = smoothstep(0.0, -3.5, dSlot);
        cavCol *= (0.68 + 0.32 * slotAO);
      }

      // Solid metal grille plate & chamfered slot walls (dSlot >= -0.8)
      if (dSlot > -1.0) {
        vec2 slotGrad = normalize(vec2(
          sdGrilleSlots(pSh + eps.xy) - sdGrilleSlots(pSh - eps.xy),
          sdGrilleSlots(pSh + eps.yx) - sdGrilleSlots(pSh - eps.yx)
        ) + 1e-5);

        // Fine horizontal brushed gunmetal anodized grain
        float brush = (noise2(vec2(pSh.x * 0.08, pSh.y * 1.4)) - 0.5) * 0.022
                    + (noise2(vec2(pSh.x * 0.25, pSh.y * 3.5)) - 0.5) * 0.012;
        float gradY = clamp((pSh.y - 316.0) / 252.0, 0.0, 1.0);

        // Matte brushed gunmetal top plate (#222428 -> #1A1C1F)
        vec3 plateCol = mix(vec3(0.148, 0.154, 0.165), vec3(0.108, 0.112, 0.122), gradY) + brush;

        // Local warm irradiance from the coils right underneath this point on the grille
        vec3 irrUnder = evalCoilIrradiance(pSh, 18.0);

        // Subtle warm bounce on the flat brushed top face of the ribs directly above hot coils
        plateCol += irrUnder * vec3(0.13, 0.095, 0.062) * (0.65 + 0.35 * (1.0 - smoothstep(0.0, 8.0, dSlot)));

        // Crisp CNC-milled chamfer & inner side wall of every Braun capsule slot!
        // Chamfer band: dSlot in [0.0, 2.4]
        if (dSlot < 2.8) {
          float chamferT = 1.0 - smoothstep(0.0, 2.5, max(dSlot, 0.0));
          // Inner wall faces into the slot (-slotGrad)
          vec3 wallN = normalize(vec3(-slotGrad.x * 0.85, -slotGrad.y * 0.85, 0.52));
          vec3 studioL = normalize(vec3(-0.18, -0.75, 0.63));
          float wallSpec = pow(max(dot(wallN, normalize(studioL + vec3(0.0, 0.0, 1.0))), 0.0), 22.0);
          float wallDiff = max(dot(wallN, studioL), 0.0);

          vec3 wallCol = vec3(0.065, 0.068, 0.075) + vec3(0.11) * wallDiff + vec3(0.14) * wallSpec;
          // Incandescent rim-light catching the underside/edges of every grille rib!
          vec3 rimLight = evalCoilIrradiance(pSh, 13.0);
          wallCol += rimLight * vec3(0.82, 0.62, 0.40) * (0.55 + 0.45 * chamferT);

          plateCol = mix(plateCol, wallCol, chamferT);
        }

        // Subtle inner drop-shadow around outer perimeter of the recessed grille plate
        float perimAO = smoothstep(0.0, -9.0, dCav);
        plateCol *= (0.72 + 0.28 * perimAO);

        float metalAlpha = smoothstep(-0.7, 0.7, dSlot);
        cavCol = mix(cavCol, plateCol, metalAlpha);
      }

      float cavMask = 1.0 - smoothstep(-0.8, 0.8, dCav);
      col = mix(col, cavCol, cavMask);
    }
  }

  // =========================================================================
  // B) Physically Attenuated Warm Bounce Light on Matte-Black ABS Bezel & Thumb
  // =========================================================================
  if (dPod < 1.0 && dCh > -1.0 && uMeanTemp > 0.09) {
    // Distance from heat chamber outer boundary
    float distFromCh = max(dCh, 0.0);
    // Crisp, physically attenuated matte-ABS bounce (never a fizzy neon halo)
    vec3 spillIrr = evalCoilIrradiance(p, 48.0);
    float spillFalloff = exp(-distFromCh * 0.022) * (1.0 - smoothstep(0.0, 140.0, distFromCh));
    float podInside = 1.0 - smoothstep(-1.5, 0.5, dPod);
    col += spillIrr * vec3(0.135, 0.095, 0.058) * spillFalloff * podInside;

    // Warm directional catch-light on the TOP chamfered bevel & upper knurls of the knurled slider thumb!
    vec2 thumbCenter = vec2(uThumbX, 700.0);
    vec2 tp = p - thumbCenter;
    float dThumb = sdRoundBox(tp, vec2(34.0, 29.0), 11.0);
    if (dThumb < 1.0) {
      // Strongest right along the top chamfer facing the glowing coils above (tp.y near -29)
      float topBevel = smoothstep(-12.0, -29.0, tp.y) * (1.0 - smoothstep(-29.5, -28.0, tp.y - 1.5));
      float topRim = exp(-max(0.0, tp.y + 28.5) * 0.35) * smoothstep(2.0, -2.0, dThumb);
      vec3 thumbIrr = evalCoilIrradiance(vec2(p.x, 578.0), 75.0);
      // Warm orange-yellow metallic catch on anodized top edge & knurl tops
      col += thumbIrr * vec3(0.62, 0.44, 0.24) * (topRim * 0.85 + topBevel * 0.35);
    }

    // Subtle warm catch on the parting seam line directly under the chamber
    if (abs(p.y - 598.5) < 1.8 && abs(p.x - 540.0) < 236.0) {
      vec3 seamIrr = evalCoilIrradiance(p, 42.0);
      col += seamIrr * vec3(0.18, 0.13, 0.08) * (1.0 - abs(p.y - 598.5) / 1.8);
    }
  }

  // Gentle photographic filmic tone mapping so incandescent cores stay rich & never clip harshly
  vec3 mapped = col / (1.0 + col * 0.18);
  // Subtle micro-contrast preservation on cold dark matte surfaces
  col = mix(col, mapped, smoothstep(0.55, 1.35, max(col.r, max(col.g, col.b))));

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const canvas = document.getElementById("glCanvas");
const cursorEl = document.getElementById("demoCursor");

const gl = canvas.getContext("webgl2", {
  antialias: false,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});

if (!gl) {
  throw new Error("WebGL2 is not available");
}

function compileShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error("Shader compile error: " + gl.getShaderInfoLog(s));
  }
  return s;
}

const prog = gl.createProgram();
gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, VERT_SRC));
gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, FRAG_SRC));
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
  throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
}
gl.useProgram(prog);

const loc = {
  uBaseTex: gl.getUniformLocation(prog, "uBaseTex"),
  uTime: gl.getUniformLocation(prog, "uTime"),
  uMeanTemp: gl.getUniformLocation(prog, "uMeanTemp"),
  uSliderVal: gl.getUniformLocation(prog, "uSliderVal"),
  uThumbX: gl.getUniformLocation(prog, "uThumbX"),
  uCoilTemp: gl.getUniformLocation(prog, "uCoilTemp"),
};

const backdropCanvas = createBackdropCanvas();
const housingCanvas = createHousingCanvas();

const baseCanvas = document.createElement("canvas");
baseCanvas.width = SIZE;
baseCanvas.height = SIZE;
const baseCtx = baseCanvas.getContext("2d");

const captureCanvas = document.createElement("canvas");
captureCanvas.width = SIZE;
captureCanvas.height = SIZE;
const captureCtx = captureCanvas.getContext("2d");

const baseTex = gl.createTexture();
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_2D, baseTex);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.uniform1i(loc.uBaseTex, 0);

const segProfile = new Float32Array(NUM_COILS * COIL_SEGS);
const segHeatRate = new Float32Array(NUM_COILS * COIL_SEGS);
{
  const rng = mulberry32(9331);
  for (let c = 0; c < NUM_COILS; c++) {
    const coilBoost = c === 1 || c === 2 ? 1.035 : 0.975;
    for (let s = 0; s < COIL_SEGS; s++) {
      const u = s / (COIL_SEGS - 1);

      const endDrop = 0.72 + 0.28 * Math.pow(Math.sin(Math.PI * u), 0.38);

      const dBridge1 = Math.abs(u - 0.328);
      const dBridge2 = Math.abs(u - 0.672);
      const bridgeDip =
        1.0 -
        0.065 * Math.exp(-dBridge1 * dBridge1 * 420.0) -
        0.065 * Math.exp(-dBridge2 * dBridge2 * 420.0);

      const organic = 0.955 + rng() * 0.09;
      segProfile[c * COIL_SEGS + s] = coilBoost * endDrop * bridgeDip * organic;

      const centerSpeed = 0.88 + 0.26 * Math.sin(Math.PI * u);
      segHeatRate[c * COIL_SEGS + s] = centerSpeed * (0.92 + rng() * 0.16);
    }
  }
}

const state = {
  time: 0,
  sliderTarget: 0.0,
  sliderVal: 0.0,
  sliderVel: 0.0,
  ledLevel: 0.0,
  grabbing: false,
  grabPress: 0.0,
  meanTemp: 0.0,
  coilTemp: new Float32Array(NUM_COILS * COIL_SEGS),
  coilTempNext: new Float32Array(NUM_COILS * COIL_SEGS),
};

const cursorState = { x: -100, y: -100, opacity: 0, scale: 1 };

function stepSimulation(dt) {
  state.time += dt;

  if (state.grabbing) {
    state.sliderVal = lerp(
      state.sliderVal,
      state.sliderTarget,
      clamp(dt * 28.0, 0, 1),
    );
    state.sliderVel = 0;
  } else {
    const accel =
      (state.sliderTarget - state.sliderVal) * 140.0 - state.sliderVel * 22.0;
    state.sliderVel += accel * dt;
    state.sliderVal = clamp(state.sliderVal + state.sliderVel * dt, 0.0, 1.0);
  }

  state.grabPress = lerp(
    state.grabPress,
    state.grabbing ? 1.0 : 0.0,
    clamp(dt * 20.0, 0, 1),
  );

  const targetLed =
    state.sliderVal > 0.008 ? clamp(0.28 + state.sliderVal * 0.72, 0, 1) : 0.0;
  state.ledLevel = lerp(state.ledLevel, targetLed, clamp(dt * 12.0, 0, 1));

  const power = state.sliderVal;

  const eqBase = power > 0.005 ? Math.pow(power, 0.85) * 1.04 : 0.0;

  let tempSum = 0.0;
  const condK = 2.6;

  for (let c = 0; c < NUM_COILS; c++) {
    const base = c * COIL_SEGS;
    for (let s = 0; s < COIL_SEGS; s++) {
      const idx = base + s;
      const T = state.coilTemp[idx];
      const targetT = eqBase * segProfile[idx];

      let dT = 0.0;
      if (targetT > T) {
        const rate = 0.62 * segHeatRate[idx];
        dT = rate * (targetT - T);
      } else {
        const excess = T - targetT;
        const radCool = 0.33 * Math.pow(T, 2.45) * (excess / Math.max(T, 0.05));
        const convCool = 0.155 * excess;
        dT = -(radCool + convCool);
      }

      const Tleft = s > 0 ? state.coilTemp[idx - 1] : T * 0.92;
      const Tright = s < COIL_SEGS - 1 ? state.coilTemp[idx + 1] : T * 0.92;
      dT += condK * (Tleft + Tright - 2.0 * T);

      const Tnext = clamp(T + dT * dt, 0.0, 1.15);
      state.coilTempNext[idx] = Tnext;
      tempSum += Tnext;
    }
  }

  state.coilTemp.set(state.coilTempNext);
  state.meanTemp = tempSum / (NUM_COILS * COIL_SEGS);
}

function renderFrame() {
  baseCtx.drawImage(backdropCanvas, 0, 0);
  baseCtx.drawImage(housingCanvas, 0, 0);
  drawDynamicDeck(baseCtx, state.sliderVal, state.ledLevel, state.grabPress);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, baseTex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    baseCanvas,
  );

  gl.viewport(0, 0, SIZE, SIZE);
  gl.uniform1f(loc.uTime, state.time);
  gl.uniform1f(loc.uMeanTemp, state.meanTemp);
  gl.uniform1f(loc.uSliderVal, state.sliderVal);
  gl.uniform1f(loc.uThumbX, lerp(SLIDER_X0, SLIDER_X1, state.sliderVal));
  gl.uniform1fv(loc.uCoilTemp, state.coilTemp);

  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function drawVectorCursor2D(ctx, x, y, opacity, scale) {
  if (opacity <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
  ctx.shadowBlur = 5.5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2.5;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 26.5);
  ctx.lineTo(6.6, 20.3);
  ctx.lineTo(11.1, 29.5);
  ctx.lineTo(15.2, 27.5);
  ctx.lineTo(10.8, 18.4);
  ctx.lineTo(19.4, 18.4);
  ctx.closePath();

  ctx.fillStyle = "#111214";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2.2;
  ctx.lineJoin = "round";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.stroke();
  ctx.restore();
}

let pointerActive = false;
let dragOffsetX = 0;

function canvasPointFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * SIZE,
    y: ((e.clientY - rect.top) / rect.height) * SIZE,
  };
}

function isOverThumb(p) {
  const thumbX = lerp(SLIDER_X0, SLIDER_X1, state.sliderVal);
  return (
    Math.abs(p.x - thumbX) <= THUMB.w * 0.56 &&
    Math.abs(p.y - THUMB.cy) <= THUMB.h * 0.6
  );
}

function isOverTrack(p) {
  return (
    p.x >= TRACK.x - 10 &&
    p.x <= TRACK.x + TRACK.w + 10 &&
    p.y >= TRACK.y - 22 &&
    p.y <= TRACK.y + TRACK.h + 22
  );
}

function valueFromX(x) {
  return clamp((x - SLIDER_X0) / (SLIDER_X1 - SLIDER_X0), 0.0, 1.0);
}

canvas.addEventListener("pointerdown", (e) => {
  const p = canvasPointFromEvent(e);
  if (isOverThumb(p)) {
    pointerActive = true;
    state.grabbing = true;
    const thumbX = lerp(SLIDER_X0, SLIDER_X1, state.sliderVal);
    dragOffsetX = p.x - thumbX;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  } else if (isOverTrack(p)) {
    pointerActive = true;
    state.grabbing = false;
    dragOffsetX = 0;
    state.sliderTarget = valueFromX(p.x);
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  }
});

canvas.addEventListener("pointermove", (e) => {
  const p = canvasPointFromEvent(e);
  if (pointerActive) {
    state.grabbing = true;
    state.sliderTarget = valueFromX(p.x - dragOffsetX);
  } else {
    canvas.style.cursor = isOverThumb(p)
      ? "grab"
      : isOverTrack(p)
        ? "pointer"
        : "default";
  }
});

function endPointer(e) {
  if (!pointerActive) return;
  pointerActive = false;
  state.grabbing = false;
  try {
    canvas.releasePointerCapture(e.pointerId);
  } catch {}
  canvas.style.cursor = "default";
}

canvas.addEventListener("pointerup", endPointer);
canvas.addEventListener("pointercancel", endPointer);

const params = new URLSearchParams(window.location.search);
const captureMode = params.get("capture") === "1";
if (captureMode) {
  document.body.classList.add("capture-mode");
}

function setDemoCursor(x, y, opacity = 1, scale = 1) {
  cursorState.x = x;
  cursorState.y = y;
  cursorState.opacity = opacity;
  cursorState.scale = scale;
  if (cursorEl) {
    cursorEl.style.opacity = String(opacity);
    cursorEl.style.transform = `translate3d(${x - 9}px, ${y - 6}px, 0) scale(${scale})`;
  }
}

window.__coilDemo = {
  SLIDER_X0,
  SLIDER_X1,
  THUMB,
  state,
  setSlider(val, grabbing = false) {
    state.sliderTarget = clamp(val, 0, 1);
    state.grabbing = grabbing;
    if (grabbing) {
      state.sliderVal = state.sliderTarget;
      state.sliderVel = 0;
    }
  },
  setDemoCursor,
  stepSimOnly(dt) {
    stepSimulation(dt);
  },
  step(dt) {
    stepSimulation(dt);
    renderFrame();
  },
  grabPngBase64() {
    renderFrame();
    captureCtx.drawImage(canvas, 0, 0);
    drawVectorCursor2D(
      captureCtx,
      cursorState.x,
      cursorState.y,
      cursorState.opacity,
      cursorState.scale,
    );
    return captureCanvas
      .toDataURL("image/png")
      .slice("data:image/png;base64,".length);
  },
  reset() {
    state.time = 0;
    state.sliderTarget = 0;
    state.sliderVal = 0;
    state.sliderVel = 0;
    state.ledLevel = 0;
    state.grabbing = false;
    state.grabPress = 0;
    state.meanTemp = 0;
    state.coilTemp.fill(0);
    state.coilTempNext.fill(0);
    setDemoCursor(-100, -100, 0, 1);
    renderFrame();
  },
};

renderFrame();

if (!captureMode) {
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    stepSimulation(dt);
    renderFrame();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
