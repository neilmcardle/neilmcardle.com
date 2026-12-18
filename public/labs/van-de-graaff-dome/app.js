const SIZE = 1080;

const POD = { x: 246, y: 206, w: 588, h: 668, r: 64 };
const WELL_CX = 540;
const WELL_CY = 456;
const WELL_BEVEL_R = 216;
const WELL_R = 204;
const COLLAR_R = 103;
const DOME_R = 95;

const PIN_TIP_X = WELL_CX + 172;
const PIN_TIP_Y = WELL_CY;

const SEAM_Y = 696;
const BTN_CHARGE = { x: 284, y: 720, w: 244, h: 118, r: 26 };
const BTN_GROUND = { x: 552, y: 720, w: 244, h: 118, r: 26 };

const NUM_FILAMENTS = 260;
const NODES = 8;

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

function bakeStaticScene() {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");

  const bgGrad = ctx.createRadialGradient(540, 380, 80, 540, 540, 780);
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
      ctx.arc(x, y, 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const shadows = [
    { dy: 44, blur: 78, alpha: 0.2, spread: -8 },
    { dy: 20, blur: 34, alpha: 0.22, spread: -3 },
    { dy: 7, blur: 12, alpha: 0.24, spread: 0 },
  ];
  for (const s of shadows) {
    ctx.save();
    ctx.shadowColor = `rgba(12, 13, 16, ${s.alpha})`;
    ctx.shadowBlur = s.blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = s.dy;
    roundRectPath(
      ctx,
      POD.x - s.spread,
      POD.y - s.spread,
      POD.w + s.spread * 2,
      POD.h + s.spread * 2,
      POD.r,
    );
    ctx.fillStyle = "#18191C";
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  roundRectPath(ctx, POD.x, POD.y, POD.w, POD.h, POD.r);
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(POD.x, POD.y, POD.x, POD.y + POD.h);
  bodyGrad.addColorStop(0, "#24262A");
  bodyGrad.addColorStop(0.12, "#1E2024");
  bodyGrad.addColorStop(0.75, "#1A1B1F");
  bodyGrad.addColorStop(1, "#141518");
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(POD.x, POD.y, POD.w, POD.h);

  const sheen = ctx.createRadialGradient(
    540,
    POD.y + 36,
    20,
    540,
    POD.y + 180,
    420,
  );
  sheen.addColorStop(0, "rgba(255,255,255,0.055)");
  sheen.addColorStop(1, "rgba(255,255,255,0.0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(POD.x, POD.y, POD.w, POD.h);

  const rng = mulberry32(4113);
  const stipple = ctx.getImageData(POD.x, POD.y, POD.w, POD.h);
  const sd = stipple.data;
  for (let i = 0; i < sd.length; i += 4) {
    const g = (rng() - 0.5) * 6.8;
    sd[i] = clamp(sd[i] + g, 0, 255);
    sd[i + 1] = clamp(sd[i + 1] + g, 0, 255);
    sd[i + 2] = clamp(sd[i + 2] + g, 0, 255);
  }
  ctx.putImageData(stipple, POD.x, POD.y);
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, POD.x + 1, POD.y + 1, POD.w - 2, POD.h - 2, POD.r - 1);
  const rimGrad = ctx.createLinearGradient(0, POD.y, 0, POD.y + POD.h);
  rimGrad.addColorStop(0, "rgba(255,255,255,0.16)");
  rimGrad.addColorStop(0.18, "rgba(255,255,255,0.05)");
  rimGrad.addColorStop(0.85, "rgba(0,0,0,0.22)");
  rimGrad.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, WELL_BEVEL_R, 0, Math.PI * 2);
  const bevGrad = ctx.createLinearGradient(
    0,
    WELL_CY - WELL_BEVEL_R,
    0,
    WELL_CY + WELL_BEVEL_R,
  );
  bevGrad.addColorStop(0, "#090A0C");
  bevGrad.addColorStop(0.18, "#0F1013");
  bevGrad.addColorStop(0.82, "#191B1F");
  bevGrad.addColorStop(1, "#292C32");
  ctx.fillStyle = bevGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, WELL_BEVEL_R + 0.5, 0, Math.PI * 2);
  const bevRim = ctx.createLinearGradient(
    0,
    WELL_CY - WELL_BEVEL_R,
    0,
    WELL_CY + WELL_BEVEL_R,
  );
  bevRim.addColorStop(0, "rgba(0,0,0,0.60)");
  bevRim.addColorStop(0.75, "rgba(255,255,255,0.03)");
  bevRim.addColorStop(1, "rgba(255,255,255,0.12)");
  ctx.strokeStyle = bevRim;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, WELL_R, 0, Math.PI * 2);
  ctx.clip();

  const wellGrad = ctx.createRadialGradient(
    WELL_CX - 34,
    WELL_CY - 48,
    24,
    WELL_CX,
    WELL_CY,
    WELL_R * 1.15,
  );
  wellGrad.addColorStop(0, "#F1EEE8");
  wellGrad.addColorStop(0.62, "#EAE7E0");
  wellGrad.addColorStop(1, "#E0DCD4");
  ctx.fillStyle = wellGrad;
  ctx.fillRect(WELL_CX - WELL_R, WELL_CY - WELL_R, WELL_R * 2, WELL_R * 2);

  const wRng = mulberry32(9113);
  const bx = WELL_CX - WELL_R;
  const by = WELL_CY - WELL_R;
  const bw = WELL_R * 2;
  const wImg = ctx.getImageData(bx, by, bw, bw);
  const wd = wImg.data;
  for (let i = 0; i < wd.length; i += 4) {
    const g = (wRng() - 0.5) * 4.8;
    wd[i] = clamp(wd[i] + g, 0, 255);
    wd[i + 1] = clamp(wd[i + 1] + g, 0, 255);
    wd[i + 2] = clamp(wd[i + 2] + g * 0.96, 0, 255);
  }
  ctx.putImageData(wImg, bx, by);

  ctx.strokeStyle = "rgba(28, 28, 25, 0.055)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, 146, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, 184, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 72; i++) {
    const ang = (i / 72) * Math.PI * 2;

    if (i === 0 || i === 1 || i === 71) continue;
    const isMajor = i % 6 === 0;
    const isMid = i % 3 === 0;
    const rOuter = 197;
    const rInner = isMajor ? 186.5 : isMid ? 190.5 : 192.8;
    ctx.strokeStyle = isMajor
      ? "rgba(28, 28, 25, 0.23)"
      : "rgba(28, 28, 25, 0.11)";
    ctx.lineWidth = isMajor ? 1.25 : 0.9;
    ctx.beginPath();
    ctx.moveTo(
      WELL_CX + Math.cos(ang) * rInner,
      WELL_CY + Math.sin(ang) * rInner,
    );
    ctx.lineTo(
      WELL_CX + Math.cos(ang) * rOuter,
      WELL_CY + Math.sin(ang) * rOuter,
    );
    ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(bx - 40, by - 40, bw + 80, bw + 80);
  ctx.arc(WELL_CX, WELL_CY, WELL_R, 0, Math.PI * 2, true);
  ctx.shadowColor = "rgba(8, 9, 12, 0.36)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.restore();

  const wallAO = ctx.createRadialGradient(
    WELL_CX,
    WELL_CY,
    WELL_R - 22,
    WELL_CX,
    WELL_CY,
    WELL_R + 2,
  );
  wallAO.addColorStop(0, "rgba(10, 10, 12, 0.0)");
  wallAO.addColorStop(0.68, "rgba(10, 10, 12, 0.09)");
  wallAO.addColorStop(1, "rgba(8, 9, 11, 0.30)");
  ctx.fillStyle = wallAO;
  ctx.fillRect(bx, by, bw, bw);

  const collarShadow = ctx.createRadialGradient(
    WELL_CX,
    WELL_CY + 6,
    DOME_R - 4,
    WELL_CX,
    WELL_CY + 6,
    COLLAR_R + 22,
  );
  collarShadow.addColorStop(0, "rgba(12, 12, 14, 0.38)");
  collarShadow.addColorStop(0.55, "rgba(12, 12, 14, 0.14)");
  collarShadow.addColorStop(1, "rgba(12, 12, 14, 0.0)");
  ctx.fillStyle = collarShadow;
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY + 6, COLLAR_R + 22, 0, Math.PI * 2);
  ctx.fill();

  const collarGrad = ctx.createLinearGradient(
    0,
    WELL_CY - COLLAR_R,
    0,
    WELL_CY + COLLAR_R,
  );
  collarGrad.addColorStop(0, "#D5D1C8");
  collarGrad.addColorStop(0.5, "#C8C3B9");
  collarGrad.addColorStop(1, "#B8B3A8");
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, COLLAR_R, 0, Math.PI * 2);
  ctx.fillStyle = collarGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(25, 25, 22, 0.22)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, WELL_R - 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(8, 9, 11, 0.32)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, POD.x, POD.y, POD.w, POD.h, POD.r);
  ctx.clip();
  ctx.fillStyle = "#090A0C";
  ctx.fillRect(POD.x, SEAM_Y, POD.w, 2.5);
  ctx.fillStyle = "rgba(255, 255, 255, 0.065)";
  ctx.fillRect(POD.x, SEAM_Y + 2.5, POD.w, 1.2);
  ctx.restore();

  return canvas;
}

const SPHERE_CANVAS_SIZE = 280;

const SPHERE_VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SPHERE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform float uCanvasSize;
uniform float uDomeR;
uniform float uCharge;
uniform float uArcFlash;
uniform vec2 uArcDir;

vec3 sampleStudioEnv(vec3 R) {
  // Bright studio softbox environment tuned for true polished mirror-chrome
  // Note: +Y is DOWN (matching Canvas 2D), -Y is UP (overhead), +Z is toward camera
  vec3 col = vec3(0.30, 0.31, 0.33);

  // Subtle dark matte-black chassis reflection band around the horizon
  float horizon = smoothstep(-0.32, 0.25, R.z);
  col = mix(vec3(0.14, 0.145, 0.16), vec3(0.42, 0.43, 0.46), horizon);

  // Warm-ivory ceramic well bounce reflected along the lower/outer hemisphere
  float ceramicBounce = smoothstep(0.28, -0.35, R.z) * smoothstep(-0.92, -0.10, R.z);
  col = mix(col, vec3(0.84, 0.82, 0.77), ceramicBounce * 0.58);

  // Subtle cool-silver studio ceiling wrap
  float upperWrap = smoothstep(0.15, 0.85, -R.y) * smoothstep(0.0, 0.55, R.z);
  col = mix(col, vec3(0.76, 0.77, 0.79), upperWrap * 0.55);

  // Primary crisp overhead rectangular softbox reflection (upper-left)
  vec2 sb = (R.xy - vec2(-0.19, -0.34)) / vec2(0.44, 0.28);
  float softbox = (1.0 - smoothstep(0.66, 1.05, max(abs(sb.x), abs(sb.y)))) * smoothstep(0.14, 0.50, R.z);
  col = mix(col, vec3(0.99, 0.985, 0.97), softbox * 0.94);

  // Secondary right-side studio fill reflector strip
  vec2 sb2 = (R.xy - vec2(0.48, 0.08)) / vec2(0.20, 0.46);
  float fillCard = (1.0 - smoothstep(0.60, 1.06, max(abs(sb2.x), abs(sb2.y)))) * smoothstep(0.08, 0.45, R.z);
  col = mix(col, vec3(0.82, 0.83, 0.85), fillCard * 0.48);

  // Crisp dark studio architectural accent band (gives mirror-chrome unmistakable depth!)
  float darkBand = exp(-pow((R.y - 0.14) * 5.5, 2.0)) * smoothstep(-0.1, 0.6, R.z);
  col = mix(col, vec3(0.10, 0.105, 0.12), darkBand * 0.52);

  return col;
}

void main() {
  // Flip Y so +Y is DOWN, matching Canvas 2D coordinates 1:1
  vec2 p = vec2(vUv.x - 0.5, 0.5 - vUv.y) * uCanvasSize;
  float r = length(p);

  // 1) Soft grounded ambient occlusion & downward overhead studio cast shadow
  vec2 sOff = p - vec2(2.0, 9.5);
  float sR = length(sOff);
  float castShadow = (1.0 - smoothstep(uDomeR * 0.74, uDomeR + 26.0, sR)) * 0.34;
  float contactShadow = (1.0 - smoothstep(uDomeR * 0.90, uDomeR + 8.0, r)) * 0.44;
  float shadowAlpha = clamp(castShadow + contactShadow, 0.0, 0.58);

  if (r > uDomeR + 1.2) {
    if (shadowAlpha < 0.004) discard;
    fragColor = vec4(0.05, 0.05, 0.055, shadowAlpha);
    return;
  }

  // 2) Analytical 3D polished spun-chrome sphere
  float rNorm = r / uDomeR;
  float sphereMask = 1.0 - smoothstep(0.976, 1.008, rNorm);

  float rr = min(rNorm, 0.9995);
  vec2 uv = p / uDomeR;
  float nz = sqrt(max(0.0, 1.0 - rr * rr));
  vec3 N = normalize(vec3(uv.x, uv.y, nz));

  // Subtle concentric spun-chrome micro-anisotropy
  float spun = sin(rr * 210.0) * 0.004 + sin(atan(uv.y, uv.x) * 3.0) * 0.002;
  vec2 radialDir = r > 0.001 ? uv / rNorm : vec2(0.0);
  vec3 Nb = normalize(N + vec3(radialDir * spun, 0.0));

  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 R = reflect(-V, Nb);
  float ndotv = max(dot(Nb, V), 0.0);

  vec3 envSharp = sampleStudioEnv(R);
  vec3 envSoft = sampleStudioEnv(normalize(mix(R, Nb, 0.24)));
  vec3 chrome = mix(envSoft, envSharp, 0.84) * vec3(0.97, 0.98, 1.0);

  // Overhead studio key specular highlight (upper-left)
  vec3 L = normalize(vec3(-0.30, -0.52, 0.80));
  vec3 H = normalize(L + V);
  float specKey = pow(max(dot(Nb, H), 0.0), 92.0);
  float specBroad = pow(max(dot(Nb, H), 0.0), 18.0);
  chrome += vec3(1.0, 0.995, 0.98) * (specKey * 0.68 + specBroad * 0.12);

  // Crisp machined dark silhouette rim so silver-chrome pops cleanly on ivory
  float fresnel = pow(1.0 - ndotv, 2.7);
  chrome = mix(chrome, vec3(0.14, 0.145, 0.16), fresnel * 0.45);

  // 3) Live Dynamic Spark Reflection on the mirror-chrome surface (exact arc angle!)
  if (uArcFlash > 0.001) {
    vec3 Larc = normalize(vec3(uArcDir.x * 0.94, uArcDir.y * 0.94, 0.34));
    vec3 Harc = normalize(Larc + V);
    float arcDiff = max(dot(Nb, Larc), 0.0);
    float arcSpecTight = pow(max(dot(Nb, Harc), 0.0), 38.0);
    float arcSpecWide = pow(max(dot(Nb, Harc), 0.0), 7.0);

    float edgeAlign = max(dot(radialDir, uArcDir), 0.0);
    float strikeRim = pow(edgeAlign, 6.0) * smoothstep(0.55, 0.98, rr);

    vec3 warmYellow = vec3(0.94, 0.76, 0.24); // #E5BB35
    vec3 hotWhite = vec3(1.0, 0.99, 0.94);

    chrome += warmYellow * (arcDiff * 0.42 + arcSpecWide * 0.62) * uArcFlash;
    chrome += hotWhite * (arcSpecTight * 1.35 + strikeRim * 1.15) * uArcFlash;
  }

  vec3 shadowCol = vec3(0.05, 0.05, 0.055);
  float outA = clamp(sphereMask + shadowAlpha * (1.0 - sphereMask), 0.0, 1.0);
  vec3 outCol = mix(shadowCol, clamp(chrome, 0.0, 1.0), sphereMask);
  fragColor = vec4(outCol, outA);
}
`;

function createSphereRenderer() {
  const canvas = document.createElement("canvas");
  canvas.width = SPHERE_CANVAS_SIZE;
  canvas.height = SPHERE_CANVAS_SIZE;
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error("WebGL2 context unavailable");

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, SPHERE_VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, SPHERE_FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog));
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uCanvasSize = gl.getUniformLocation(prog, "uCanvasSize");
  const uDomeR = gl.getUniformLocation(prog, "uDomeR");
  const uCharge = gl.getUniformLocation(prog, "uCharge");
  const uArcFlash = gl.getUniformLocation(prog, "uArcFlash");
  const uArcDir = gl.getUniformLocation(prog, "uArcDir");

  return {
    canvas,
    render(charge, arcFlash, arcDirX, arcDirY) {
      gl.viewport(0, 0, SPHERE_CANVAS_SIZE, SPHERE_CANVAS_SIZE);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform1f(uCanvasSize, SPHERE_CANVAS_SIZE);
      gl.uniform1f(uDomeR, DOME_R);
      gl.uniform1f(uCharge, charge);
      gl.uniform1f(uArcFlash, arcFlash);
      gl.uniform2f(uArcDir, arcDirX, arcDirY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

function createFilaments(seed = 7331) {
  const rng = mulberry32(seed);
  const list = [];

  for (let i = 0; i < NUM_FILAMENTS; i++) {
    const baseAngle = (i / NUM_FILAMENTS) * Math.PI * 2 + (rng() - 0.5) * 0.018;
    const totalLen = lerp(62, 95, Math.pow(rng(), 0.85));
    const segLen = totalLen / (NODES - 1);
    const rootR = DOME_R - 2.5 + (rng() - 0.5) * 2.0;

    const cosA = Math.cos(baseAngle);
    const sinA = Math.sin(baseAngle);
    const drapeSign = cosA >= 0 ? 1 : -1;
    const curlBias = (rng() - 0.5) * 0.65;
    const liftBias = lerp(0.84, 1.18, rng());
    const wavePhase = rng() * Math.PI * 2;
    const waveFreq = lerp(11.0, 19.0, rng());
    const shade = lerp(0.0, 1.0, rng());
    const baseWidth = lerp(1.15, 1.55, rng());

    const x = new Float32Array(NODES);
    const y = new Float32Array(NODES);
    const px = new Float32Array(NODES);
    const py = new Float32Array(NODES);

    const rx = WELL_CX + cosA * rootR;
    const ry = WELL_CY + sinA * rootR;
    for (let k = 0; k < NODES; k++) {
      x[k] = rx + cosA * segLen * k * 0.4;
      y[k] = ry + sinA * segLen * k * 0.4 + k * 2.5;
      px[k] = x[k];
      py[k] = y[k];
    }

    list.push({
      baseAngle,
      cosA,
      sinA,
      rootR,
      rx,
      ry,
      segLen,
      totalLen,
      drapeSign,
      curlBias,
      liftBias,
      wavePhase,
      waveFreq,
      shade,
      baseWidth,
      x,
      y,
      px,
      py,
    });
  }
  return list;
}

function stepFilaments(filaments, state, dt) {
  const substeps = 2;
  const subDt = dt / substeps;
  const subDt2 = subDt * subDt;
  const charge = state.charge;
  const time = state.time;

  const cActive = state.cursorActive && charge > 0.25;
  const cx = state.cursorX;
  const cy = state.cursorY;
  const cDistCenter = Math.hypot(cx - WELL_CX, cy - WELL_CY);
  const cursorNear = cActive && cDistCenter > DOME_R - 5 && cDistCenter < 295;

  for (let s = 0; s < substeps; s++) {
    for (let i = 0; i < filaments.length; i++) {
      const f = filaments[i];
      const cEff = smoothstep(0.04, 0.9, charge * f.liftBias);
      const restWeight = 1.0 - cEff;

      const tx = -f.sinA * f.drapeSign;
      const ty = f.cosA * f.drapeSign;

      f.x[0] = f.rx;
      f.y[0] = f.ry;
      f.px[0] = f.rx;
      f.py[0] = f.ry;

      const quiver =
        Math.sin(time * f.waveFreq + f.wavePhase) * 210.0 * cEff * cEff;
      const damping = lerp(0.84, 0.8, cEff);

      for (let k = 1; k < NODES; k++) {
        const frac = k / (NODES - 1);
        const vx = (f.x[k] - f.px[k]) * damping;
        const vy = (f.y[k] - f.py[k]) * damping;

        f.px[k] = f.x[k];
        f.py[k] = f.y[k];

        const curlAngle =
          f.baseAngle + f.drapeSign * (0.28 + 0.58 * frac + f.curlBias * 0.55);
        const restTargetR =
          f.rootR + 7.5 + frac * (30.0 + 14.0 * Math.abs(f.curlBias));
        const restTargetX = WELL_CX + Math.cos(curlAngle) * restTargetR;
        const restTargetY =
          WELL_CY + Math.sin(curlAngle) * restTargetR + frac * 12.0;

        let ax = (restTargetX - f.x[k]) * 58.0 * restWeight;
        let ay =
          (restTargetY - f.y[k]) * 58.0 * restWeight + 240.0 * restWeight;

        const chargedTargetR = f.rootR + f.segLen * k;
        const chargedTargetX = WELL_CX + f.cosA * chargedTargetR;
        const chargedTargetY = WELL_CY + f.sinA * chargedTargetR;

        const fieldGain = (125.0 + 95.0 * frac) * cEff * cEff;
        ax += (chargedTargetX - f.x[k]) * fieldGain + f.cosA * 1450.0 * cEff;
        ay += (chargedTargetY - f.y[k]) * fieldGain + f.sinA * 1450.0 * cEff;

        ax += -f.sinA * quiver * frac;
        ay += f.cosA * quiver * frac;

        if (state.dischargeImpulse > 0.001) {
          ax += (tx * 420.0 - f.cosA * 320.0) * state.dischargeImpulse * frac;
          ay +=
            (ty * 420.0 + 380.0 - f.sinA * 320.0) *
            state.dischargeImpulse *
            frac;
        }

        if (cursorNear && k >= 2) {
          const dx = cx - f.x[k];
          const dy = cy - f.y[k];
          const dist = Math.hypot(dx, dy);
          if (dist > 6 && dist < 175) {
            const prox = Math.pow(1.0 - dist / 175.0, 1.55);
            const pull = 3600.0 * prox * cEff * (0.35 + 0.65 * frac);
            ax += (dx / dist) * pull;
            ay += (dy / dist) * pull;
          }
        }

        f.x[k] += vx + ax * subDt2;
        f.y[k] += vy + ay * subDt2;
      }

      for (let iter = 0; iter < 4; iter++) {
        f.x[0] = f.rx;
        f.y[0] = f.ry;

        for (let k = 1; k < NODES; k++) {
          const dx = f.x[k] - f.x[k - 1];
          const dy = f.y[k] - f.y[k - 1];
          const dist = Math.hypot(dx, dy) || 0.0001;
          const diff = (dist - f.segLen) / dist;
          if (k === 1) {
            f.x[k] -= dx * diff;
            f.y[k] -= dy * diff;
          } else {
            f.x[k - 1] += dx * diff * 0.42;
            f.y[k - 1] += dy * diff * 0.42;
            f.x[k] -= dx * diff * 0.58;
            f.y[k] -= dy * diff * 0.58;
          }

          const rx = f.x[k] - WELL_CX;
          const ry = f.y[k] - WELL_CY;
          const rr = Math.hypot(rx, ry) || 0.0001;
          const minR = DOME_R - 1.0;
          const maxR = WELL_R - 5.5;
          if (rr < minR) {
            f.x[k] = WELL_CX + (rx / rr) * minR;
            f.y[k] = WELL_CY + (ry / rr) * minR;
          } else if (rr > maxR) {
            f.x[k] = WELL_CX + (rx / rr) * maxR;
            f.y[k] = WELL_CY + (ry / rr) * maxR;
          }
        }
      }
    }
  }
}

function buildBoltSegments(x0, y0, x1, y1, roughness, depth, rng) {
  let pts = [
    { x: x0, y: y0 },
    { x: x1, y: y1 },
  ];
  let disp = roughness;
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const off = (rng() - 0.5) * 2.0 * disp;
      next.push({ x: mx + nx * off, y: my + ny * off });
      next.push(b);
    }
    pts = next;
    disp *= 0.56;
  }
  return pts;
}

function createStaticArc(targetX, targetY, seed) {
  const rng = mulberry32(seed);
  const ang = Math.atan2(targetY - WELL_CY, targetX - WELL_CX);
  const sx = WELL_CX + Math.cos(ang) * (DOME_R - 1.5);
  const sy = WELL_CY + Math.sin(ang) * (DOME_R - 1.5);
  const gap = Math.hypot(targetX - sx, targetY - sy);

  const mainPts = buildBoltSegments(
    sx,
    sy,
    targetX,
    targetY,
    clamp(gap * 0.22, 12, 26),
    4,
    rng,
  );

  const branches = [];
  const numBranches = 2 + Math.floor(rng() * 3);
  for (let b = 0; b < numBranches; b++) {
    const idx = 3 + Math.floor(rng() * (mainPts.length - 6));
    const origin = mainPts[idx];
    const side = rng() < 0.5 ? -1 : 1;
    const bAng = ang + side * lerp(0.32, 0.88, rng());
    const bLen = gap * lerp(0.24, 0.46, rng());
    const ex = origin.x + Math.cos(bAng) * bLen;
    const ey = origin.y + Math.sin(bAng) * bLen;
    branches.push({
      pts: buildBoltSegments(
        origin.x,
        origin.y,
        ex,
        ey,
        clamp(bLen * 0.22, 5, 13),
        3,
        rng,
      ),
      weight: lerp(0.45, 0.72, rng()),
    });
  }

  return {
    sx,
    sy,
    tx: targetX,
    ty: targetY,
    dirX: Math.cos(ang),
    dirY: Math.sin(ang),
    mainPts,
    branches,
    age: 0,
    duration: 0.175, // 175ms crisp high-voltage flash & fast decay
    seed,
  };
}

function getArcIntensity(arc) {
  if (!arc) return 0;
  const u = arc.age / arc.duration;
  if (u >= 1) return 0;
  if (u < 0.14) return smoothstep(0, 0.14, u);

  const baseDecay = Math.pow(1.0 - (u - 0.14) / 0.86, 1.85);
  const flicker = 0.82 + 0.18 * Math.sin(u * 42.0);
  return clamp(baseDecay * flicker, 0, 1);
}

function renderFilaments(ctx, filaments, charge) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, WELL_R - 1, 0, Math.PI * 2);
  ctx.clip();

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const shDx = lerp(1.4, 3.2, charge);
  const shDy = lerp(2.8, 6.2, charge);

  ctx.strokeStyle = `rgba(20, 20, 18, ${lerp(0.15, 0.11, charge).toFixed(3)})`;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  for (let i = 0; i < filaments.length; i++) {
    const f = filaments[i];
    ctx.moveTo(f.x[0] + shDx * 0.25, f.y[0] + shDy * 0.25);
    for (let k = 1; k < NODES - 1; k++) {
      const frac = k / (NODES - 1);
      const mx = (f.x[k] + f.x[k + 1]) * 0.5 + shDx * frac;
      const my = (f.y[k] + f.y[k + 1]) * 0.5 + shDy * frac;
      ctx.quadraticCurveTo(f.x[k] + shDx * frac, f.y[k] + shDy * frac, mx, my);
    }
    ctx.lineTo(f.x[NODES - 1] + shDx, f.y[NODES - 1] + shDy);
  }
  ctx.stroke();

  for (let i = 0; i < filaments.length; i++) {
    const f = filaments[i];
    const v = Math.round(lerp(24, 42, f.shade));
    const colBase = `rgb(${v}, ${v + 1}, ${v + 4})`;
    const colTip = `rgba(${v + 6}, ${v + 7}, ${v + 11}, 0.90)`;

    ctx.strokeStyle = colBase;
    ctx.lineWidth = f.baseWidth;
    ctx.beginPath();
    ctx.moveTo(f.x[0], f.y[0]);
    for (let k = 1; k <= 3; k++) {
      const mx = (f.x[k] + f.x[k + 1]) * 0.5;
      const my = (f.y[k] + f.y[k + 1]) * 0.5;
      ctx.quadraticCurveTo(f.x[k], f.y[k], mx, my);
    }
    ctx.stroke();

    ctx.strokeStyle = colTip;
    ctx.lineWidth = f.baseWidth * 0.52;
    ctx.beginPath();
    const m3x = (f.x[3] + f.x[4]) * 0.5;
    const m3y = (f.y[3] + f.y[4]) * 0.5;
    ctx.moveTo(m3x, m3y);
    for (let k = 4; k < NODES - 1; k++) {
      const mx = (f.x[k] + f.x[k + 1]) * 0.5;
      const my = (f.y[k] + f.y[k + 1]) * 0.5;
      ctx.quadraticCurveTo(f.x[k], f.y[k], mx, my);
    }
    ctx.lineTo(f.x[NODES - 1], f.y[NODES - 1]);
    ctx.stroke();
  }

  ctx.restore();
}

function renderBrassGroundingPin(ctx, flash) {
  ctx.save();

  ctx.fillStyle = "rgba(12, 12, 14, 0.26)";
  ctx.beginPath();
  ctx.ellipse(PIN_TIP_X + 12, PIN_TIP_Y + 6.5, 22, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bushGrad = ctx.createLinearGradient(
    0,
    PIN_TIP_Y - 12,
    0,
    PIN_TIP_Y + 12,
  );
  bushGrad.addColorStop(0, "#2B2D32");
  bushGrad.addColorStop(0.5, "#191A1E");
  bushGrad.addColorStop(1, "#0E0F12");
  roundRectPath(ctx, WELL_CX + WELL_R - 12, PIN_TIP_Y - 11, 16, 22, 4);
  ctx.fillStyle = bushGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const shaftGrad = ctx.createLinearGradient(
    0,
    PIN_TIP_Y - 5,
    0,
    PIN_TIP_Y + 5,
  );
  shaftGrad.addColorStop(0, "#A48436");
  shaftGrad.addColorStop(0.28, "#F0CA5A");
  shaftGrad.addColorStop(0.55, "#C9A13B");
  shaftGrad.addColorStop(1, "#6C5219");
  roundRectPath(ctx, PIN_TIP_X + 2, PIN_TIP_Y - 4.2, 24, 8.4, 3);
  ctx.fillStyle = shaftGrad;
  ctx.fill();

  const tipGrad = ctx.createRadialGradient(
    PIN_TIP_X - 2.5,
    PIN_TIP_Y - 2.5,
    1,
    PIN_TIP_X,
    PIN_TIP_Y,
    8.5,
  );
  tipGrad.addColorStop(0, "#FFF4CE");
  tipGrad.addColorStop(0.32, "#E5BB35");
  tipGrad.addColorStop(0.75, "#9C7922");
  tipGrad.addColorStop(1, "#584212");
  ctx.beginPath();
  ctx.arc(PIN_TIP_X, PIN_TIP_Y, 7.6, 0, Math.PI * 2);
  ctx.fillStyle = tipGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(40, 28, 8, 0.35)";
  ctx.lineWidth = 0.8;
  ctx.stroke();

  if (flash > 0.01) {
    const glint = ctx.createRadialGradient(
      PIN_TIP_X - 2,
      PIN_TIP_Y,
      0.5,
      PIN_TIP_X,
      PIN_TIP_Y,
      24,
    );
    glint.addColorStop(0, `rgba(255, 254, 245, ${(0.95 * flash).toFixed(3)})`);
    glint.addColorStop(
      0.35,
      `rgba(229, 187, 53, ${(0.45 * flash).toFixed(3)})`,
    );
    glint.addColorStop(1, "rgba(229, 187, 53, 0.0)");
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.arc(PIN_TIP_X, PIN_TIP_Y, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderArcWellIllumination(ctx, arc, flash) {
  if (!arc || flash <= 0.005) return;
  const mx = (arc.sx + arc.tx) * 0.5;
  const my = (arc.sy + arc.ty) * 0.5;

  ctx.save();
  ctx.beginPath();
  ctx.arc(WELL_CX, WELL_CY, WELL_BEVEL_R + 12, 0, Math.PI * 2);
  ctx.clip();

  const bounce = ctx.createRadialGradient(mx, my, 4, mx, my, 170);
  bounce.addColorStop(0, `rgba(255, 248, 220, ${(0.34 * flash).toFixed(3)})`);
  bounce.addColorStop(0.35, `rgba(229, 187, 53, ${(0.16 * flash).toFixed(3)})`);
  bounce.addColorStop(1, "rgba(229, 187, 53, 0.0)");
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = bounce;
  ctx.fillRect(
    WELL_CX - WELL_BEVEL_R - 14,
    WELL_CY - WELL_BEVEL_R - 14,
    (WELL_BEVEL_R + 14) * 2,
    (WELL_BEVEL_R + 14) * 2,
  );
  ctx.restore();
}

function strokePolyline(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();
}

function renderStaticArc(ctx, arc, flash) {
  if (!arc || flash <= 0.005) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.strokeStyle = `rgba(196, 138, 18, ${(0.3 * flash).toFixed(3)})`;
  ctx.lineWidth = 8.5;
  strokePolyline(ctx, arc.mainPts);

  for (const br of arc.branches) {
    ctx.lineWidth = 4.6 * br.weight;
    strokePolyline(ctx, br.pts);
  }

  ctx.strokeStyle = `rgba(229, 187, 53, ${(0.95 * flash).toFixed(3)})`;
  ctx.lineWidth = 3.8;
  strokePolyline(ctx, arc.mainPts);

  for (const br of arc.branches) {
    ctx.strokeStyle = `rgba(229, 187, 53, ${(0.84 * br.weight * flash).toFixed(3)})`;
    ctx.lineWidth = 2.2 * br.weight;
    strokePolyline(ctx, br.pts);
  }

  ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, flash * 1.2).toFixed(3)})`;
  ctx.lineWidth = 1.65;
  strokePolyline(ctx, arc.mainPts);

  for (const br of arc.branches) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.95 * br.weight * flash).toFixed(3)})`;
    ctx.lineWidth = 0.95 * br.weight;
    strokePolyline(ctx, br.pts);
  }

  const endpoints = [
    { x: arc.sx, y: arc.sy, r: 18 },
    { x: arc.tx, y: arc.ty, r: 16 },
  ];
  for (const ep of endpoints) {
    const g = ctx.createRadialGradient(ep.x, ep.y, 0.5, ep.x, ep.y, ep.r);
    g.addColorStop(0, `rgba(255, 255, 255, ${(1.0 * flash).toFixed(3)})`);
    g.addColorStop(0.35, `rgba(229, 187, 53, ${(0.68 * flash).toFixed(3)})`);
    g.addColorStop(1, "rgba(229, 187, 53, 0.0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, ep.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawKeycap(ctx, rect, pressAmount) {
  ctx.save();
  roundRectPath(
    ctx,
    rect.x - 3,
    rect.y - 3,
    rect.w + 6,
    rect.h + 6,
    rect.r + 3,
  );
  ctx.fillStyle = "#0B0C0E";
  ctx.fill();

  const dy = pressAmount * 2.0;
  const x = rect.x;
  const y = rect.y + dy;
  const w = rect.w;
  const h = rect.h;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = lerp(10, 4, pressAmount);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = lerp(5, 1.5, pressAmount);
  roundRectPath(ctx, x, y, w, h, rect.r);
  ctx.fillStyle = "#1E2024";
  ctx.fill();
  ctx.restore();

  const capGrad = ctx.createLinearGradient(0, y, 0, y + h);
  capGrad.addColorStop(0, pressAmount > 0.5 ? "#212328" : "#27292E");
  capGrad.addColorStop(0.5, "#1E2024");
  capGrad.addColorStop(1, "#181A1D");
  roundRectPath(ctx, x, y, w, h, rect.r);
  ctx.fillStyle = capGrad;
  ctx.fill();

  roundRectPath(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, rect.r - 0.75);
  const edgeGrad = ctx.createLinearGradient(0, y, 0, y + h);
  edgeGrad.addColorStop(
    0,
    `rgba(255, 255, 255, ${lerp(0.14, 0.06, pressAmount)})`,
  );
  edgeGrad.addColorStop(0.35, "rgba(255, 255, 255, 0.02)");
  edgeGrad.addColorStop(1, "rgba(0, 0, 0, 0.35)");
  ctx.strokeStyle = edgeGrad;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();
  return { cx: x + w * 0.5, cy: y + h * 0.5, y };
}

function renderControls(ctx, state) {
  const cBtn = drawKeycap(ctx, BTN_CHARGE, state.chargePress);
  const led = state.ledLevel;

  if (led > 0.005) {
    ctx.save();
    roundRectPath(
      ctx,
      BTN_CHARGE.x,
      cBtn.y,
      BTN_CHARGE.w,
      BTN_CHARGE.h,
      BTN_CHARGE.r,
    );
    ctx.clip();
    const glow = ctx.createRadialGradient(
      cBtn.cx,
      cBtn.y + 24,
      3,
      cBtn.cx,
      cBtn.y + 24,
      78,
    );
    glow.addColorStop(0, `rgba(229, 187, 53, ${(0.32 * led).toFixed(3)})`);
    glow.addColorStop(0.45, `rgba(229, 187, 53, ${(0.1 * led).toFixed(3)})`);
    glow.addColorStop(1, "rgba(229, 187, 53, 0.0)");
    ctx.fillStyle = glow;
    ctx.fillRect(BTN_CHARGE.x, cBtn.y, BTN_CHARGE.w, BTN_CHARGE.h);
    ctx.restore();
  }

  const pillW = 28;
  const pillH = 5.5;
  const pillX = cBtn.cx - pillW * 0.5;
  const pillY = cBtn.y + 21;
  roundRectPath(ctx, pillX - 1, pillY - 1, pillW + 2, pillH + 2, 4);
  ctx.fillStyle = "#0B0C0E";
  ctx.fill();

  roundRectPath(ctx, pillX, pillY, pillW, pillH, 3);
  if (led > 0.02) {
    const r = Math.round(lerp(42, 229, led));
    const g = Math.round(lerp(44, 187, led));
    const b = Math.round(lerp(48, 53, led));
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  } else {
    ctx.fillStyle = "#2A2C31";
  }
  ctx.fill();
  if (led > 0.2) {
    roundRectPath(ctx, pillX + 3, pillY + 1, pillW - 6, 2, 1);
    ctx.fillStyle = `rgba(255, 248, 214, ${(0.75 * led).toFixed(3)})`;
    ctx.fill();
  }

  ctx.save();
  const ix = cBtn.cx;
  const iy = cBtn.cy + 1;
  ctx.strokeStyle = `rgba(244, 244, 241, ${lerp(0.68, 0.96, led).toFixed(3)})`;
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(ix + 2, iy - 13);
  ctx.lineTo(ix - 7, iy + 1);
  ctx.lineTo(ix + 0.5, iy + 1);
  ctx.lineTo(ix - 2, iy + 13);
  ctx.lineTo(ix + 7, iy - 1);
  ctx.lineTo(ix - 0.5, iy - 1);
  ctx.closePath();
  ctx.stroke();

  ctx.font =
    "600 10.5px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = `rgba(235, 235, 231, ${lerp(0.42, 0.72, led).toFixed(3)})`;
  ctx.fillText("CHARGE", cBtn.cx, cBtn.y + BTN_CHARGE.h - 21);
  ctx.restore();

  const gBtn = drawKeycap(ctx, BTN_GROUND, state.groundPress);
  const gFlash = state.groundFlash;

  if (gFlash > 0.005) {
    ctx.save();
    roundRectPath(
      ctx,
      BTN_GROUND.x,
      gBtn.y,
      BTN_GROUND.w,
      BTN_GROUND.h,
      BTN_GROUND.r,
    );
    ctx.clip();
    const glow = ctx.createRadialGradient(
      gBtn.cx,
      gBtn.y + 24,
      2,
      gBtn.cx,
      gBtn.y + 24,
      65,
    );
    glow.addColorStop(0, `rgba(229, 187, 53, ${(0.32 * gFlash).toFixed(3)})`);
    glow.addColorStop(1, "rgba(229, 187, 53, 0.0)");
    ctx.fillStyle = glow;
    ctx.fillRect(BTN_GROUND.x, gBtn.y, BTN_GROUND.w, BTN_GROUND.h);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(gBtn.cx, gBtn.y + 23.5, 2.8, 0, Math.PI * 2);
  ctx.fillStyle =
    gFlash > 0.05
      ? `rgba(229, 187, 53, ${clamp(0.4 + gFlash * 0.6, 0, 1).toFixed(3)})`
      : "#2B2D32";
  ctx.fill();

  ctx.save();
  const gx = gBtn.cx;
  const gy = gBtn.cy + 1;
  ctx.strokeStyle = `rgba(244, 244, 241, ${lerp(0.7, 0.98, Math.max(gFlash, state.groundPress)).toFixed(3)})`;
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";
  ctx.beginPath();

  ctx.moveTo(gx, gy - 12);
  ctx.lineTo(gx, gy + 1);

  ctx.moveTo(gx - 11, gy + 1);
  ctx.lineTo(gx + 11, gy + 1);

  ctx.moveTo(gx - 7, gy + 6.5);
  ctx.lineTo(gx + 7, gy + 6.5);

  ctx.moveTo(gx - 3.2, gy + 12);
  ctx.lineTo(gx + 3.2, gy + 12);
  ctx.stroke();

  ctx.font =
    "600 10.5px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = `rgba(235, 235, 231, ${lerp(0.42, 0.72, Math.max(gFlash, state.groundPress)).toFixed(3)})`;
  ctx.fillText("GROUND", gBtn.cx, gBtn.y + BTN_GROUND.h - 21);
  ctx.restore();
}

function drawVectorCursor(ctx, x, y, opacity, scale) {
  if (opacity <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(x - 9 * scale, y - 6 * scale);
  ctx.scale(scale, scale);

  ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
  ctx.shadowBlur = 4.8;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2.5;

  ctx.beginPath();
  ctx.moveTo(9, 6);
  ctx.lineTo(9, 32.5);
  ctx.lineTo(15.6, 26.3);
  ctx.lineTo(20.1, 35.5);
  ctx.lineTo(24.2, 33.5);
  ctx.lineTo(19.8, 24.4);
  ctx.lineTo(28.4, 24.4);
  ctx.closePath();

  ctx.fillStyle = "#111214";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 2.1;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

const foley = (() => {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let motor = null;
  let corona = null;
  let chargeHeld = false;
  let chargeKind = "on";
  let groundHeld = false;
  let nextTick = 0;
  const MASTER_GAIN = 0.85;

  function makeNoise(seconds = 2) {
    const buf = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * seconds),
      ctx.sampleRate,
    );
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function noiseSource(loop = false) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = loop;
    if (!loop) src.loopStart = 0;
    return src;
  }

  function filt(type, freq, q = 0.707) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  function panner(p) {
    if (ctx.createStereoPanner) {
      const sp = ctx.createStereoPanner();
      sp.pan.value = p;
      return sp;
    }
    return ctx.createGain();
  }

  function unlock() {
    if (isCaptureMode) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      noiseBuf = makeNoise(2);
      master = ctx.createGain();
      master.gain.value = MASTER_GAIN;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.knee.value = 3;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.12;
      master.connect(limiter).connect(ctx.destination);
      buildMotor();
      buildCorona();
      loadRefClicks();
      nextTick = ctx.currentTime + 0.1;
    }
    if (ctx.state === "suspended") ctx.resume();
  }

  const REF_CLICK_PRE = 0.002;
  const REF_CLICK_B64 = {
    p2: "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",
    p3: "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",
    p4: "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",
    r1: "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",
    r3: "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",
    r4: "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",
  };

  const REF_CLICK_MAP = {
    on: {
      press: "p3",
      pressRate: 1.0,
      pressDb: 0.0,
      release: "r3",
      releaseRate: 1.012,
      releaseDb: -1.0,
    },
    off: {
      press: "p2",
      pressRate: 1.024,
      pressDb: -0.5,
      release: "r1",
      releaseRate: 0.978,
      releaseDb: -1.5,
    },
    ground: {
      press: "p4",
      pressRate: 0.972,
      pressDb: 0.5,
      release: "r4",
      releaseRate: 1.0,
      releaseDb: 0.0,
    },
  };
  const REF_PRESS_PEAK = 0.4;
  const REF_REL_RATIO = 0.62;
  const refClicks = {};
  let refClicksRequested = false;

  function b64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function loadRefClicks() {
    if (!ctx || refClicksRequested) return;
    refClicksRequested = true;
    for (const name of Object.keys(REF_CLICK_B64)) {
      const store = (buf) => {
        refClicks[name] = buf;
      };
      const fetchFallback = () =>
        fetch("neil-click-" + name + ".wav")
          .then((r) => {
            if (!r.ok) throw new Error("click fetch " + r.status);
            return r.arrayBuffer();
          })
          .then((ab) => ctx.decodeAudioData(ab))
          .then(store)
          .catch(() => {});
      try {
        ctx
          .decodeAudioData(b64ToArrayBuffer(REF_CLICK_B64[name]))
          .then(store)
          .catch(fetchFallback);
      } catch (e) {
        fetchFallback();
      }
    }
  }

  function playRefClick(kind, isRelease, pan) {
    if (!ctx) return false;
    const m = REF_CLICK_MAP[kind] || REF_CLICK_MAP.on;
    const name = isRelease ? m.release : m.press;
    const buf = refClicks[name];
    if (!buf) return false;
    const rate = isRelease ? m.releaseRate : m.pressRate;
    const db = isRelease ? m.releaseDb : m.pressDb;
    let peak = 0;
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    const target =
      REF_PRESS_PEAK * (isRelease ? REF_REL_RATIO : 1) * Math.pow(10, db / 20);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = target / (peak || 1);
    const out = panner(pan);
    src.connect(g).connect(out).connect(master);
    const onsetAt = ctx.currentTime + (isRelease ? 0.002 : 0.004);
    src.start(Math.max(ctx.currentTime, onsetAt - REF_CLICK_PRE / rate));
    return true;
  }

  function buildMotor() {
    const out = ctx.createGain();
    out.gain.value = 0;
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = 92;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = 184;
    const g1 = ctx.createGain();
    g1.gain.value = 0.03;
    const g2 = ctx.createGain();
    g2.gain.value = 0.0095;
    o1.connect(g1).connect(out);
    o2.connect(g2).connect(out);
    const air = noiseSource(true);
    const airLp = filt("lowpass", 900, 0.7);
    const airG = ctx.createGain();
    airG.gain.value = 0.01;
    air.connect(airLp).connect(airG).connect(out);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 3.1;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.0022;
    lfo.connect(lfoG).connect(out.gain);
    out.connect(master);
    o1.start();
    o2.start();
    air.start();
    lfo.start();
    motor = { out, o1, o2 };
  }

  function buildCorona() {
    const out = ctx.createGain();
    out.gain.value = 0;
    const src = noiseSource(true);
    const hp = filt("highpass", 3500, 0.7);
    const lp = filt("lowpass", 12000, 0.7);
    src.connect(hp).connect(lp).connect(out);
    out.connect(master);
    src.start();
    corona = { out };
  }

  function envHit(gainNode, t, peak, attack, decay) {
    const g = gainNode.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak, t + attack);
    g.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  function noiseBurst(
    out,
    t,
    layers,
    peak,
    attack,
    decay,
    dur,
    offset = Math.random() * 1.5,
  ) {
    const n = noiseSource();
    let node = n;
    for (const [type, freq, q] of layers) {
      const f = filt(type, freq, q);
      node.connect(f);
      node = f;
    }
    const g = ctx.createGain();
    node.connect(g).connect(out);
    envHit(g, t, Math.max(peak, 0.0002), attack, decay);
    n.start(t, offset, dur);
  }

  const SWITCH = {
    on: {
      brush: 250,
      snapLo: 3500,
      snapHi: 8500,
      snapBody: 5600,
      snap: 0.5,
      thockLo: 270,
      thockHi: 520,
      warm: 1100,
      thock: 0.95,
      warmLvl: 0.22,
      thockDecay: 0.017,
      rel: -7.5,
    },

    off: {
      brush: 250,
      snapLo: 3900,
      snapHi: 9500,
      snapBody: 6300,
      snap: 0.62,
      thockLo: 300,
      thockHi: 600,
      warm: 1200,
      thock: 0.78,
      warmLvl: 0.28,
      thockDecay: 0.013,
      rel: -6.5,
    },

    ground: {
      brush: 240,
      snapLo: 3500,
      snapHi: 8500,
      snapBody: 5600,
      snap: 0.54,
      thockLo: 255,
      thockHi: 500,
      warm: 1050,
      thock: 1.0,
      warmLvl: 0.23,
      thockDecay: 0.018,
      rel: -7.0,
    },
  };

  function press(kind, pan) {
    if (!ctx) return;
    if (playRefClick(kind, false, pan)) return;
    const c = SWITCH[kind];
    const t = ctx.currentTime + 0.008;
    const out = panner(pan);
    out.connect(master);

    noiseBurst(
      out,
      t - 0.005,
      [
        ["lowpass", c.brush, 0.707],
        ["lowpass", c.brush, 0.707],
        ["highpass", 60, 0.707],
      ],
      0.12,
      0.0025,
      0.005,
      0.012,
    );

    noiseBurst(
      out,
      t,
      [
        ["highpass", c.snapLo, 0.707],
        ["lowpass", c.snapHi, 0.707],
        ["bandpass", c.snapBody, 1.4],
      ],
      c.snap,
      0.00012,
      0.0022,
      0.012,
    );
    noiseBurst(
      out,
      t,
      [
        ["highpass", c.snapLo, 0.707],
        ["lowpass", c.snapHi, 0.707],
      ],
      c.snap * 0.45,
      0.0001,
      0.0012,
      0.008,
    );

    const tt = t + 0.006;
    noiseBurst(
      out,
      tt,
      [
        ["bandpass", c.thockLo, 1.3],
        ["lowpass", c.thockHi, 0.707],
        ["highpass", 120, 0.707],
      ],
      c.thock,
      0.0011,
      c.thockDecay,
      0.055,
    );
    noiseBurst(
      out,
      tt,
      [["bandpass", c.warm, 1.3]],
      c.thock * c.warmLvl,
      0.0006,
      c.thockDecay * 0.6,
      0.04,
    );

    if (kind === "ground") {
      noiseBurst(
        out,
        t - 0.0025,
        [["bandpass", 6300, 1.1]],
        0.18,
        0.00008,
        0.0009,
        0.006,
      );
    }
  }

  function releaseTick(kind, pan) {
    if (!ctx) return;
    if (playRefClick(kind, true, pan)) return;
    const c = SWITCH[kind];
    const t = ctx.currentTime + 0.002;
    const out = panner(pan);
    out.connect(master);
    const lvl = 0.62 * Math.pow(10, c.rel / 20);
    noiseBurst(
      out,
      t,
      [
        ["bandpass", 2300, 0.8],
        ["highpass", 1200, 0.707],
        ["lowpass", 4500, 0.707],
      ],
      lvl,
      0.00025,
      0.005,
      0.028,
    );
    noiseBurst(
      out,
      t,
      [["bandpass", 330, 1.3]],
      lvl * 0.28,
      0.0008,
      0.003,
      0.02,
    );
  }

  function tick(t, amp, pan) {
    const out = panner(pan);
    out.connect(master);
    const n = noiseSource();
    const hp = filt("highpass", 4000);
    const lp = filt("lowpass", 11000);
    const ng = ctx.createGain();
    n.connect(hp).connect(lp).connect(ng).connect(out);
    const dur = 0.0004 + Math.random() * 0.0008;
    envHit(ng, t, amp, 0.00015, dur * 2.2);
    n.start(t, Math.random() * 1.5, 0.012);
  }

  function snap(pan, strength = 1.0, crackleMs = 42) {
    if (!ctx) return;
    const t = ctx.currentTime + 0.001;
    const out = panner(pan);
    out.connect(master);

    const n = noiseSource();
    const hp = filt("highpass", 1800);
    const ng = ctx.createGain();
    n.connect(hp).connect(ng).connect(out);
    envHit(ng, t, 0.95 * strength, 0.00015, 0.0012);
    n.start(t, Math.random() * 1.5, 0.01);

    const cd = crackleMs / 1000;
    let k = 0.0012;
    while (k < cd) {
      const amp =
        (0.12 + Math.random() * 0.42) * Math.exp(-k / (cd * 0.45)) * strength;
      tick(t + k, amp, pan + (Math.random() - 0.5) * 0.1);
      k += 0.0006 + Math.random() * 0.0032;
    }

    noiseBurst(
      out,
      t,
      [
        ["lowpass", 260, 0.707],
        ["lowpass", 260, 0.707],
        ["highpass", 70, 0.707],
      ],
      0.16 * strength,
      0.0006,
      0.022,
      0.06,
    );

    noiseBurst(
      out,
      t,
      [
        ["bandpass", 2400, 0.9],
        ["highpass", 1300, 0.707],
        ["lowpass", 4200, 0.707],
      ],
      0.1 * strength,
      0.0003,
      0.0095,
      0.03,
    );
  }

  function smoothstep(a, b, v) {
    const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }

  function update() {
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    if (motor) {
      const tc = motor.out.gain;
      if (state.chargeOn) {
        tc.setTargetAtTime(1.0, now, 0.8 / 3.2);
        motor.o1.frequency.setTargetAtTime(92, now, 0.2);
        motor.o2.frequency.setTargetAtTime(184, now, 0.2);
      } else {
        tc.setTargetAtTime(0.0, now, 1.4 / 4.0);
        motor.o1.frequency.setTargetAtTime(92 * 0.55, now, 1.4 / 3.0);
        motor.o2.frequency.setTargetAtTime(184 * 0.55, now, 1.4 / 3.0);
      }
    }
    const c = state.charge;
    const gate = smoothstep(0.3, 0.55, c);
    let prox = 0;
    if (state.cursorActive) {
      const d = Math.hypot(state.cursorX - WELL_CX, state.cursorY - WELL_CY);
      prox = smoothstep(0, 1, (330 - d) / (330 - 165));
    }
    const level = gate * (0.55 + 0.45 * c) * (1 + 0.55 * prox);
    if (corona)
      corona.out.gain.setTargetAtTime(0.0065 * level * 1.6, now, 0.05);

    if (nextTick < now) nextTick = now;
    while (nextTick < now + 0.12) {
      nextTick += -Math.log(1 - Math.random()) * 0.045;
      if (level > 0.01 && Math.random() < Math.min(1, level * 1.05)) {
        const amp =
          Math.pow(0.25 + Math.random() * 0.75, 1.6) * level * 0.075 * 1.6;
        tick(nextTick, amp, (Math.random() - 0.5) * 0.7);
      }
    }
  }

  function onDischarge(targetX, targetY, fullGround) {
    if (!ctx) return;
    if (fullGround) {
      snap(0.28, 1.05, 52);
    } else {
      const pan = targetX < WELL_CX ? -0.22 : 0.22;
      snap(pan, 1.0, 40);
    }
  }

  return {
    unlock,
    update,
    onDischarge,

    chargeDown() {
      chargeHeld = true;
      chargeKind = state.chargeOn ? "on" : "off";
      press(chargeKind, -0.15);
    },
    groundDown() {
      groundHeld = true;
      press("ground", 0.15);
    },
    release() {
      if (chargeHeld) {
        chargeHeld = false;
        releaseTick(chargeKind, -0.15);
      }
      if (groundHeld) {
        groundHeld = false;
        releaseTick("ground", 0.15);
      }
    },
    get running() {
      return Boolean(ctx && ctx.state === "running");
    },
    get contextState() {
      return ctx ? ctx.state : "none";
    },
  };
})();

window.__vdgFoley = foley;

const isCaptureMode =
  new URLSearchParams(window.location.search).get("capture") === "1";
if (isCaptureMode) {
  document.body.classList.add("capture-mode");
}

const mainCanvas = document.getElementById("mainCanvas");
const mainCtx = mainCanvas.getContext("2d");
const demoCursorEl = document.getElementById("demoCursor");

const staticCanvas = bakeStaticScene();
const sphereRenderer = createSphereRenderer();
let filaments = createFilaments(7331);

const state = {
  time: 0,
  chargeOn: false,
  charge: 0, // 0..1 electrostatic potential on dome
  ledLevel: 0,
  chargePress: 0,
  groundPress: 0,
  groundFlash: 0,
  dischargeImpulse: 0,
  arc: null,
  arcCounter: 100,
  arcCooldown: 0,
  cursorX: -200,
  cursorY: -200,
  cursorActive: false,
  demoCursor: { x: -200, y: -200, opacity: 0, scale: 1 },
};

function triggerDischarge(targetX, targetY, fullGround = false) {
  if (state.charge < 0.12 && !fullGround) return false;
  state.arcCounter += 17;
  state.arc = createStaticArc(targetX, targetY, state.arcCounter * 97 + 13);
  if (fullGround) {
    state.charge = 0;
    state.groundFlash = 1.0;
  } else {
    state.charge *= 0.11;
  }
  state.dischargeImpulse = 1.0;
  state.arcCooldown = 1.25;
  if (!isCaptureMode && typeof foley !== "undefined")
    foley.onDischarge(targetX, targetY, fullGround);
  return true;
}

function resetSimulation() {
  state.time = 0;
  state.chargeOn = false;
  state.charge = 0;
  state.ledLevel = 0;
  state.chargePress = 0;
  state.groundPress = 0;
  state.groundFlash = 0;
  state.dischargeImpulse = 0;
  state.arc = null;
  state.arcCounter = 100;
  state.arcCooldown = 0;
  state.cursorX = -200;
  state.cursorY = -200;
  state.cursorActive = false;
  state.demoCursor = { x: -200, y: -200, opacity: 0, scale: 1 };

  filaments = createFilaments(7331);

  for (let i = 0; i < 100; i++) {
    stepFilaments(filaments, state, 1 / 60);
  }
}

function stepSim(dt) {
  state.time += dt;

  const targetLed = state.chargeOn ? 1 : 0;
  state.ledLevel += (targetLed - state.ledLevel) * Math.min(1, dt * 14);

  if (state.chargeOn) {
    const rate = state.charge < 0.35 ? 0.36 : 0.3;
    state.charge = Math.min(1.0, state.charge + rate * dt);
  } else {
    state.charge = Math.max(0.0, state.charge - 0.045 * dt);
  }

  state.dischargeImpulse = Math.max(0, state.dischargeImpulse - dt * 2.4);
  state.groundFlash = Math.max(0, state.groundFlash - dt * 3.8);
  state.arcCooldown = Math.max(0, state.arcCooldown - dt);

  if (state.arc) {
    state.arc.age += dt;
    if (state.arc.age >= state.arc.duration) {
      state.arc = null;
    }
  }

  if (
    !isCaptureMode &&
    state.cursorActive &&
    state.charge > 0.72 &&
    state.arcCooldown <= 0
  ) {
    const dist = Math.hypot(state.cursorX - WELL_CX, state.cursorY - WELL_CY);
    if (dist > DOME_R + 4 && dist < DOME_R + 74) {
      triggerDischarge(state.cursorX, state.cursorY, false);
    }
  }

  stepFilaments(filaments, state, dt);
}

function renderFrame(drawCanvasCursor = false) {
  mainCtx.drawImage(staticCanvas, 0, 0);

  const arcFlash = getArcIntensity(state.arc);
  const arcDirX = state.arc ? state.arc.dirX : 0;
  const arcDirY = state.arc ? state.arc.dirY : 0;

  renderArcWellIllumination(mainCtx, state.arc, arcFlash);

  renderFilaments(mainCtx, filaments, state.charge);

  sphereRenderer.render(state.charge, arcFlash, arcDirX, arcDirY);
  mainCtx.drawImage(
    sphereRenderer.canvas,
    WELL_CX - SPHERE_CANVAS_SIZE * 0.5,
    WELL_CY - SPHERE_CANVAS_SIZE * 0.5,
  );

  const pinFlash =
    state.arc &&
    Math.hypot(state.arc.tx - PIN_TIP_X, state.arc.ty - PIN_TIP_Y) < 12
      ? arcFlash
      : 0;
  renderBrassGroundingPin(mainCtx, pinFlash);

  renderStaticArc(mainCtx, state.arc, arcFlash);

  renderControls(mainCtx, state);

  if (drawCanvasCursor) {
    const dc = state.demoCursor;
    drawVectorCursor(mainCtx, dc.x, dc.y, dc.opacity, dc.scale);
  }
}

function hitRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function getCanvasPoint(e) {
  const rect = mainCanvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * SIZE,
    y: ((e.clientY - rect.top) / rect.height) * SIZE,
  };
}

if (!isCaptureMode) {
  mainCanvas.addEventListener("pointermove", (e) => {
    const p = getCanvasPoint(e);
    state.cursorX = p.x;
    state.cursorY = p.y;
    state.cursorActive = true;
    const overBtn =
      hitRect(p.x, p.y, BTN_CHARGE) || hitRect(p.x, p.y, BTN_GROUND);
    mainCanvas.style.cursor = overBtn ? "pointer" : "default";
  });

  mainCanvas.addEventListener("pointerleave", () => {
    state.cursorActive = false;
  });

  mainCanvas.addEventListener("pointerdown", (e) => {
    foley.unlock();
    const p = getCanvasPoint(e);
    if (hitRect(p.x, p.y, BTN_CHARGE)) {
      state.chargePress = 1;
      state.chargeOn = !state.chargeOn;
      foley.chargeDown();
    } else if (hitRect(p.x, p.y, BTN_GROUND)) {
      state.groundPress = 1;
      foley.groundDown();
      triggerDischarge(PIN_TIP_X, PIN_TIP_Y, true);
    }
  });

  window.addEventListener("pointerup", () => {
    state.chargePress = 0;
    state.groundPress = 0;
    foley.release();
  });
  window.addEventListener("pointercancel", () => foley.release());
}

window.__vdgDemo = {
  state,
  reset() {
    resetSimulation();
    renderFrame(false);
  },
  setChargeOn(on) {
    state.chargeOn = Boolean(on);
  },
  triggerCursorArc(tx, ty) {
    triggerDischarge(tx, ty, false);
  },
  triggerGroundArc() {
    triggerDischarge(PIN_TIP_X, PIN_TIP_Y, true);
  },
  setButtonPress(chargePress, groundPress) {
    state.chargePress = chargePress;
    state.groundPress = groundPress;
  },
  setPointer(x, y, active) {
    state.cursorX = x;
    state.cursorY = y;
    state.cursorActive = Boolean(active);
  },
  setDemoCursor(x, y, opacity, scale = 1.0) {
    state.demoCursor = { x, y, opacity, scale };
    if (demoCursorEl) {
      demoCursorEl.style.opacity = "0";
    }
  },
  stepSimOnly(dt) {
    stepSim(dt);
  },
  grabPngBase64() {
    renderFrame(true);
    return mainCanvas
      .toDataURL("image/png")
      .slice("data:image/png;base64,".length);
  },
};

resetSimulation();
renderFrame(false);

if (!isCaptureMode) {
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepSim(dt);
    renderFrame(false);
    foley.update();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
