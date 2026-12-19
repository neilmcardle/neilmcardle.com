const CANVAS_SIZE = 1080;
const CX = 540;
const CY = 468;

const GLASS_HALF_W = 326;
const GLASS_OUTER_R = 92;
const WALL_T = 13;
const GLASS_INNER_R = GLASS_OUTER_R - WALL_T;
const INNER_HALF_W = 304;
const BRASS_COLLAR_IN = 308;
const BRASS_COLLAR_OUT = 334;
const BRASS_CAP_TIP = 414;
const PIN_TIP_X = 266;
const CONTACT_X = 264;

const BTN_Y = 898;
const BTNS = [
  { id: "tiltL", label: "TILT L", x: 344, y: BTN_Y, w: 164, h: 64, r: 32 },
  { id: "zero", label: "ZERO", x: 540, y: BTN_Y, w: 148, h: 64, r: 32 },
  { id: "tiltR", label: "TILT R", x: 736, y: BTN_Y, w: 164, h: 64, r: 32 },
];
const ROOMY = { readY: 790, readSize: 42, labelSize: 15 };
const COMPACT = { readY: 746, readSize: 68, labelSize: 42 };
const ROOMY_BTNS = BTNS.map((b) => ({ ...b }));
const COMPACT_BTNS = [
  { x: 194, y: 914, w: 316, h: 148, r: 74 },
  { x: 540, y: 914, w: 316, h: 148, r: 74 },
  { x: 886, y: 914, w: 316, h: 148, r: 74 },
];
let panel = ROOMY;

const MAX_TILT_DEG = 22.5;
const DEG2RAD = Math.PI / 180;

function makeRng(seed = 133705) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function smootherstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

class MercuryWebGL {
  constructor() {
    this.w = 720;
    this.h = 240;
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.gl = this.canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    this.ok = false;
    if (this.gl) {
      this._init();
    }
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("Mercury shader error:", gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  _init() {
    const gl = this.gl;
    const vsSrc = `#version 300 es
      in vec2 aPos;
      out vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fsSrc = `#version 300 es
      precision highp float;
      in vec2 vUv;
      out vec4 outColor;

      uniform vec2 uSpan;          // half-width, half-height in capsule-local px (324, 96)
      uniform float uInnerHalfW;   // 304
      uniform float uInnerR;       // 79
      uniform float uTilt;         // radians
      uniform float uContactL;     // 0..1
      uniform float uContactR;     // 0..1
      uniform float uTubeLit;      // 0..1 whole-tube illumination
      uniform float uTubeSurge;    // 0..1 brief ignition spark surge
      uniform float uTime;
      uniform float uVelNorm;      // -1..1
      uniform vec4 uSlugBounds;    // (leftEdge, rightEdge, baseThickness, 0)
      uniform float uWaveH[9];     // 9 smooth surface wave heights along slug
      uniform vec4 uDrops[4];      // (x, y, r, active)
      uniform int uMode;           // 0 final chrome | 1 SDF fluid field | 2 matte clay | 3 neutral chrome (no brass/yellow bounce)

      float smin(float a, float b, float k) {
        float h = max(k - abs(a - b), 0.0) / k;
        return min(a, b) - h * h * h * k * (1.0 / 6.0);
      }

      // Smooth Catmull-Rom / cubic interpolation of the 9 wave heights -> ZERO scallops!
      float sampleWave(float u) {
        float f = clamp(u, 0.0, 1.0) * 8.0;
        int i1 = int(floor(f));
        int i0 = max(i1 - 1, 0);
        int i2 = min(i1 + 1, 8);
        int i3 = min(i1 + 2, 8);
        float t = f - float(i1);
        float t2 = t * t;
        float t3 = t2 * t;
        float p0 = uWaveH[i0];
        float p1 = uWaveH[i1];
        float p2 = uWaveH[i2];
        float p3 = uWaveH[i3];
        return 0.5 * (
          (2.0 * p1) +
          (-p0 + p2) * t +
          (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 +
          (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
        );
      }

      // Signed distance of rounded inner glass tube cavity (negative inside tube)
      float sdTube(vec2 p) {
        float straightHalf = uInnerHalfW - uInnerR;
        vec2 q = vec2(max(abs(p.x) - straightHalf, 0.0), p.y);
        return length(q) - uInnerR;
      }

      // Unconfined slug + satellite droplets (true distance field outside the fluid)
      float sdSlug(vec2 p);
      float sdFluidRaw(vec2 p) {
        float d = sdSlug(p);
        for (int j = 0; j < 4; j++) {
          vec4 dr = uDrops[j];
          if (dr.w > 0.01) {
            float dj = length(p - dr.xy) - dr.z * dr.w;
            d = smin(d, dj, 18.0);
          }
        }
        return d;
      }

      // 100% seamless, silky-smooth liquid mercury slug SDF (zero discrete-node bumps!)
      float sdSlug(vec2 p) {
        float xL = uSlugBounds.x;
        float xR = uSlugBounds.y;
        float span = max(xR - xL, 40.0);
        float u = clamp((p.x - xL) / span, 0.0, 1.0);

        // Smooth undulating free-surface height from coupled shallow-water wave
        float w = sampleWave(u);
        // Meniscus taper at the two ends of the heavy mercury slug (thick bulbous mercury bead)
        float endDist = min(u, 1.0 - u) * span;
        float endRound = 1.0 - exp(-endDist / 26.0);
        float topY = (uInnerR - uSlugBounds.z) - w * 0.92 + (1.0 - endRound) * 14.0;
        topY = clamp(topY, -uInnerR + 6.0, uInnerR - 18.0);

        // Rounded box-like smooth SDF for the continuous liquid-metal body
        float midY = 0.5 * (topY + uInnerR + 4.0);
        float halfH = max(0.5 * (uInnerR + 4.0 - topY), 12.0);
        float midX = 0.5 * (xL + xR);
        float halfW = 0.5 * span;
        float cornerR = min(min(halfH * 0.88, halfW * 0.45), 34.0);

        vec2 q = abs(p - vec2(midX, midY)) - vec2(halfW - cornerR, halfH - cornerR);
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - cornerR;
      }

      float sdMercury(vec2 p) {
        float d = sdSlug(p);
        // 4 dynamic satellite mercury droplets with glossy viscous chrome necking!
        for (int j = 0; j < 4; j++) {
          vec4 dr = uDrops[j];
          if (dr.w > 0.01) {
            float dj = length(p - dr.xy) - dr.z * dr.w;
            d = smin(d, dj, 18.0);
          }
        }
        // Smoothly confine inside the inner glass tube wall (heavy meniscus against borosilicate glass)
        float dt = sdTube(p);
        return -smin(-d, -dt, 8.0);
      }

      // Studio HDRI environment map for hyper-reflective liquid chrome
      vec3 sampleStudioEnv(vec3 R, vec2 p) {
        // Rotate reflection direction by -uTilt so studio softbox stays anchored to room ceiling
        float c = cos(-uTilt);
        float s = sin(-uTilt);
        vec2 rxy = vec2(R.x * c - R.y * s, R.x * s + R.y * c);
        vec3 rw = normalize(vec3(rxy.x, rxy.y, R.z));

        float y = rw.y;

        // Crisp dark studio horizon band (unmistakable heavy liquid chrome contrast)
        vec3 col = vec3(0.07, 0.08, 0.10);

        // Upper cool-white studio cove
        float upper = smoothstep(-0.02, -0.32, y);
        col = mix(col, vec3(0.86, 0.88, 0.91), upper);

        // Overhead linear studio softbox (blazing clean white strip)
        float softbox = smoothstep(-0.30, -0.56, y) * smoothstep(0.98, 0.30, abs(rw.x));
        col = mix(col, vec3(1.00, 1.00, 0.99), softbox);

        // Secondary sharp studio rim highlight
        float rimStrip = exp(-pow((y + 0.20) * 15.0, 2.0)) * 0.45;
        col += vec3(0.96, 0.98, 1.0) * rimStrip;

        // Lower studio table bounce (warm #E6E6E3 floor)
        float lower = smoothstep(0.08, 0.38, y);
        col = mix(col, vec3(0.76, 0.76, 0.74), lower);

        // Deep charcoal floor-edge reflection band right at the horizon
        float darkBand = exp(-pow((y - 0.02) * 12.0, 2.0));
        col = mix(col, vec3(0.035, 0.04, 0.05), darkBand * 0.90);

        // Subtle studio side-pillar reflections
        float pillar = exp(-pow((rw.x - 0.62) * 8.0, 2.0)) + exp(-pow((rw.x + 0.62) * 8.0, 2.0));
        col = mix(col, vec3(0.15, 0.16, 0.18), pillar * 0.30 * (1.0 - softbox));

        // Warm solid-brass end-cap bounce reflections near left/right ends
        float nearR = smoothstep(145.0, 295.0, p.x) * smoothstep(-0.15, 0.60, R.x);
        float nearL = smoothstep(-145.0, -295.0, p.x) * smoothstep(-0.15, 0.60, -R.x);
        vec3 brassCol = vec3(0.88, 0.72, 0.33);
        col = mix(col, brassCol, clamp((nearR + nearL) * 0.52, 0.0, 0.58));

        // Whole-tube warm duck-beak yellow (#E5BB35) internal bounce across curved liquid chrome
        // Preserves high-contrast dark horizon & blazing overhead studio softbox!
        float sideBounce = smoothstep(0.08, 0.78, abs(R.x)) * 0.48 + smoothstep(-0.06, 0.58, R.y) * 0.58;
        float topWrap = smoothstep(-0.12, -0.58, R.y) * 0.28;
        vec3 tubeGold = vec3(0.98, 0.80, 0.26);
        vec3 tubeCore = vec3(1.00, 0.96, 0.78);
        col = mix(col, tubeGold, clamp(uTubeLit * (sideBounce * 0.58 + topWrap * 0.35), 0.0, 0.56));

        // Hot bridged-pin contact glint across wet chrome when triggered!
        float glintR = uContactR * smoothstep(85.0, 295.0, p.x) * (0.35 + 0.65 * smoothstep(-0.2, 0.65, R.x));
        float glintL = uContactL * smoothstep(-85.0, -295.0, p.x) * (0.35 + 0.65 * smoothstep(-0.2, 0.65, -R.x));
        col += mix(vec3(0.96, 0.79, 0.24), tubeCore, 0.30 + 0.50 * uTubeSurge) * (glintR + glintL) * (0.72 + 0.38 * uTubeSurge);

        if (uMode == 3) {
          // Neutral studio chrome pass: desaturate brass/gold but retain luminous tube bounce
          col = mix(col, vec3(dot(col, vec3(0.30, 0.56, 0.14))), 0.88);
          col += vec3(0.98, 0.95, 0.84) * uTubeLit * sideBounce * 0.24;
        }
        return col;
      }

      void main() {
        vec2 p = vec2((vUv.x * 2.0 - 1.0) * uSpan.x, (vUv.y * 2.0 - 1.0) * uSpan.y);
        p.y = -p.y;

        float d = sdMercury(p);

        if (uMode == 1) {
          // Live SDF fluid field: glowing liquid-chrome metaball silhouette + iso-contours
          float inTube = 1.0 - smoothstep(-1.0, 1.5, sdTube(p));
          d = sdFluidRaw(p);
          float fluid = 1.0 - smoothstep(-0.9, 0.9, d);
          // Outside-fluid field glow falling off with distance from the mercury surface
          float glow = exp(-max(d, 0.0) / 17.0) * (1.0 - fluid);
          // Iso-distance contour lines of the SDF
          float isoOut = 1.0 - smoothstep(0.35, 1.15, abs(fract(d / 13.0 + 0.5) - 0.5) * 13.0);
          // Interior depth bands
          float isoIn = 1.0 - smoothstep(0.35, 1.15, abs(fract(-d / 11.0 + 0.5) - 0.5) * 11.0);
          vec3 col = vec3(0.070, 0.074, 0.084);
          col = mix(col, vec3(0.30, 0.33, 0.38), glow * 0.55);
          col = mix(col, vec3(0.62, 0.66, 0.72), isoOut * (0.18 + 0.55 * glow));
          vec3 body = mix(vec3(0.62, 0.65, 0.70), vec3(0.93, 0.94, 0.96), smoothstep(0.0, 30.0, -d));
          col = mix(col, body, fluid);
          col = mix(col, vec3(0.40, 0.43, 0.48), isoIn * fluid * 0.55);
          // Whole-tube ignition warms SDF field & iso-contours in #E5BB35
          col = mix(col, vec3(0.898, 0.733, 0.208), glow * uTubeLit * 0.52);
          col += vec3(0.96, 0.80, 0.26) * isoOut * uTubeLit * 0.26;
          // Crisp #E5BB35 live surface-wave contour
          float edge = 1.0 - smoothstep(0.7, 2.1, abs(d));
          col = mix(col, mix(vec3(0.898, 0.733, 0.208), vec3(1.0, 0.96, 0.78), uTubeLit * 0.45), edge);
          outColor = vec4(col * inTube, inTube);
          return;
        }

        float alpha = 1.0 - smoothstep(-1.1, 0.85, d);
        if (alpha <= 0.002) {
          outColor = vec4(0.0);
          return;
        }

        // Smooth finite-difference gradient for mirror-like liquid-metal normals
        float eps = 2.0;
        float dx = sdMercury(p + vec2(eps, 0.0)) - sdMercury(p - vec2(eps, 0.0));
        float dy = sdMercury(p + vec2(0.0, eps)) - sdMercury(p - vec2(0.0, eps));
        vec2 grad = vec2(dx, dy);
        float gLen = length(grad);
        // Smoothly taper gradient near sphere centers so satellite droplets are flawless chrome spheres!
        vec2 gDir = grad / sqrt(gLen * gLen + 1.6);

        // Thick, high-surface-tension mercury dome profile
        float depth = clamp(-d / 36.0, 0.0, 1.0);
        float edgeSlope = pow(1.0 - depth, 1.65);
        vec2 nXY = gDir * edgeSlope * 0.90;

        // Smooth cylindrical curvature across the plump mercury body
        nXY.y += ((p.y - 16.0) / uInnerR) * 0.34 * depth;

        // Subtle dynamic velocity shimmer
        float ripple = sin(p.x * 0.045 - uTime * 6.5 * sign(uVelNorm + 0.001)) * abs(uVelNorm) * 0.045 * depth;
        nXY.x += ripple;

        float nLen2 = dot(nXY, nXY);
        float nz = sqrt(max(1.0 - min(nLen2, 0.95), 0.05));
        vec3 N = normalize(vec3(nXY.x, nXY.y, nz));
        vec3 V = vec3(0.0, 0.0, 1.0);
        vec3 R = reflect(-V, N);

        vec3 env = sampleStudioEnv(R, p);

        // Metallic Fresnel
        float ndv = max(N.z, 0.0);
        float fresnel = pow(1.0 - ndv, 3.0);
        vec3 chrome = env * mix(vec3(0.95, 0.96, 0.98), vec3(1.0), fresnel);

        // Razor-sharp overhead studio specular highlight on top meniscus
        vec3 L1 = normalize(vec3(-0.16, -0.78, 0.60));
        vec3 H1 = normalize(L1 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 72.0);
        chrome += vec3(1.0, 1.0, 0.99) * spec1 * 0.58;

        // Crisp silver rim highlight along upper edge
        float edgeRim = smoothstep(0.30, 0.0, ndv) * smoothstep(-0.2, 0.9, -N.y);
        chrome += vec3(0.95, 0.97, 1.0) * edgeRim * 0.25;

        // Crisp warm golden meniscus rim & underside bounce when whole tube is lit
        if (uMode == 0 && uTubeLit > 0.001) {
          float rimLit = pow(1.0 - ndv, 2.1);
          chrome += vec3(1.00, 0.85, 0.32) * rimLit * uTubeLit * 0.46;
          chrome += vec3(1.00, 0.92, 0.58) * smoothstep(28.0, 74.0, p.y) * (0.28 + 0.42 * rimLit) * uTubeLit * 0.28;
        }

        // Subtle dark contact AO along the bottom glass contact line (softened when tube glows from beneath)
        float bottomTouch = smoothstep(46.0, 77.0, p.y) * smoothstep(0.55, 0.0, ndv);
        chrome *= (1.0 - bottomTouch * mix(0.40, 0.18, uTubeLit));

        chrome = clamp(chrome, 0.0, 1.0);

        if (uMode == 2) {
          // Matte white-clay mercury: soft diffuse studio lighting + cavity AO (Blender clay pass)
          vec3 Lc = normalize(vec3(-0.32, -0.70, 0.64));
          float diff = clamp(dot(N, Lc), 0.0, 1.0);
          float ao = 0.55 + 0.45 * smoothstep(0.0, 16.0, -d);
          float rim = pow(1.0 - ndv, 2.2) * 0.10;
          float clay = (0.50 + 0.46 * diff) * ao - rim;
          clay -= bottomTouch * 0.18;
          vec3 clayCol = vec3(0.965, 0.960, 0.948) * clamp(clay, 0.0, 1.0);
          if (uTubeLit > 0.001) {
            clayCol = mix(clayCol, vec3(1.00, 0.88, 0.44), uTubeLit * (0.26 + 0.24 * (1.0 - ndv)));
          }
          outColor = vec4(clayCol * alpha, alpha);
          return;
        }

        outColor = vec4(chrome * alpha, alpha);
      }
    `;

    const vs = this._compile(gl.VERTEX_SHADER, vsSrc);
    const fs = this._compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("Mercury link error:", gl.getProgramInfoLog(prog));
      return;
    }

    this.prog = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.u = {
      uSpan: gl.getUniformLocation(prog, "uSpan"),
      uInnerHalfW: gl.getUniformLocation(prog, "uInnerHalfW"),
      uInnerR: gl.getUniformLocation(prog, "uInnerR"),
      uTilt: gl.getUniformLocation(prog, "uTilt"),
      uContactL: gl.getUniformLocation(prog, "uContactL"),
      uContactR: gl.getUniformLocation(prog, "uContactR"),
      uTubeLit: gl.getUniformLocation(prog, "uTubeLit"),
      uTubeSurge: gl.getUniformLocation(prog, "uTubeSurge"),
      uTime: gl.getUniformLocation(prog, "uTime"),
      uVelNorm: gl.getUniformLocation(prog, "uVelNorm"),
      uSlugBounds: gl.getUniformLocation(prog, "uSlugBounds"),
      uWaveH: gl.getUniformLocation(prog, "uWaveH"),
      uDrops: gl.getUniformLocation(prog, "uDrops"),
      uMode: gl.getUniformLocation(prog, "uMode"),
    };
    this.ok = true;
  }

  render(state, mode = 0) {
    if (!this.ok) return;
    const gl = this.gl;
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);

    gl.uniform2f(this.u.uSpan, 324.0, 96.0);
    gl.uniform1f(this.u.uInnerHalfW, INNER_HALF_W);
    gl.uniform1f(this.u.uInnerR, GLASS_INNER_R);
    gl.uniform1f(this.u.uTilt, state.tiltDeg * DEG2RAD);
    gl.uniform1f(this.u.uContactL, state.lampL);
    gl.uniform1f(this.u.uContactR, state.lampR);
    gl.uniform1f(this.u.uTubeLit, state.tubeLit);
    gl.uniform1f(this.u.uTubeSurge, state.tubeSurge);
    gl.uniform1f(this.u.uTime, state.time);
    gl.uniform1f(this.u.uVelNorm, clamp(state.slugV / 750.0, -1, 1));

    gl.uniform4f(
      this.u.uSlugBounds,
      state.leftEdge,
      state.rightEdge,
      88.0,
      0.0,
    );
    gl.uniform1fv(this.u.uWaveH, state.waveH);
    gl.uniform1i(this.u.uMode, mode | 0);

    const dropData = new Float32Array(4 * 4);
    for (let j = 0; j < 4; j++) {
      const dr = state.drops[j];
      dropData[j * 4 + 0] = dr.x;
      dropData[j * 4 + 1] = dr.y;
      dropData[j * 4 + 2] = dr.r;
      dropData[j * 4 + 3] = dr.active ? dr.scale : 0.0;
    }
    gl.uniform4fv(this.u.uDrops, dropData);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

class LiveFoley {
  constructor() {
    this.ctx = null;
    this.clicks = {};
    this.noiseBuf = null;
    this.humGain = null;
    this.dripCooldown = 0;
    this.loading = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this._setupContinuous();
    this._loadClicks();
  }

  _setupContinuous() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;

    const humG = ctx.createGain();
    humG.gain.value = 0.0;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 340;
    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.value = 120;
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = 240;
    const g2 = ctx.createGain();
    g2.gain.value = 0.32;
    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    lp.connect(humG);
    humG.connect(ctx.destination);
    osc1.start();
    osc2.start();
    this.humGain = humG;
  }

  async _loadClicks() {
    if (this.loading || !this.ctx) return;
    this.loading = true;
    const keys = ["p2", "p3", "p4", "r1", "r3", "r4"];
    await Promise.all(
      keys.map(async (k) => {
        try {
          const res = await fetch(`./neil-click-${k}.wav`);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          this.clicks[k] = await this.ctx.decodeAudioData(arr);
        } catch (_) {}
      }),
    );
  }

  playClick(btnId, isRelease) {
    this.ensure();
    if (!this.ctx) return;
    const map = {
      tiltL: isRelease ? ["r1", 0.985, 0.24] : ["p2", 1.018, 0.4],
      zero: isRelease ? ["r4", 1.0, 0.24] : ["p4", 0.976, 0.42],
      tiltR: isRelease ? ["r3", 1.012, 0.24] : ["p3", 1.0, 0.4],
    };
    const [k, rate, gain] = map[btnId] || map.zero;
    const buf = this.clicks[k];
    if (buf) {
      const s = this.ctx.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = gain;
      s.connect(g);
      g.connect(this.ctx.destination);
      s.start();
    }
  }

  updateTubeHum(tubeLit) {
    if (!this.ctx || !this.humGain) return;
    const t = this.ctx.currentTime;
    this.humGain.gain.setTargetAtTime(clamp(tubeLit, 0, 1) * 0.014, t, 0.035);
  }

  playDropletPlink(isCoalesce = true, strength = 0.65, pan = 0) {
    this.ensure();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const str = clamp(strength, 0.2, 1.0);
    const dur = isCoalesce
      ? 0.02 + Math.random() * 0.014
      : 0.014 + Math.random() * 0.009;
    const f0 = isCoalesce
      ? 520 + Math.random() * 240
      : 720 + Math.random() * 240;
    const f1 = f0 * (2.35 + Math.random() * 0.85);

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const out = panner || ctx.destination;
    if (panner) {
      panner.pan.value = clamp(pan, -0.58, 0.58);
      panner.connect(ctx.destination);
    }

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.min(f1, 3100), now + dur);

    const g = ctx.createGain();
    const peak = (isCoalesce ? 0.16 : 0.1) * (0.55 + 0.45 * str);
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.0012);
    g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.005);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(f0 * 1.94, now);
    osc2.frequency.exponentialRampToValueAtTime(
      Math.min(f1 * 1.94, 5200),
      now + dur * 0.72,
    );
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0004, now);
    g2.gain.linearRampToValueAtTime(peak * 0.22, now + 0.0009);
    g2.gain.exponentialRampToValueAtTime(0.0004, now + dur * 0.72);
    osc2.connect(g2);
    g2.connect(out);
    osc2.start(now);
    osc2.stop(now + dur * 0.75);
  }

  updateMovementDrips(speedNorm, slugX, dt) {
    this.dripCooldown = Math.max(0, this.dripCooldown - dt);
    if (!this.ctx || speedNorm < 0.18 || this.dripCooldown > 0) return;
    const pan = clamp(slugX / 304, -0.55, 0.55);
    this.playDropletPlink(Math.random() < 0.65, 0.35 + speedNorm * 0.55, pan);
    this.dripCooldown =
      lerp(0.145, 0.058, clamp(speedNorm, 0, 1)) * (0.75 + Math.random() * 0.5);
  }

  playRelay(isOn, pan = 0) {
    this.ensure();
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = isOn ? 5200 : 3400;
    bp.Q.value = 2.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(isOn ? 0.24 : 0.13, now + 0.0004);
    g.gain.exponentialRampToValueAtTime(0.0006, now + (isOn ? 0.007 : 0.006));
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    n.connect(bp);
    bp.connect(g);
    if (panner) {
      panner.pan.value = clamp(pan, -0.5, 0.5);
      g.connect(panner);
      panner.connect(ctx.destination);
    } else g.connect(ctx.destination);
    n.start(now);
    n.stop(now + 0.015);
  }

  playSlam(intensity) {
    this.ensure();
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const str = clamp(intensity, 0.25, 1.0);

    const n1 = ctx.createBufferSource();
    n1.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(190, now);
    lp.frequency.exponentialRampToValueAtTime(68, now + 0.055);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.65 * str, now + 0.002);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    n1.connect(lp);
    lp.connect(g1);
    g1.connect(ctx.destination);
    n1.start(now);
    n1.stop(now + 0.09);

    const n2 = ctx.createBufferSource();
    n2.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 4600;
    bp.Q.value = 2.4;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(0.36 * str, now + 0.0008);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    n2.connect(bp);
    bp.connect(g2);
    g2.connect(ctx.destination);
    n2.start(now);
    n2.stop(now + 0.03);
  }

  playCoalesce(strength = 0.5, x = 0) {
    this.playDropletPlink(true, strength, clamp(x / 304, -0.55, 0.55));
  }

  playCenterLock() {
    this.ensure();
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 3200;
    bp.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.0007);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.011);
    n.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    n.start(now);
    n.stop(now + 0.016);
  }
}

const isCapture =
  new URLSearchParams(window.location.search).get("capture") === "1";
if (isCapture) document.body.classList.add("capture-mode");

const mainCanvas = document.getElementById("mainCanvas");
const ctx = mainCanvas.getContext("2d");
const mercGL = new MercuryWebGL();
const foley = new LiveFoley();

let rng = makeRng(20261218);

const bgCanvas = document.createElement("canvas");
bgCanvas.width = CANVAS_SIZE;
bgCanvas.height = CANVAS_SIZE;
(function buildBg() {
  const b = bgCanvas.getContext("2d");
  b.fillStyle = "#E6E6E3";
  b.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  const rg = b.createRadialGradient(540, 440, 40, 540, 520, 720);
  rg.addColorStop(0, "rgba(255, 255, 255, 0.34)");
  rg.addColorStop(0.55, "rgba(255, 255, 255, 0.05)");
  rg.addColorStop(1, "rgba(0, 0, 0, 0.055)");
  b.fillStyle = rg;
  b.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  b.fillStyle = "rgba(24, 25, 28, 0.145)";
  const step = 24;
  for (let y = 12; y < CANVAS_SIZE; y += step) {
    for (let x = 12; x < CANVAS_SIZE; x += step) {
      b.beginPath();
      b.arc(x, y, 1.05, 0, Math.PI * 2);
      b.fill();
    }
  }
})();

function createInitialState() {
  rng = makeRng(20261218);
  const nodes = [];
  for (let i = 0; i < 9; i++) {
    nodes.push({ x: (i - 4) * 28, y: 24, rx: 36, ry: 46 });
  }
  const drops = [];
  for (let j = 0; j < 4; j++) {
    drops.push({
      x: 0,
      y: 24,
      vx: 0,
      vy: 0,
      r: 14,
      scale: 0,
      active: false,
      age: 0,
    });
  }
  return {
    time: 0,
    tiltDeg: 0,
    targetTiltDeg: 0,
    tiltVel: 0,

    slugX: 0,
    slugV: 0,
    slugHalfSpan: 130, // generous sculptural chrome volume!
    slugStretch: 0,
    leftEdge: -130,
    rightEdge: 130,

    waveH: new Float32Array(9),
    waveV: new Float32Array(9),
    nodes,
    drops,

    recoilX: 0,
    recoilV: 0,
    recoilY: 0,
    recoilVY: 0,

    contactL: false,
    contactR: false,
    lampL: 0,
    lampR: 0,
    tubeLit: 0,
    tubeSurge: 0,
    litSide: 0,
    lampCenter: 1,
    centerLocked: true,
    slamCooldownL: 0,
    slamCooldownR: 0,
    dropCooldown: 0,

    btnPress: { tiltL: 0, zero: 0, tiltR: 0 },

    camZoom: 1.0,
    camX: 540,
    camY: 540,

    cursor: { x: -100, y: -100, opacity: 0, scale: 1.0, grabbing: false },

    events: [],
  };
}

let bdHideEtchedText = false;
let state = createInitialState();

function spawnDroplet(x, y, vx, vy, r) {
  let slot = state.drops.find((d) => !d.active);
  if (!slot) return false;
  slot.active = true;
  slot.x = clamp(x, -INNER_HALF_W + r + 4, INNER_HALF_W - r - 4);
  slot.y = clamp(y, -GLASS_INNER_R + r + 4, GLASS_INNER_R - r - 4);
  slot.vx = vx;
  slot.vy = vy;
  slot.r = r;
  slot.scale = 0.35;
  slot.age = 0;
  state.events.push({ type: "droplet_pinch", x: slot.x, r });
  if (!isCapture)
    foley.playDropletPlink(false, 0.55, clamp(slot.x / 304, -0.55, 0.55));
  return true;
}

function stepPhysics(dt) {
  state.events = [];
  state.time += dt;

  const tiltDiff = state.targetTiltDeg - state.tiltDeg;
  const tiltK = 32.0;
  const tiltDamp = 9.2;
  state.tiltVel += (tiltDiff * tiltK - state.tiltVel * tiltDamp) * dt;
  state.tiltDeg = clamp(
    state.tiltDeg + state.tiltVel * dt,
    -MAX_TILT_DEG,
    MAX_TILT_DEG,
  );

  const tiltRad = state.tiltDeg * DEG2RAD;
  const G_MERC = 2500.0;
  const prevV = state.slugV;

  const centerArch = -4.2 * state.slugX * Math.cos(tiltRad);
  const accel = G_MERC * Math.sin(tiltRad) + centerArch - state.slugV * 1.24;
  state.slugV += accel * dt;
  state.slugX += state.slugV * dt;

  const targetStretch = clamp(Math.abs(state.slugV) * 0.055, 0, 34);
  state.slugStretch = lerp(
    state.slugStretch,
    targetStretch,
    1 - Math.exp(-10 * dt),
  );

  const halfSpan = state.slugHalfSpan + state.slugStretch * 0.55;
  const maxSlugX = INNER_HALF_W - halfSpan + 18;

  state.slamCooldownL = Math.max(0, state.slamCooldownL - dt);
  state.slamCooldownR = Math.max(0, state.slamCooldownR - dt);
  state.dropCooldown = Math.max(0, state.dropCooldown - dt);

  if (
    state.dropCooldown <= 0 &&
    Math.abs(state.slugV) > 215 &&
    Math.abs(state.slugX) < maxSlugX - 18
  ) {
    const dir = Math.sign(state.slugV);
    const tailX = state.slugX - dir * (halfSpan + 10);

    const spawned = spawnDroplet(
      tailX,
      12 - rng() * 18,
      state.slugV * (0.28 + rng() * 0.14),
      -145 - rng() * 80,
      14.5 + rng() * 5.5,
    );
    if (spawned) {
      state.dropCooldown = 0.2;
    }
  }

  if (state.slugX > maxSlugX) {
    const impactSpeed = Math.max(0, state.slugV);
    state.slugX = maxSlugX;
    state.slugV = -impactSpeed * 0.26;

    if (impactSpeed > 155 && state.slamCooldownR <= 0) {
      const intensity = clamp((impactSpeed - 120) / 560, 0.28, 1.0);
      state.slamCooldownR = 0.38;

      state.waveV[8] += 880 * intensity;
      state.waveV[7] += 620 * intensity;
      state.waveV[6] += 320 * intensity;
      state.waveV[5] -= 180 * intensity;

      state.recoilV += 165 * intensity;
      state.recoilVY -= 42 * intensity;

      spawnDroplet(
        INNER_HALF_W - 26,
        -34,
        -360 * intensity - rng() * 110,
        -210 * intensity - rng() * 65,
        16.5 + rng() * 4.5,
      );
      spawnDroplet(
        INNER_HALF_W - 52,
        -20,
        -240 * intensity - rng() * 80,
        -165 * intensity - rng() * 50,
        13.0 + rng() * 3.5,
      );

      state.events.push({ type: "slam_right", intensity, speed: impactSpeed });
      if (!isCapture) foley.playSlam(intensity);
    }
  } else if (state.slugX < -maxSlugX) {
    const impactSpeed = Math.max(0, -state.slugV);
    state.slugX = -maxSlugX;
    state.slugV = impactSpeed * 0.26;

    if (impactSpeed > 155 && state.slamCooldownL <= 0) {
      const intensity = clamp((impactSpeed - 120) / 560, 0.28, 1.0);
      state.slamCooldownL = 0.38;

      state.waveV[0] += 880 * intensity;
      state.waveV[1] += 620 * intensity;
      state.waveV[2] += 320 * intensity;
      state.waveV[3] -= 180 * intensity;

      state.recoilV -= 165 * intensity;
      state.recoilVY -= 42 * intensity;

      spawnDroplet(
        -INNER_HALF_W + 26,
        -34,
        360 * intensity + rng() * 110,
        -210 * intensity - rng() * 65,
        16.5 + rng() * 4.5,
      );
      spawnDroplet(
        -INNER_HALF_W + 52,
        -20,
        240 * intensity + rng() * 80,
        -165 * intensity - rng() * 50,
        13.0 + rng() * 3.5,
      );

      state.events.push({ type: "slam_left", intensity, speed: impactSpeed });
      if (!isCapture) foley.playSlam(intensity);
    }
  }

  const sloshForce = clamp(
    ((state.slugV - prevV) / Math.max(dt, 1e-4)) * 0.015,
    -240,
    240,
  );
  const nextH = new Float32Array(9);
  for (let i = 0; i < 9; i++) {
    const hL = i > 0 ? state.waveH[i - 1] : state.waveH[i];
    const hR = i < 8 ? state.waveH[i + 1] : state.waveH[i];
    const lap = hL + hR - 2 * state.waveH[i];
    const tiltBias = ((i - 4) / 4) * Math.sin(tiltRad) * 28.0;
    const accelBias = -((i - 4) / 4) * sloshForce * 0.16;
    const force =
      lap * 118.0 -
      (state.waveH[i] - tiltBias) * 34.0 +
      accelBias -
      state.waveV[i] * 3.85;
    state.waveV[i] += force * dt;
    nextH[i] = clamp(state.waveH[i] + state.waveV[i] * dt, -34, 72);
  }
  state.waveH.set(nextH);

  const leftEdge = clamp(
    state.slugX - halfSpan,
    -INNER_HALF_W + 6,
    INNER_HALF_W - 80,
  );
  const rightEdge = clamp(
    state.slugX + halfSpan,
    -INNER_HALF_W + 80,
    INNER_HALF_W - 6,
  );
  state.leftEdge = leftEdge;
  state.rightEdge = rightEdge;
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    const nx = lerp(leftEdge + 14, rightEdge - 14, u);
    const endFactor = 1.0 - Math.pow(Math.abs(u * 2 - 1), 3.0) * 0.24;
    const splashUp = Math.max(0, state.waveH[i]);
    const dipDown = Math.min(0, state.waveH[i]);

    const ry = clamp(44 * endFactor + splashUp * 0.56 + dipDown * 0.28, 26, 70);
    const ny = GLASS_INNER_R - ry + 2 - splashUp * 0.3;
    const rx = clamp(
      ((rightEdge - leftEdge) / 8) * 1.18 + (1 - endFactor) * 6,
      26,
      56,
    );
    state.nodes[i].x = nx;
    state.nodes[i].y = clamp(
      ny,
      -GLASS_INNER_R + ry * 0.6,
      GLASS_INNER_R - ry * 0.65,
    );
    state.nodes[i].rx = rx;
    state.nodes[i].ry = ry;
  }

  const gravX = 1650 * Math.sin(tiltRad);
  const gravY = 1280 * Math.cos(tiltRad);
  for (let j = 0; j < 4; j++) {
    const dr = state.drops[j];
    if (!dr.active) continue;
    dr.age += dt;
    dr.scale = Math.min(1.0, dr.scale + dt * 5.2);

    dr.vx += (gravX - dr.vx * 0.55) * dt;
    dr.vy += (gravY - dr.vy * 0.45) * dt;
    dr.x += dr.vx * dt;
    dr.y += dr.vy * dt;

    const maxY = GLASS_INNER_R - dr.r - 2;
    if (dr.y > maxY) {
      dr.y = maxY;
      dr.vy = -Math.abs(dr.vy) * 0.36;
      dr.vx *= 0.94;
    } else if (dr.y < -maxY) {
      dr.y = -maxY;
      dr.vy = Math.abs(dr.vy) * 0.38;
    }

    const maxX = INNER_HALF_W - dr.r - 4;
    if (dr.x > maxX) {
      dr.x = maxX;
      dr.vx = -Math.abs(dr.vx) * 0.42;
    } else if (dr.x < -maxX) {
      dr.x = -maxX;
      dr.vx = Math.abs(dr.vx) * 0.42;
    }

    if (dr.age > 0.28) {
      const targetX = clamp(dr.x, leftEdge + 18, rightEdge - 18);
      const dxSlug = targetX - dr.x;
      const distSlug = Math.abs(dxSlug);
      if (distSlug < 95) {
        dr.vx += Math.sign(dxSlug) * 420 * dt;
      }

      if (dr.x > leftEdge + 8 && dr.x < rightEdge - 8 && dr.y > 14) {
        dr.active = false;
        dr.scale = 0;
        const idx = clamp(
          Math.round(
            ((dr.x - leftEdge) / Math.max(rightEdge - leftEdge, 1)) * 8,
          ),
          0,
          8,
        );
        const strength = clamp(
          Math.hypot(dr.vx - state.slugV, dr.vy) / 360,
          0.25,
          1.0,
        );
        state.waveV[idx] += 210 * strength;
        state.events.push({ type: "droplet_coalesce", x: dr.x, strength });
        if (!isCapture) foley.playCoalesce(strength, dr.x);
      }
    }
    if (dr.age > 2.6) {
      dr.active = false;
      dr.scale = 0;
    }
  }

  const recK = 680.0;
  const recD = 22.0;
  state.recoilV += (-state.recoilX * recK - state.recoilV * recD) * dt;
  state.recoilX = clamp(state.recoilX + state.recoilV * dt, -5.5, 5.5);
  state.recoilVY += (-state.recoilY * recK - state.recoilVY * recD) * dt;
  state.recoilY = clamp(state.recoilY + state.recoilVY * dt, -4.0, 4.0);

  const prevL = state.contactL;
  const prevR = state.contactR;
  state.contactL = leftEdge <= -CONTACT_X;
  state.contactR = rightEdge >= CONTACT_X;
  const bridged = state.contactL || state.contactR;

  if (state.contactL && !prevL) {
    state.events.push({ type: "contact_l_on" });
    state.tubeSurge = 1.0;
    state.litSide = -1;
    if (!isCapture) foley.playRelay(true, -0.44);
  } else if (!state.contactL && prevL) {
    state.events.push({ type: "contact_l_off" });
    if (!isCapture && !state.contactR) foley.playRelay(false, -0.44);
  }

  if (state.contactR && !prevR) {
    state.events.push({ type: "contact_r_on" });
    state.tubeSurge = 1.0;
    state.litSide = 1;
    if (!isCapture) foley.playRelay(true, 0.44);
  } else if (!state.contactR && prevR) {
    state.events.push({ type: "contact_r_off" });
    if (!isCapture && !state.contactL) foley.playRelay(false, 0.44);
  }

  if (state.contactL) state.litSide = -1;
  else if (state.contactR) state.litSide = 1;

  state.lampL = lerp(
    state.lampL,
    state.contactL ? 1.0 : 0.0,
    1 - Math.exp(-(state.contactL ? 34 : 11.5) * dt),
  );
  state.lampR = lerp(
    state.lampR,
    state.contactR ? 1.0 : 0.0,
    1 - Math.exp(-(state.contactR ? 34 : 11.5) * dt),
  );
  state.tubeLit = lerp(
    state.tubeLit,
    bridged ? 1.0 : 0.0,
    1 - Math.exp(-(bridged ? 34 : 11.5) * dt),
  );
  state.tubeSurge *= Math.exp(-15.0 * dt);

  const isLevelNow =
    Math.abs(state.tiltDeg) < 0.75 &&
    Math.abs(state.slugX) < 16 &&
    Math.abs(state.slugV) < 42;
  if (isLevelNow && !state.centerLocked) {
    state.centerLocked = true;
    state.events.push({ type: "center_lock" });
    if (!isCapture) foley.playCenterLock();
  } else if (Math.abs(state.tiltDeg) > 1.8 || Math.abs(state.slugX) > 28) {
    state.centerLocked = false;
  }
  state.lampCenter = lerp(
    state.lampCenter,
    state.centerLocked ? 1.0 : 0.0,
    1 - Math.exp(-16 * dt),
  );

  if (!isCapture) {
    foley.updateMovementDrips(Math.abs(state.slugV) / 560, state.slugX, dt);
    foley.updateTubeHum(state.tubeLit);
  }
}

function drawCausticShadow() {
  const rad = state.tiltDeg * DEG2RAD;

  const shY = CY + 148 + Math.abs(Math.sin(rad)) * 18;
  const shX = CX + Math.sin(rad) * 28 + state.recoilX * 0.6;

  ctx.save();
  ctx.translate(shX, shY);
  ctx.rotate(rad * 0.55);

  const lit = state.tubeLit;

  ctx.save();
  ctx.scale(1.0, 0.19);
  const shFade = 1.0 - lit * 0.28;
  const gBase = ctx.createRadialGradient(0, 0, 40, 0, 0, 430);
  gBase.addColorStop(0, `rgba(18, 20, 24, ${(0.22 * shFade).toFixed(3)})`);
  gBase.addColorStop(0.65, `rgba(18, 20, 24, ${(0.12 * shFade).toFixed(3)})`);
  gBase.addColorStop(1, "rgba(18, 20, 24, 0.0)");
  ctx.fillStyle = gBase;
  ctx.beginPath();
  ctx.arc(0, 0, 430, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (lit > 0.005) {
    ctx.save();
    ctx.scale(1.0, 0.28);
    const gBounce = ctx.createRadialGradient(0, 0, 24, 0, 0, 455);
    gBounce.addColorStop(
      0.0,
      `rgba(255, 236, 158, ${(0.42 * lit).toFixed(3)})`,
    );
    gBounce.addColorStop(
      0.45,
      `rgba(229, 187, 53, ${(0.32 * lit).toFixed(3)})`,
    );
    gBounce.addColorStop(
      0.78,
      `rgba(229, 187, 53, ${(0.12 * lit).toFixed(3)})`,
    );
    gBounce.addColorStop(1.0, "rgba(229, 187, 53, 0.0)");
    ctx.fillStyle = gBounce;
    ctx.beginPath();
    ctx.arc(0, 0, 455, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.scale(1.0, 0.115);
  const caustGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 345);
  if (lit > 0.005) {
    caustGrad.addColorStop(
      0.0,
      `rgba(255, 248, 210, ${(0.56 + 0.34 * lit).toFixed(3)})`,
    );
    caustGrad.addColorStop(
      0.48,
      `rgba(239, 202, 82, ${(0.34 + 0.42 * lit).toFixed(3)})`,
    );
    caustGrad.addColorStop(
      0.82,
      `rgba(229, 187, 53, ${(0.1 + 0.24 * lit).toFixed(3)})`,
    );
    caustGrad.addColorStop(1.0, "rgba(229, 187, 53, 0.0)");
  } else {
    caustGrad.addColorStop(0.0, "rgba(255, 255, 255, 0.56)");
    caustGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.34)");
    caustGrad.addColorStop(0.85, "rgba(255, 255, 255, 0.10)");
    caustGrad.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  }
  ctx.fillStyle = caustGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 345, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const mercShX = state.slugX * 0.94;
  const mercShW = (state.slugHalfSpan + state.slugStretch * 0.5) * 1.05;
  ctx.save();
  ctx.translate(mercShX, 2);
  ctx.scale(1.0, 0.24);
  const gMerc = ctx.createRadialGradient(0, 0, 12, 0, 0, mercShW);
  gMerc.addColorStop(0, "rgba(12, 14, 18, 0.36)");
  gMerc.addColorStop(0.62, "rgba(12, 14, 18, 0.18)");
  gMerc.addColorStop(1, "rgba(12, 14, 18, 0.0)");
  ctx.fillStyle = gMerc;
  ctx.beginPath();
  ctx.arc(0, 0, mercShW, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 356, 0);
    ctx.scale(1.0, 0.34);
    const gCap = ctx.createRadialGradient(0, 0, 8, 0, 0, 72);
    gCap.addColorStop(0, "rgba(26, 20, 10, 0.30)");
    gCap.addColorStop(0.6, "rgba(26, 20, 10, 0.12)");
    gCap.addColorStop(1, "rgba(26, 20, 10, 0.0)");
    ctx.fillStyle = gCap;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function traceGlassInnerPath() {
  const r = GLASS_INNER_R;
  const hw = INNER_HALF_W;
  ctx.beginPath();
  ctx.moveTo(-hw + r, -r);
  ctx.lineTo(hw - r, -r);
  ctx.arc(hw - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(-hw + r, r);
  ctx.arc(-hw + r, 0, r, Math.PI / 2, -Math.PI / 2, false);
  ctx.closePath();
}

function drawBackGlass() {
  const hw = GLASS_HALF_W;
  const r = GLASS_OUTER_R;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-hw, -r, hw * 2, r * 2, 22);
  ctx.clip();

  const gGlass = ctx.createLinearGradient(0, -r, 0, r);
  gGlass.addColorStop(0.0, "rgba(255, 255, 255, 0.62)");
  gGlass.addColorStop(0.09, "rgba(222, 229, 232, 0.38)");
  gGlass.addColorStop(0.16, "rgba(246, 248, 248, 0.16)");
  gGlass.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
  gGlass.addColorStop(0.84, "rgba(182, 192, 196, 0.20)");
  gGlass.addColorStop(0.93, "rgba(130, 142, 148, 0.38)");
  gGlass.addColorStop(1.0, "rgba(235, 240, 242, 0.54)");
  ctx.fillStyle = gGlass;
  ctx.fillRect(-hw, -r, hw * 2, r * 2);

  const lit = state.tubeLit;
  const surge = state.tubeSurge;

  if (lit > 0.004) {
    const gWallLit = ctx.createLinearGradient(0, -r, 0, r);
    gWallLit.addColorStop(
      0.0,
      `rgba(255, 240, 178, ${(0.76 * lit).toFixed(3)})`,
    );
    gWallLit.addColorStop(
      0.12,
      `rgba(229, 187, 53, ${(0.72 * lit).toFixed(3)})`,
    );
    gWallLit.addColorStop(
      0.5,
      `rgba(255, 245, 209, ${(0.45 * lit).toFixed(3)})`,
    );
    gWallLit.addColorStop(
      0.88,
      `rgba(229, 187, 53, ${(0.74 * lit).toFixed(3)})`,
    );
    gWallLit.addColorStop(
      1.0,
      `rgba(205, 148, 22, ${(0.78 * lit).toFixed(3)})`,
    );
    ctx.fillStyle = gWallLit;
    ctx.fillRect(-hw, -r, hw * 2, r * 2);

    traceGlassInnerPath();
    const gCore = ctx.createLinearGradient(0, -GLASS_INNER_R, 0, GLASS_INNER_R);
    gCore.addColorStop(0.0, `rgba(204, 142, 16, ${(0.82 * lit).toFixed(3)})`);
    gCore.addColorStop(0.14, `rgba(229, 187, 53, ${(0.92 * lit).toFixed(3)})`);
    gCore.addColorStop(0.36, `rgba(255, 245, 209, ${(0.96 * lit).toFixed(3)})`);
    gCore.addColorStop(0.5, `rgba(255, 251, 232, ${(0.98 * lit).toFixed(3)})`);
    gCore.addColorStop(0.66, `rgba(255, 243, 198, ${(0.94 * lit).toFixed(3)})`);
    gCore.addColorStop(0.88, `rgba(229, 187, 53, ${(0.9 * lit).toFixed(3)})`);
    gCore.addColorStop(1.0, `rgba(192, 132, 14, ${(0.84 * lit).toFixed(3)})`);
    ctx.fillStyle = gCore;
    ctx.fill();

    const originX = (state.litSide || 1) * (INNER_HALF_W - 22);
    const gSurge = ctx.createRadialGradient(originX, 4, 14, originX, 4, 660);
    gSurge.addColorStop(
      0.0,
      `rgba(255, 254, 242, ${((0.68 + 0.3 * surge) * lit).toFixed(3)})`,
    );
    gSurge.addColorStop(
      0.28,
      `rgba(255, 245, 204, ${((0.4 + 0.22 * surge) * lit).toFixed(3)})`,
    );
    gSurge.addColorStop(0.75, `rgba(229, 187, 53, ${(0.18 * lit).toFixed(3)})`);
    gSurge.addColorStop(1.0, "rgba(229, 187, 53, 0.0)");
    ctx.fillStyle = gSurge;
    ctx.fill();
  }

  traceGlassInnerPath();
  const cavK = 1.0 - lit * 0.45;
  const gCav = ctx.createLinearGradient(0, -GLASS_INNER_R, 0, GLASS_INNER_R);
  gCav.addColorStop(0.0, `rgba(28, 34, 38, ${(0.13 * cavK).toFixed(3)})`);
  gCav.addColorStop(0.14, `rgba(28, 34, 38, ${(0.02 * cavK).toFixed(3)})`);
  gCav.addColorStop(0.84, `rgba(28, 34, 38, ${(0.03 * cavK).toFixed(3)})`);
  gCav.addColorStop(1.0, `rgba(28, 34, 38, ${(0.16 * cavK).toFixed(3)})`);
  ctx.fillStyle = gCav;
  ctx.fill();

  ctx.restore();
}

const BRASS_SS = 3;
let brassBuf = null;

function brassHex(h) {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}
const BR_CREAM = brassHex("#FFF7E0");
const BR_GOLD = brassHex("#DFB452");
const BR_GOLD_HI = brassHex("#F1D48A");
const BR_BRONZE_DK = brassHex("#3D2A0C");
const BR_BRONZE = brassHex("#5C4014");
const BR_AMBER = brassHex("#A67D2C");
const BR_DEEP = brassHex("#241804");

function brassMix(out, c, k) {
  out[0] += (c[0] - out[0]) * k;
  out[1] += (c[1] - out[1]) * k;
  out[2] += (c[2] - out[2]) * k;
}
function brassSet(out, c) {
  out[0] = c[0];
  out[1] = c[1];
  out[2] = c[2];
}
const bss = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function brassEnv(rx, sy, rz, out) {
  const up = -sy;
  brassSet(out, BR_GOLD);

  brassMix(out, BR_GOLD_HI, bss(-0.25, 0.18, up) * 0.45);

  brassMix(out, BR_GOLD_HI, bss(0.12, 0.42, up) * 0.8);
  const soft = bss(0.36, 0.72, up) * (1.0 - 0.3 * bss(0.55, 1.0, Math.abs(rx)));
  brassMix(out, BR_CREAM, soft * 0.96);

  const horizon = Math.exp(-Math.pow((up + 0.34) / 0.12, 2));
  brassMix(out, BR_BRONZE, horizon * 0.78);
  brassMix(
    out,
    BR_BRONZE_DK,
    Math.exp(-Math.pow((up + 0.36) / 0.05, 2)) * 0.72,
  );

  brassMix(out, BR_AMBER, bss(-0.46, -0.7, up) * 0.95);
  brassMix(out, BR_GOLD_HI, bss(-0.8, -1.0, up) * 0.35);

  const pillar =
    Math.exp(-Math.pow((rx - 0.66) / 0.1, 2)) +
    Math.exp(-Math.pow((rx + 0.66) / 0.1, 2));
  brassMix(out, BR_BRONZE, pillar * 0.2 * (1 - soft));

  const rimStrip = Math.exp(-Math.pow((up + 0.17) / 0.035, 2));
  out[0] += 48 * rimStrip;
  out[1] += 38 * rimStrip;
  out[2] += 18 * rimStrip;
}

function renderBrassCapBuffer(lamp) {
  const r = GLASS_OUTER_R;
  const x0 = BRASS_COLLAR_IN - 1,
    x1 = BRASS_CAP_TIP + 1;
  const W = Math.ceil((x1 - x0) * BRASS_SS),
    H = Math.ceil((r * 2 + 2) * BRASS_SS);
  if (!brassBuf) brassBuf = document.createElement("canvas");
  if (brassBuf.width !== W || brassBuf.height !== H) {
    brassBuf.width = W;
    brassBuf.height = H;
  }
  const bc = brassBuf.getContext("2d");
  const img = bc.createImageData(W, H);
  const px = img.data;

  const tilt = state.tiltDeg * DEG2RAD;
  const ct = Math.cos(tilt),
    st = Math.sin(tilt);
  const a = BRASS_CAP_TIP - BRASS_COLLAR_OUT;
  const col = [0, 0, 0];
  const slitX = (BRASS_COLLAR_IN + BRASS_COLLAR_OUT) * 0.5;
  const slitHalf = 3.5;

  for (let j = 0; j < H; j++) {
    const y = -r - 1 + (j + 0.5) / BRASS_SS;
    for (let i = 0; i < W; i++) {
      const x = x0 + (i + 0.5) / BRASS_SS;

      let nx, ny, nz;
      if (x < BRASS_COLLAR_OUT) {
        const q = clamp(y / r, -1, 1);
        nx = 0;
        ny = q;
        nz = Math.sqrt(Math.max(0, 1 - q * q));
      } else {
        const u = (x - BRASS_COLLAR_OUT) / a;
        const v = y / r;
        const g = [u / a, v / r, 0];
        let zz = 1 - u * u - v * v;
        const z = Math.sqrt(Math.max(zz, 0.0004));
        let gx = u * (r / a),
          gy = v,
          gz = z;
        const gl = Math.hypot(gx, gy, gz) || 1;
        nx = gx / gl;
        ny = gy / gl;
        nz = gz / gl;
      }

      const d = nz;
      let rx = 2 * d * nx,
        ry = 2 * d * ny,
        rz = 2 * d * nz - 1;

      const srx = rx * ct - ry * st;
      const sry = rx * st + ry * ct;
      brassEnv(srx, sry, rz, col);

      const ring =
        Math.sin(x * 2.35) * 0.5 +
        Math.sin(x * 5.9 + 1.3) * 0.3 +
        Math.sin(x * 11.7 + 0.4) * 0.2;
      const brush = 1.0 + ring * 0.028 * (0.55 + 0.45 * nz);
      col[0] *= brush;
      col[1] *= brush;
      col[2] *= brush;

      const fres = Math.pow(1 - clamp(nz, 0, 1), 3.0);
      col[0] += (255 - col[0]) * fres * 0.42;
      col[1] += (236 - col[1]) * fres * 0.36;
      col[2] += (180 - col[2]) * fres * 0.26;

      const edge =
        bss(0.955, 1.0, Math.abs(y) / r) * (x < BRASS_COLLAR_OUT ? 1 : 1);
      brassMix(col, BR_DEEP, edge * 0.35);

      const ds = x - BRASS_COLLAR_OUT;
      if (ds > -3.2 && ds < 3.4) {
        const groove = Math.exp(-Math.pow((ds + 1.1) / 0.9, 2));
        const ridge = Math.exp(-Math.pow((ds - 1.2) / 0.8, 2));
        brassMix(col, BR_DEEP, groove * 0.62);
        col[0] +=
          (255 - col[0]) * ridge * 0.55 * (0.55 + 0.45 * bss(0.6, -0.6, y / r));
        col[1] +=
          (244 - col[1]) * ridge * 0.5 * (0.55 + 0.45 * bss(0.6, -0.6, y / r));
        col[2] +=
          (200 - col[2]) * ridge * 0.38 * (0.55 + 0.45 * bss(0.6, -0.6, y / r));
      }

      const d2 = x - (BRASS_COLLAR_OUT + 7.0);
      if (Math.abs(d2) < 1.6) {
        brassMix(
          col,
          BR_BRONZE_DK,
          Math.exp(-Math.pow((d2 + 0.4) / 0.45, 2)) * 0.28,
        );
        const hi = Math.exp(-Math.pow((d2 - 0.6) / 0.4, 2)) * 0.22;
        col[0] += (255 - col[0]) * hi;
        col[1] += (245 - col[1]) * hi;
        col[2] += (205 - col[2]) * hi;
      }

      const dl = x - slitX;
      if (Math.abs(dl) < slitHalf + 1.3) {
        if (Math.abs(dl) < slitHalf) {
          const wall = bss(slitHalf - 1.6, slitHalf, Math.abs(dl));
          if (lamp > 0.01) {
            const k = clamp(lamp, 0, 1);
            const base = [229, 187, 53];
            const hot = Math.exp(-Math.pow(dl / 1.4, 2));
            col[0] = base[0] + (255 - base[0]) * hot * 0.8;
            col[1] = base[1] + (252 - base[1]) * hot * 0.8;
            col[2] = base[2] + (232 - base[2]) * hot * 0.8;
            const shade = 0.82 + 0.18 * nz;
            col[0] *= shade;
            col[1] *= shade;
            col[2] *= shade;
            brassMix(col, [120, 88, 12], wall * 0.35);

            if (k < 1) {
              const un = [58, 47, 19];
              brassMix(col, un, 1 - k);
            }
          } else {
            const un = [70, 56, 20];
            brassSet(col, un);
            const shade = 0.55 + 0.45 * nz;
            col[0] *= shade;
            col[1] *= shade;
            col[2] *= shade;
            brassMix(col, BR_DEEP, wall * 0.6);
          }
        } else {
          brassMix(col, BR_DEEP, 0.45);
        }
      }

      const lipL = Math.exp(-Math.pow((dl + slitHalf - 1.9) / 0.55, 2));
      if (Math.abs(dl) >= slitHalf + 1.3 || true) {
        if (dl < -slitHalf && dl > -slitHalf - 2.2) {
          col[0] += (255 - col[0]) * lipL * 0.35;
          col[1] += (240 - col[1]) * lipL * 0.3;
          col[2] += (190 - col[2]) * lipL * 0.2;
        }
      }

      const dg = x - BRASS_COLLAR_IN;
      if (dg < 6.5) {
        const ao = Math.exp(-Math.max(dg, 0) / 2.2);
        brassMix(col, BR_DEEP, ao * 0.55);
      }

      const o = (j * W + i) * 4;
      px[o] = clamp(col[0], 0, 255);
      px[o + 1] = clamp(col[1], 0, 255);
      px[o + 2] = clamp(col[2], 0, 255);
      px[o + 3] = 255;
    }
  }
  bc.putImageData(img, 0, 0);
  return { x0, y0: -r - 1, w: W / BRASS_SS, h: H / BRASS_SS };
}

function drawBrassPins() {
  const tilt = state.tiltDeg * DEG2RAD;

  const upLocalY = -Math.cos(tilt);
  for (const dir of [-1, 1]) {
    const baseX = dir * (INNER_HALF_W + 4);
    const mainTipX = dir * PIN_TIP_X;
    const senseTipX = dir * (PIN_TIP_X + 14);

    const drawPin = (y, r, xa, xb) => {
      const minX = Math.min(xa, xb);
      const w = Math.abs(xb - xa);

      const litSide = upLocalY < 0 ? -1 : 1;
      const g = ctx.createLinearGradient(0, y - r, 0, y + r);
      const stops = [
        [0.0, "#3D2A0C"],
        [0.14, "#8A6522"],
        [0.3, "#FFF3CC"],
        [0.4, "#F1D48A"],
        [0.56, "#DFB452"],
        [0.74, "#7A5A1C"],
        [0.86, "#3D2A0C"],
        [1.0, "#A67D2C"],
      ];
      for (const [t, c] of stops) g.addColorStop(litSide < 0 ? t : 1 - t, c);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(minX, y - r, w, r * 2, r);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(minX, y - r, w, r * 2, r);
      ctx.clip();
      ctx.strokeStyle = "rgba(255, 250, 228, 0.92)";
      ctx.lineWidth = Math.max(1.0, r * 0.26);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(minX + r * 0.9, y + litSide * r * 0.38);
      ctx.lineTo(minX + w - r * 0.6, y + litSide * r * 0.38);
      ctx.stroke();

      const tipX = dir > 0 ? minX + w : minX;
      const tg = ctx.createRadialGradient(
        tipX - dir * r * 0.55,
        y + litSide * r * 0.3,
        0.2,
        tipX - dir * r * 0.55,
        y + litSide * r * 0.3,
        r * 0.9,
      );
      tg.addColorStop(0, "rgba(255, 252, 236, 0.85)");
      tg.addColorStop(1, "rgba(255, 252, 236, 0)");
      ctx.fillStyle = tg;
      ctx.fillRect(minX, y - r, w, r * 2);

      const rootX = dir > 0 ? minX : minX + w;
      const ag = ctx.createLinearGradient(rootX, 0, rootX + dir * 7, 0);
      ag.addColorStop(0, "rgba(30, 20, 4, 0.55)");
      ag.addColorStop(1, "rgba(30, 20, 4, 0)");
      ctx.fillStyle = ag;
      ctx.fillRect(minX, y - r, w, r * 2);
      ctx.restore();

      ctx.strokeStyle = "rgba(36, 24, 4, 0.45)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(minX, y - r, w, r * 2, r);
      ctx.stroke();
    };

    drawPin(-16, 4.5, baseX, senseTipX);
    drawPin(16, 6.2, baseX, mainTipX);

    const lamp = dir === 1 ? state.lampR : state.lampL;
    if (lamp > 0.01) {
      ctx.save();
      traceGlassInnerPath();
      ctx.clip();
      const px = dir * (PIN_TIP_X + 16);
      const gPin = ctx.createRadialGradient(
        px,
        2,
        3,
        px,
        2,
        58 + state.tubeSurge * 18,
      );
      gPin.addColorStop(
        0.0,
        `rgba(255, 255, 245, ${(0.95 * lamp).toFixed(3)})`,
      );
      gPin.addColorStop(
        0.32,
        `rgba(255, 243, 188, ${(0.7 * lamp).toFixed(3)})`,
      );
      gPin.addColorStop(0.7, `rgba(229, 187, 53, ${(0.32 * lamp).toFixed(3)})`);
      gPin.addColorStop(1.0, "rgba(229, 187, 53, 0.0)");
      ctx.fillStyle = gPin;
      ctx.beginPath();
      ctx.arc(px, 2, 76, 0, Math.PI * 2);
      ctx.fill();

      if (state.tubeSurge > 0.05) {
        const s = state.tubeSurge * lamp;
        const sx = dir * (PIN_TIP_X + 10);
        ctx.strokeStyle = `rgba(255, 254, 244, ${(0.95 * s).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(dir * (PIN_TIP_X + 14), -14);
        ctx.lineTo(sx - dir * 5, -2);
        ctx.lineTo(sx + dir * 3, 6);
        ctx.lineTo(dir * PIN_TIP_X, 15);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

const BRASS_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec4 uShape;
uniform float uRadius;
uniform float uTilt;
uniform vec2 uLamps;
out vec4 outColor;

const vec3 CREAM = vec3(255.0, 247.0, 224.0);
const vec3 GOLD = vec3(223.0, 180.0, 82.0);
const vec3 GOLD_HI = vec3(241.0, 212.0, 138.0);
const vec3 BRONZE_DK = vec3(61.0, 42.0, 12.0);
const vec3 BRONZE = vec3(92.0, 64.0, 20.0);
const vec3 AMBER = vec3(166.0, 125.0, 44.0);
const vec3 DEEP = vec3(36.0, 24.0, 4.0);

float ramp(float a, float b, float x) {
  float t = clamp((x - a) / (b - a), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
float bell(float x, float w) {
  float q = x / w;
  return exp(-q * q);
}

vec3 studio(float rx, float sy) {
  float up = -sy;
  vec3 c = GOLD;
  c = mix(c, GOLD_HI, ramp(-0.25, 0.18, up) * 0.45);
  c = mix(c, GOLD_HI, ramp(0.12, 0.42, up) * 0.8);
  float soft = ramp(0.36, 0.72, up) * (1.0 - 0.30 * ramp(0.55, 1.0, abs(rx)));
  c = mix(c, CREAM, soft * 0.96);
  c = mix(c, BRONZE, bell(up + 0.34, 0.12) * 0.78);
  c = mix(c, BRONZE_DK, bell(up + 0.36, 0.05) * 0.72);
  c = mix(c, AMBER, ramp(-0.46, -0.70, up) * 0.95);
  c = mix(c, GOLD_HI, ramp(-0.80, -1.0, up) * 0.35);
  float pillar = bell(rx - 0.66, 0.10) + bell(rx + 0.66, 0.10);
  c = mix(c, BRONZE, pillar * 0.20 * (1.0 - soft));
  return c + vec3(48.0, 38.0, 18.0) * bell(up + 0.17, 0.035);
}

void main() {
  float side = gl_FragCoord.x >= uSize.x ? 1.0 : 0.0;
  float lamp = side > 0.5 ? uLamps.y : uLamps.x;
  float r = uRadius;
  float collarIn = uShape.x;
  float collarOut = uShape.y;
  float tip = uShape.z;
  float ss = uShape.w;
  float x = collarIn - 1.0 + (gl_FragCoord.x - side * uSize.x) / ss;
  float y = -r - 1.0 + (uSize.y - gl_FragCoord.y) / ss;
  float a = tip - collarOut;

  vec3 n;
  if (x < collarOut) {
    float q = clamp(y / r, -1.0, 1.0);
    n = vec3(0.0, q, sqrt(max(0.0, 1.0 - q * q)));
  } else {
    float u = (x - collarOut) / a;
    float v = y / r;
    n = normalize(vec3(u * (r / a), v, sqrt(max(1.0 - u * u - v * v, 0.0004))));
  }
  float rx = 2.0 * n.z * n.x;
  float ry = 2.0 * n.z * n.y;
  float ct = cos(uTilt);
  float st = sin(uTilt);
  vec3 c = studio(rx * ct - ry * st, rx * st + ry * ct);

  float ring = sin(x * 2.35) * 0.5 + sin(x * 5.9 + 1.3) * 0.3 + sin(x * 11.7 + 0.4) * 0.2;
  c *= 1.0 + ring * 0.028 * (0.55 + 0.45 * n.z);

  float graze = 1.0 - clamp(n.z, 0.0, 1.0);
  float fres = graze * graze * graze;
  c += (vec3(255.0, 236.0, 180.0) - c) * fres * vec3(0.42, 0.36, 0.26);
  c = mix(c, DEEP, ramp(0.955, 1.0, abs(y) / r) * 0.35);

  float ds = x - collarOut;
  if (ds > -3.2 && ds < 3.4) {
    c = mix(c, DEEP, bell(ds + 1.1, 0.9) * 0.62);
    float ridge = bell(ds - 1.2, 0.8) * (0.55 + 0.45 * ramp(0.6, -0.6, y / r));
    c += (vec3(255.0, 244.0, 200.0) - c) * ridge * vec3(0.55, 0.50, 0.38);
  }
  float d2 = x - (collarOut + 7.0);
  if (abs(d2) < 1.6) {
    c = mix(c, BRONZE_DK, bell(d2 + 0.4, 0.45) * 0.28);
    c = mix(c, vec3(255.0, 245.0, 205.0), bell(d2 - 0.6, 0.4) * 0.22);
  }

  float slit = 3.5;
  float dl = x - (collarIn + collarOut) * 0.5;
  if (abs(dl) < slit) {
    float wall = ramp(slit - 1.6, slit, abs(dl));
    if (lamp > 0.01) {
      c = mix(vec3(229.0, 187.0, 53.0), vec3(255.0, 252.0, 232.0), bell(dl, 1.4) * 0.8);
      c *= 0.82 + 0.18 * n.z;
      c = mix(c, vec3(120.0, 88.0, 12.0), wall * 0.35);
      c = mix(c, vec3(58.0, 47.0, 19.0), 1.0 - clamp(lamp, 0.0, 1.0));
    } else {
      c = vec3(70.0, 56.0, 20.0) * (0.55 + 0.45 * n.z);
      c = mix(c, DEEP, wall * 0.6);
    }
  } else if (abs(dl) < slit + 1.3) {
    c = mix(c, DEEP, 0.45);
  }
  if (dl < -slit && dl > -slit - 2.2) {
    float lip = bell(dl + slit - 1.9, 0.55);
    c += (vec3(255.0, 240.0, 190.0) - c) * lip * vec3(0.35, 0.30, 0.20);
  }
  float dg = x - collarIn;
  if (dg < 6.5) c = mix(c, DEEP, exp(-max(dg, 0.0) / 2.2) * 0.55);

  outColor = vec4(clamp(c, 0.0, 255.0) / 255.0, 1.0);
}`;

function createBrassPainter() {
  const r = GLASS_OUTER_R;
  const x0 = BRASS_COLLAR_IN - 1;
  const W = Math.ceil((BRASS_CAP_TIP + 1 - x0) * BRASS_SS);
  const H = Math.ceil((r * 2 + 2) * BRASS_SS);
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = H;
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(
    program,
    compile(
      gl.VERTEX_SHADER,
      `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`,
    ),
  );
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, BRASS_FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  gl.viewport(0, 0, W * 2, H);
  const at = (name) => gl.getUniformLocation(program, name);
  gl.uniform2f(at("uSize"), W, H);
  gl.uniform4f(
    at("uShape"),
    BRASS_COLLAR_IN,
    BRASS_COLLAR_OUT,
    BRASS_CAP_TIP,
    BRASS_SS,
  );
  gl.uniform1f(at("uRadius"), r);
  const uTilt = at("uTilt");
  const uLamps = at("uLamps");
  let last = "";
  return {
    paint(dir) {
      if (gl.isContextLost()) return null;
      const key = `${state.tiltDeg.toFixed(3)} ${state.lampL.toFixed(3)} ${state.lampR.toFixed(3)}`;
      if (key !== last) {
        last = key;
        gl.uniform1f(uTilt, state.tiltDeg * DEG2RAD);
        gl.uniform2f(uLamps, state.lampL, state.lampR);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      return {
        source: canvas,
        sx: dir === 1 ? W : 0,
        sw: W,
        sh: H,
        x0,
        y0: -r - 1,
        w: W / BRASS_SS,
        h: H / BRASS_SS,
      };
    },
  };
}

let brassPainter;

function paintBrassCap(dir) {
  if (brassPainter === undefined) brassPainter = createBrassPainter();
  const painted = brassPainter && brassPainter.paint(dir);
  if (painted) return painted;
  const info = renderBrassCapBuffer(dir === 1 ? state.lampR : state.lampL);
  return {
    source: brassBuf,
    sx: 0,
    sw: brassBuf.width,
    sh: brassBuf.height,
    ...info,
  };
}

function drawBrassEndCaps() {
  const r = GLASS_OUTER_R;
  for (const dir of [-1, 1]) {
    const lamp = dir === 1 ? state.lampR : state.lampL;
    const info = paintBrassCap(dir);

    ctx.save();
    if (dir < 0) ctx.scale(-1, 1);

    const capPath = () => {
      ctx.beginPath();
      ctx.moveTo(BRASS_COLLAR_IN, -r);
      ctx.lineTo(BRASS_COLLAR_OUT, -r);
      ctx.bezierCurveTo(
        BRASS_COLLAR_OUT + 54,
        -r,
        BRASS_CAP_TIP,
        -r * 0.54,
        BRASS_CAP_TIP,
        0,
      );
      ctx.bezierCurveTo(
        BRASS_CAP_TIP,
        r * 0.54,
        BRASS_COLLAR_OUT + 54,
        r,
        BRASS_COLLAR_OUT,
        r,
      );
      ctx.lineTo(BRASS_COLLAR_IN, r);
      ctx.closePath();
    };

    ctx.save();
    capPath();
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      info.source,
      info.sx,
      0,
      info.sw,
      info.sh,
      info.x0,
      info.y0,
      info.w,
      info.h,
    );

    if (state.tubeLit > 0.005) {
      const lit = state.tubeLit;
      const gCollar = ctx.createLinearGradient(
        BRASS_COLLAR_IN,
        0,
        BRASS_COLLAR_IN + 34,
        0,
      );
      gCollar.addColorStop(
        0.0,
        `rgba(255, 246, 206, ${(0.68 * lit).toFixed(3)})`,
      );
      gCollar.addColorStop(
        0.32,
        `rgba(229, 187, 53, ${(0.42 * lit).toFixed(3)})`,
      );
      gCollar.addColorStop(1.0, "rgba(229, 187, 53, 0.0)");
      ctx.fillStyle = gCollar;
      ctx.fillRect(BRASS_COLLAR_IN, -r, 34, r * 2);

      ctx.strokeStyle = `rgba(255, 249, 222, ${(0.85 * lit).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(BRASS_COLLAR_IN + 1.0, -r + 3);
      ctx.lineTo(BRASS_COLLAR_IN + 1.0, r - 3);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = "rgba(36, 24, 4, 0.42)";
    ctx.lineWidth = 1.2;
    capPath();
    ctx.stroke();

    ctx.restore();
  }
}

function drawFrontGlassAndEtchings() {
  if (bdHideEtchedText) return drawFrontGlassNoLabels();
  const hw = GLASS_HALF_W;
  const r = GLASS_OUTER_R;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-hw, -r, hw * 2, r * 2, 18);
  ctx.clip();

  const gTopWall = ctx.createLinearGradient(0, -r, 0, -GLASS_INNER_R + 6);
  gTopWall.addColorStop(0.0, "rgba(255, 255, 255, 0.82)");
  gTopWall.addColorStop(0.42, "rgba(220, 228, 232, 0.34)");
  gTopWall.addColorStop(0.76, "rgba(90, 102, 108, 0.22)");
  gTopWall.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = gTopWall;
  ctx.fillRect(-hw, -r, hw * 2, WALL_T + 8);

  const gBotWall = ctx.createLinearGradient(0, GLASS_INNER_R - 6, 0, r);
  gBotWall.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
  gBotWall.addColorStop(0.32, "rgba(65, 76, 82, 0.24)");
  gBotWall.addColorStop(0.7, "rgba(235, 240, 242, 0.56)");
  gBotWall.addColorStop(1.0, "rgba(110, 120, 126, 0.42)");
  ctx.fillStyle = gBotWall;
  ctx.fillRect(-hw, GLASS_INNER_R - 6, hw * 2, WALL_T + 8);

  const specShiftY = clamp(state.tiltDeg * 0.45, -9, 9);
  const gSpec = ctx.createLinearGradient(
    0,
    -r + 14 + specShiftY,
    0,
    -r + 36 + specShiftY,
  );
  gSpec.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
  gSpec.addColorStop(0.35, "rgba(255, 255, 255, 0.68)");
  gSpec.addColorStop(0.65, "rgba(255, 255, 255, 0.44)");
  gSpec.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = gSpec;
  ctx.beginPath();
  ctx.roundRect(-hw + 14, -r + 15 + specShiftY, (hw - 14) * 2, 20, 10);
  ctx.fill();

  ctx.strokeStyle =
    state.tubeLit > 0.005
      ? `rgba(255, 248, 212, ${(0.52 + 0.42 * state.tubeLit).toFixed(3)})`
      : "rgba(255, 255, 255, 0.52)";
  ctx.lineWidth = 2.0 + state.tubeLit * 0.8;
  ctx.beginPath();
  ctx.moveTo(-hw + 18, r - 6.5);
  ctx.lineTo(hw - 18, r - 6.5);
  ctx.stroke();

  if (state.tubeLit > 0.005) {
    const lit = state.tubeLit;

    const gFrontLit = ctx.createLinearGradient(0, -r, 0, r);
    gFrontLit.addColorStop(
      0.0,
      `rgba(255, 244, 192, ${(0.32 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      0.14,
      `rgba(229, 187, 53, ${(0.16 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      0.5,
      `rgba(255, 248, 216, ${(0.06 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      0.86,
      `rgba(229, 187, 53, ${(0.2 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      1.0,
      `rgba(255, 242, 182, ${(0.36 * lit).toFixed(3)})`,
    );
    ctx.fillStyle = gFrontLit;
    ctx.fillRect(-hw, -r, hw * 2, r * 2);

    ctx.strokeStyle = `rgba(255, 250, 224, ${(0.82 * lit).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-hw + 16, -GLASS_INNER_R + 0.5);
    ctx.lineTo(hw - 16, -GLASS_INNER_R + 0.5);
    ctx.moveTo(-hw + 16, GLASS_INNER_R - 0.5);
    ctx.lineTo(hw - 16, GLASS_INNER_R - 0.5);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 246, 200, ${(0.75 * lit).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-hw + 16, -r + 2.2);
    ctx.lineTo(hw - 16, -r + 2.2);
    ctx.stroke();
  }

  const calX = 140;
  for (const dir of [-1, 1]) {
    const x = dir * calX;

    ctx.strokeStyle = "rgba(20, 22, 26, 0.34)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, -GLASS_INNER_R + 4);
    ctx.lineTo(x, GLASS_INNER_R - 4);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + 1.2, -GLASS_INNER_R + 4);
    ctx.lineTo(x + 1.2, GLASS_INNER_R - 4);
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let deg = -20; deg <= 20; deg += 5) {
    const x = (deg / 20) * 232;
    const isMajor = deg % 10 === 0;
    const isZero = deg === 0;
    const tickH = isZero ? 18 : isMajor ? 13 : 7;

    if (isZero && state.lampCenter > 0.05) {
      ctx.strokeStyle = `rgba(229, 187, 53, ${0.35 + state.lampCenter * 0.65})`;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(x, -GLASS_OUTER_R + 4);
      ctx.lineTo(x, -GLASS_OUTER_R + 4 + tickH);
      ctx.moveTo(x, GLASS_OUTER_R - 4);
      ctx.lineTo(x, GLASS_OUTER_R - 4 - 14);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isMajor
        ? "rgba(24, 26, 30, 0.48)"
        : "rgba(24, 26, 30, 0.28)";
      ctx.lineWidth = isMajor ? 1.5 : 1.0;
      ctx.beginPath();
      ctx.moveTo(x, -GLASS_OUTER_R + 14);
      ctx.lineTo(x, -GLASS_OUTER_R + 14 + tickH);
      ctx.stroke();
    }

    if (isMajor) {
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle =
        isZero && state.lampCenter > 0.3 ? "#9E780E" : "rgba(24, 26, 30, 0.56)";
      const lbl = deg === 0 ? "0°" : deg > 0 ? `+${deg}°` : `${deg}°`;
      ctx.fillText(lbl, x, -GLASS_OUTER_R + 34);
    }
  }

  ctx.restore();

  ctx.strokeStyle =
    state.tubeLit > 0.005
      ? `rgba(196, 146, 24, ${(0.3 + 0.45 * state.tubeLit).toFixed(3)})`
      : "rgba(32, 38, 44, 0.24)";
  ctx.lineWidth = 1.4 + state.tubeLit * 0.4;
  ctx.beginPath();
  ctx.moveTo(-BRASS_COLLAR_IN, -r);
  ctx.lineTo(BRASS_COLLAR_IN, -r);
  ctx.moveTo(-BRASS_COLLAR_IN, r);
  ctx.lineTo(BRASS_COLLAR_IN, r);
  ctx.stroke();
}

function drawStudioReadoutAndPills() {
  const { readY, readSize, labelSize } = panel;
  const degStr =
    (state.tiltDeg >= 0.05 ? "+" : state.tiltDeg <= -0.05 ? "" : "") +
    state.tiltDeg.toFixed(1) +
    "°";

  ctx.save();
  ctx.font = `700 ${readSize}px "JetBrains Mono", "Inter", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  try {
    ctx.fontVariantNumeric = "tabular-nums";
  } catch (e) {}
  const tw = ctx.measureText(degStr).width;
  ctx.fillStyle = "#14161A";
  ctx.fillText(degStr, 540, readY);

  ctx.restore();

  for (const b of BTNS) {
    const p = state.btnPress[b.id] || 0;
    const isActive =
      (b.id === "tiltL" && state.targetTiltDeg < -5) ||
      (b.id === "tiltR" && state.targetTiltDeg > 5) ||
      (b.id === "zero" &&
        Math.abs(state.targetTiltDeg) < 1 &&
        state.centerLocked);

    ctx.save();
    const x0 = b.x - b.w / 2;
    const y0 = b.y - b.h / 2;

    ctx.fillStyle = "rgba(20, 22, 26, 0.085)";
    ctx.beginPath();
    ctx.roundRect(x0 - 3, y0 - 2, b.w + 6, b.h + 7, b.r + 3);
    ctx.fill();

    const lift = lerp(3.5, 0.5, p);
    ctx.save();
    ctx.shadowColor = `rgba(16, 18, 22, ${lerp(0.18, 0.08, p)})`;
    ctx.shadowBlur = lerp(10, 3, p);
    ctx.shadowOffsetY = lift + 1.5;

    const capY = y0 + p * 3.0;
    const gCap = ctx.createLinearGradient(0, capY, 0, capY + b.h);
    gCap.addColorStop(0, p > 0.5 ? "#ECECE9" : "#F8F8F6");
    gCap.addColorStop(1, p > 0.5 ? "#DCDCD8" : "#E5E5E1");
    ctx.fillStyle = gCap;
    ctx.beginPath();
    ctx.roundRect(x0, capY, b.w, b.h, b.r);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isActive
      ? "rgba(229, 187, 53, 0.95)"
      : "rgba(20, 22, 26, 0.18)";
    ctx.lineWidth = isActive ? 2.0 : 1.25;
    ctx.beginPath();
    ctx.roundRect(x0, capY, b.w, b.h, b.r);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(x0 + 1.5, capY + 1.2, b.w - 3, b.h - 3, b.r - 1);
    ctx.stroke();

    ctx.font = `700 ${labelSize}px "Inter", sans-serif`;
    ctx.fillStyle = "#16181C";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.label, b.x, capY + b.h / 2 + 0.5);

    ctx.restore();
  }
}

function drawDemoCursor() {
  const cur = state.cursor;
  if (cur.opacity <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(cur.opacity, 0, 1);
  ctx.translate(cur.x, cur.y);
  ctx.scale(cur.scale, cur.scale);

  ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2.5;

  ctx.beginPath();
  ctx.arc(0, 0, cur.grabbing ? 12.0 : 13.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, cur.grabbing ? 9.8 : 11.2, 0, Math.PI * 2);
  ctx.fillStyle = cur.grabbing
    ? "rgba(229, 187, 53, 0.32)"
    : "rgba(255, 255, 255, 0.20)";
  ctx.fill();
  ctx.strokeStyle = "#121316";
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.shadowColor = "transparent";
  ctx.beginPath();
  ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = "#121316";
  ctx.fill();

  ctx.restore();
}

function render() {
  mercGL.render(state);

  ctx.save();
  ctx.fillStyle = "#E6E6E3";
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  ctx.translate(CANVAS_SIZE * 0.5, CANVAS_SIZE * 0.5);
  ctx.scale(state.camZoom, state.camZoom);
  ctx.translate(-state.camX, -state.camY);

  ctx.drawImage(bgCanvas, 0, 0);

  drawCausticShadow();

  ctx.save();
  ctx.translate(CX + state.recoilX, CY + state.recoilY);
  ctx.rotate(state.tiltDeg * DEG2RAD);

  drawBackGlass();
  drawBrassPins();

  if (mercGL.ok) {
    ctx.save();
    traceGlassInnerPath();
    ctx.clip();
    ctx.drawImage(mercGL.canvas, -324, -96, 648, 192);
    ctx.restore();
  }

  drawFrontGlassAndEtchings();
  drawBrassEndCaps();

  ctx.restore();

  drawStudioReadoutAndPills();

  drawDemoCursor();

  ctx.restore();
}

let activeBtn = null;
let draggingCapsule = false;
let dragStartX = 0;
let dragStartTilt = 0;

function toCanvasXY(ev) {
  const rect = mainCanvas.getBoundingClientRect();
  return [
    ((ev.clientX - rect.left) / rect.width) * CANVAS_SIZE,
    ((ev.clientY - rect.top) / rect.height) * CANVAS_SIZE,
  ];
}

function hitBtn(x, y) {
  for (const b of BTNS) {
    if (Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2) return b;
  }
  return null;
}

function fitPanel() {
  const compact = mainCanvas.clientWidth > 0 && mainCanvas.clientWidth < 480;
  panel = compact ? COMPACT : ROOMY;
  (compact ? COMPACT_BTNS : ROOMY_BTNS).forEach((size, i) =>
    Object.assign(BTNS[i], size),
  );
}

if (!isCapture) {
  fitPanel();
  new ResizeObserver(fitPanel).observe(mainCanvas);

  mainCanvas.addEventListener("pointerdown", (ev) => {
    foley.ensure();
    const [x, y] = toCanvasXY(ev);
    const b = hitBtn(x, y);
    if (b) {
      activeBtn = b.id;
      state.btnPress[b.id] = 1;
      foley.playClick(b.id, false);
      if (b.id === "tiltL") state.targetTiltDeg = -21.0;
      else if (b.id === "tiltR") state.targetTiltDeg = 19.0;
      else if (b.id === "zero") state.targetTiltDeg = 0.0;
      mainCanvas.setPointerCapture(ev.pointerId);
      return;
    }

    if (Math.abs(x - CX) <= 430 && Math.abs(y - CY) <= 180) {
      draggingCapsule = true;
      dragStartX = x;
      dragStartTilt = state.targetTiltDeg;
      mainCanvas.setPointerCapture(ev.pointerId);
    }
  });

  mainCanvas.addEventListener("pointermove", (ev) => {
    if (!draggingCapsule) return;
    const [x] = toCanvasXY(ev);
    const dx = x - dragStartX;
    state.targetTiltDeg = clamp(
      dragStartTilt + dx * 0.085,
      -MAX_TILT_DEG,
      MAX_TILT_DEG,
    );
  });

  const endPointer = () => {
    if (activeBtn) {
      state.btnPress[activeBtn] = 0;
      foley.playClick(activeBtn, true);
      activeBtn = null;
    }
    draggingCapsule = false;
  };
  mainCanvas.addEventListener("pointerup", endPointer);
  mainCanvas.addEventListener("pointercancel", endPointer);

  window.addEventListener("keydown", (ev) => {
    if (ev.repeat) return;
    if (ev.key === "ArrowLeft") {
      state.targetTiltDeg = -21.0;
      state.btnPress.tiltL = 1;
      foley.playClick("tiltL", false);
    } else if (ev.key === "ArrowRight") {
      state.targetTiltDeg = 19.0;
      state.btnPress.tiltR = 1;
      foley.playClick("tiltR", false);
    } else if (ev.key === " " || ev.key === "0") {
      state.targetTiltDeg = 0.0;
      state.btnPress.zero = 1;
      foley.playClick("zero", false);
    }
  });
  window.addEventListener("keyup", (ev) => {
    if (ev.key === "ArrowLeft") {
      state.btnPress.tiltL = 0;
      foley.playClick("tiltL", true);
    } else if (ev.key === "ArrowRight") {
      state.btnPress.tiltR = 0;
      foley.playClick("tiltR", true);
    } else if (ev.key === " " || ev.key === "0") {
      state.btnPress.zero = 0;
      foley.playClick("zero", true);
    }
  });

  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    stepPhysics(dt);
    render();
    requestAnimationFrame(loop);
  }
  render();
  requestAnimationFrame(loop);
} else {
  render();
}

window.__mercuryDemo = {
  get state() {
    return state;
  },
  get webglActive() {
    return mercGL.ok;
  },
  reset() {
    state = createInitialState();
    render();
  },
  setTargetTilt(deg) {
    state.targetTiltDeg = clamp(deg, -MAX_TILT_DEG, MAX_TILT_DEG);
  },
  setButtonPress(tiltL, zero, tiltR) {
    state.btnPress.tiltL = tiltL;
    state.btnPress.zero = zero;
    state.btnPress.tiltR = tiltR;
  },
  setCamera(zoom, cx, cy) {
    state.camZoom = zoom;
    state.camX = cx;
    state.camY = cy;
  },
  setDemoCursor(x, y, opacity, scale, grabbing = false) {
    state.cursor.x = x;
    state.cursor.y = y;
    state.cursor.opacity = opacity;
    state.cursor.scale = scale;
    state.cursor.grabbing = grabbing;
  },
  stepFrame(dt) {
    const half = dt * 0.5;
    const allEvents = [];
    stepPhysics(half);
    allEvents.push(...state.events);
    stepPhysics(half);
    allEvents.push(...state.events);
    state.events = allEvents;
    return {
      t: state.time,
      tiltDeg: state.tiltDeg,
      slugX: state.slugX,
      slugV: state.slugV,
      contactL: state.contactL,
      contactR: state.contactR,
      tubeLit: state.tubeLit,
      centerLocked: state.centerLocked,
      activeDrops: state.drops.filter((d) => d.active).length,
      events: allEvents,
    };
  },
  renderAndGrabPngBase64() {
    render();
    return mainCanvas
      .toDataURL("image/png")
      .slice("data:image/png;base64,".length);
  },
  renderBreakdownFrame(prevPass, nextPass, wipeX) {
    renderBreakdownFrame(prevPass, nextPass, wipeX);
    return mainCanvas
      .toDataURL("image/png")
      .slice("data:image/png;base64,".length);
  },
};

function drawFrontGlassNoLabels() {
  const hw = GLASS_HALF_W;
  const r = GLASS_OUTER_R;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-hw, -r, hw * 2, r * 2, 18);
  ctx.clip();
  const gTopWall = ctx.createLinearGradient(0, -r, 0, -GLASS_INNER_R + 6);
  gTopWall.addColorStop(0.0, "rgba(255, 255, 255, 0.82)");
  gTopWall.addColorStop(0.42, "rgba(220, 228, 232, 0.34)");
  gTopWall.addColorStop(0.76, "rgba(90, 102, 108, 0.22)");
  gTopWall.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = gTopWall;
  ctx.fillRect(-hw, -r, hw * 2, WALL_T + 8);
  const gBotWall = ctx.createLinearGradient(0, GLASS_INNER_R - 6, 0, r);
  gBotWall.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
  gBotWall.addColorStop(0.32, "rgba(65, 76, 82, 0.24)");
  gBotWall.addColorStop(0.7, "rgba(235, 240, 242, 0.56)");
  gBotWall.addColorStop(1.0, "rgba(110, 120, 126, 0.42)");
  ctx.fillStyle = gBotWall;
  ctx.fillRect(-hw, GLASS_INNER_R - 6, hw * 2, WALL_T + 8);
  const specShiftY = clamp(state.tiltDeg * 0.45, -9, 9);
  const gSpec = ctx.createLinearGradient(
    0,
    -r + 14 + specShiftY,
    0,
    -r + 36 + specShiftY,
  );
  gSpec.addColorStop(0.0, "rgba(255, 255, 255, 0.0)");
  gSpec.addColorStop(0.35, "rgba(255, 255, 255, 0.68)");
  gSpec.addColorStop(0.65, "rgba(255, 255, 255, 0.44)");
  gSpec.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = gSpec;
  ctx.beginPath();
  ctx.roundRect(-hw + 14, -r + 15 + specShiftY, (hw - 14) * 2, 20, 10);
  ctx.fill();
  ctx.strokeStyle =
    state.tubeLit > 0.005
      ? `rgba(255, 248, 212, ${(0.52 + 0.42 * state.tubeLit).toFixed(3)})`
      : "rgba(255, 255, 255, 0.52)";
  ctx.lineWidth = 2.0 + state.tubeLit * 0.8;
  ctx.beginPath();
  ctx.moveTo(-hw + 18, r - 6.5);
  ctx.lineTo(hw - 18, r - 6.5);
  ctx.stroke();
  if (state.tubeLit > 0.005) {
    const lit = state.tubeLit;
    const gFrontLit = ctx.createLinearGradient(0, -r, 0, r);
    gFrontLit.addColorStop(
      0.0,
      `rgba(255, 244, 192, ${(0.32 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      0.14,
      `rgba(229, 187, 53, ${(0.16 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      0.5,
      `rgba(255, 248, 216, ${(0.06 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      0.86,
      `rgba(229, 187, 53, ${(0.2 * lit).toFixed(3)})`,
    );
    gFrontLit.addColorStop(
      1.0,
      `rgba(255, 242, 182, ${(0.36 * lit).toFixed(3)})`,
    );
    ctx.fillStyle = gFrontLit;
    ctx.fillRect(-hw, -r, hw * 2, r * 2);
    ctx.strokeStyle = `rgba(255, 250, 224, ${(0.82 * lit).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-hw + 16, -GLASS_INNER_R + 0.5);
    ctx.lineTo(hw - 16, -GLASS_INNER_R + 0.5);
    ctx.moveTo(-hw + 16, GLASS_INNER_R - 0.5);
    ctx.lineTo(hw - 16, GLASS_INNER_R - 0.5);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 246, 200, ${(0.75 * lit).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-hw + 16, -r + 2.2);
    ctx.lineTo(hw - 16, -r + 2.2);
    ctx.stroke();
  }
  const calX = 140;
  for (const dir of [-1, 1]) {
    const x = dir * calX;
    ctx.strokeStyle = "rgba(20, 22, 26, 0.34)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, -GLASS_INNER_R + 4);
    ctx.lineTo(x, GLASS_INNER_R - 4);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + 1.2, -GLASS_INNER_R + 4);
    ctx.lineTo(x + 1.2, GLASS_INNER_R - 4);
    ctx.stroke();
  }
  for (let deg = -20; deg <= 20; deg += 5) {
    const x = (deg / 20) * 232;
    const isMajor = deg % 10 === 0;
    const isZero = deg === 0;
    const tickH = isZero ? 18 : isMajor ? 13 : 7;
    if (isZero && state.lampCenter > 0.05) {
      ctx.strokeStyle = `rgba(229, 187, 53, ${0.35 + state.lampCenter * 0.65})`;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(x, -GLASS_OUTER_R + 4);
      ctx.lineTo(x, -GLASS_OUTER_R + 4 + tickH);
      ctx.moveTo(x, GLASS_OUTER_R - 4);
      ctx.lineTo(x, GLASS_OUTER_R - 4 - 14);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isMajor
        ? "rgba(24, 26, 30, 0.48)"
        : "rgba(24, 26, 30, 0.28)";
      ctx.lineWidth = isMajor ? 1.5 : 1.0;
      ctx.beginPath();
      ctx.moveTo(x, -GLASS_OUTER_R + 14);
      ctx.lineTo(x, -GLASS_OUTER_R + 14 + tickH);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(32, 38, 44, 0.24)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-BRASS_COLLAR_IN, -r);
  ctx.lineTo(BRASS_COLLAR_IN, -r);
  ctx.moveTo(-BRASS_COLLAR_IN, r);
  ctx.lineTo(BRASS_COLLAR_IN, r);
  ctx.stroke();
}

const BD_CY = 540;
const BD_GREY = "#9099A3";

function bdCapsuleOuterPath() {
  ctx.beginPath();
  ctx.moveTo(-BRASS_COLLAR_IN, -GLASS_OUTER_R);
  ctx.lineTo(BRASS_COLLAR_IN, -GLASS_OUTER_R);
  ctx.lineTo(BRASS_COLLAR_OUT, -GLASS_OUTER_R);
  ctx.bezierCurveTo(
    BRASS_COLLAR_OUT + 54,
    -GLASS_OUTER_R,
    BRASS_CAP_TIP,
    -GLASS_OUTER_R * 0.54,
    BRASS_CAP_TIP,
    0,
  );
  ctx.bezierCurveTo(
    BRASS_CAP_TIP,
    GLASS_OUTER_R * 0.54,
    BRASS_COLLAR_OUT + 54,
    GLASS_OUTER_R,
    BRASS_COLLAR_OUT,
    GLASS_OUTER_R,
  );
  ctx.lineTo(-BRASS_COLLAR_OUT, GLASS_OUTER_R);
  ctx.bezierCurveTo(
    -BRASS_COLLAR_OUT - 54,
    GLASS_OUTER_R,
    -BRASS_CAP_TIP,
    GLASS_OUTER_R * 0.54,
    -BRASS_CAP_TIP,
    0,
  );
  ctx.bezierCurveTo(
    -BRASS_CAP_TIP,
    -GLASS_OUTER_R * 0.54,
    -BRASS_COLLAR_OUT - 54,
    -GLASS_OUTER_R,
    -BRASS_COLLAR_OUT,
    -GLASS_OUTER_R,
  );
  ctx.closePath();
}

function bdBrassDomePath(dir) {
  ctx.save();
  if (dir < 0) ctx.scale(-1, 1);
  const r = GLASS_OUTER_R;
  ctx.beginPath();
  ctx.moveTo(BRASS_COLLAR_IN, -r);
  ctx.lineTo(BRASS_COLLAR_OUT, -r);
  ctx.bezierCurveTo(
    BRASS_COLLAR_OUT + 54,
    -r,
    BRASS_CAP_TIP,
    -r * 0.54,
    BRASS_CAP_TIP,
    0,
  );
  ctx.bezierCurveTo(
    BRASS_CAP_TIP,
    r * 0.54,
    BRASS_COLLAR_OUT + 54,
    r,
    BRASS_COLLAR_OUT,
    r,
  );
  ctx.lineTo(BRASS_COLLAR_IN, r);
  ctx.closePath();
  ctx.restore();
}

function bdDrawMercuryGL(mode) {
  if (!mercGL.ok) return;
  mercGL.render(state, mode);
  ctx.save();
  traceGlassInnerPath();
  ctx.clip();
  ctx.drawImage(mercGL.canvas, -324, -96, 648, 192);
  ctx.restore();
}

const bdDarkBg = document.createElement("canvas");
bdDarkBg.width = CANVAS_SIZE;
bdDarkBg.height = CANVAS_SIZE;
(function buildDark() {
  const b = bdDarkBg.getContext("2d");
  b.fillStyle = "#121316";
  b.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  const rg = b.createRadialGradient(540, 520, 60, 540, 540, 760);
  rg.addColorStop(0, "rgba(255,255,255,0.035)");
  rg.addColorStop(1, "rgba(0,0,0,0.22)");
  b.fillStyle = rg;
  b.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  b.fillStyle = "rgba(255,255,255,0.075)";
  for (let y = 12; y < CANVAS_SIZE; y += 24)
    for (let x = 12; x < CANVAS_SIZE; x += 24) {
      b.beginPath();
      b.arc(x, y, 1.05, 0, Math.PI * 2);
      b.fill();
    }
})();

const bdClayBg = document.createElement("canvas");
bdClayBg.width = CANVAS_SIZE;
bdClayBg.height = CANVAS_SIZE;
(function buildClayBg() {
  const b = bdClayBg.getContext("2d");
  b.fillStyle = "#E6E6E3";
  b.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  const rg = b.createRadialGradient(540, 470, 40, 540, 540, 760);
  rg.addColorStop(0, "rgba(255,255,255,0.30)");
  rg.addColorStop(0.6, "rgba(255,255,255,0.03)");
  rg.addColorStop(1, "rgba(0,0,0,0.06)");
  b.fillStyle = rg;
  b.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
})();

function bdBeginWorld() {
  ctx.save();
  ctx.translate(CX + state.recoilX, BD_CY + state.recoilY);
  ctx.rotate(state.tiltDeg * DEG2RAD);
}

function bdFloorShadow(dark, clay) {
  const rad = state.tiltDeg * DEG2RAD;
  ctx.save();

  ctx.translate(
    CX + Math.sin(rad) * 28 + state.recoilX * 0.6,
    CY + 148 + Math.abs(Math.sin(rad)) * 18,
  );
  ctx.rotate(rad * 0.55);
  ctx.save();
  ctx.scale(1.0, 0.2);
  const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 430);
  const c = dark ? "0,0,0" : "18,20,24";
  g.addColorStop(0, `rgba(${c},${dark ? 0.55 : clay ? 0.3 : 0.22})`);
  g.addColorStop(0.65, `rgba(${c},${dark ? 0.28 : clay ? 0.15 : 0.12})`);
  g.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 430, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (state.tubeLit > 0.005) {
    const lit = state.tubeLit;
    ctx.save();
    ctx.scale(1.0, 0.24);
    const gb = ctx.createRadialGradient(0, 0, 20, 0, 0, 410);
    gb.addColorStop(
      0.0,
      `rgba(255, 238, 168, ${((dark ? 0.2 : 0.44) * lit).toFixed(3)})`,
    );
    gb.addColorStop(
      0.5,
      `rgba(229, 187, 53, ${((dark ? 0.14 : 0.28) * lit).toFixed(3)})`,
    );
    gb.addColorStop(1.0, "rgba(229, 187, 53, 0)");
    ctx.fillStyle = gb;
    ctx.beginPath();
    ctx.arc(0, 0, 410, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (clay) {
    ctx.save();
    ctx.translate(state.slugX * 0.94, 2);
    ctx.scale(1.0, 0.22);
    const gm = ctx.createRadialGradient(0, 0, 12, 0, 0, 150);
    gm.addColorStop(0, "rgba(12,14,18,0.34)");
    gm.addColorStop(1, "rgba(12,14,18,0)");
    ctx.fillStyle = gm;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function bdWireframe(withField) {
  const lit = state.tubeLit;

  traceGlassInnerPath();
  if (lit > 0.005) {
    const gw = ctx.createLinearGradient(0, -GLASS_INNER_R, 0, GLASS_INNER_R);
    gw.addColorStop(0.0, `rgba(229,187,53,${(0.18 * lit).toFixed(3)})`);
    gw.addColorStop(0.5, `rgba(255,245,209,${(0.24 * lit).toFixed(3)})`);
    gw.addColorStop(1.0, `rgba(229,187,53,${(0.18 * lit).toFixed(3)})`);
    ctx.fillStyle = gw;
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.022)";
  }
  ctx.fill();

  if (withField) {
    bdDrawMercuryGL(1);

    ctx.save();
    traceGlassInnerPath();
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let x = -240; x <= 240; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, -GLASS_INNER_R);
      ctx.lineTo(x, GLASS_INNER_R);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  bdCapsuleOuterPath();
  ctx.strokeStyle =
    lit > 0.005
      ? `rgba(236, 206, 108, ${(0.86 + 0.14 * lit).toFixed(3)})`
      : "rgba(236,240,245,0.86)";
  ctx.lineWidth = 1.5 + lit * 0.5;
  ctx.stroke();

  traceGlassInnerPath();
  ctx.strokeStyle =
    lit > 0.005
      ? `rgba(229, 187, 53, ${(0.5 + 0.45 * lit).toFixed(3)})`
      : "rgba(196,204,214,0.50)";
  ctx.lineWidth = 1.1 + lit * 0.6;
  ctx.stroke();

  if (lit > 0.01) {
    const dir = state.litSide || 1;
    const pinX = dir * (PIN_TIP_X + 12);
    const farX = -dir * (INNER_HALF_W - 18);
    ctx.save();
    ctx.strokeStyle = `rgba(229, 187, 53, ${(0.88 * lit).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(pinX, -16);
    ctx.lineTo(pinX - dir * 18, 0);
    ctx.lineTo(pinX, 16);
    ctx.moveTo(pinX - dir * 18, 0);
    ctx.lineTo(farX, 0);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 248, 218, ${(0.75 * lit).toFixed(3)})`;
    ctx.lineWidth = 1.0;
    for (let x = -220; x <= 220; x += 55) {
      ctx.beginPath();
      ctx.moveTo(x, -9);
      ctx.lineTo(x, 9);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255, 250, 224, ${(0.95 * lit).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(pinX - dir * 18, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const dir of [-1, 1]) {
    const lamp = dir > 0 ? state.lampR : state.lampL;
    ctx.strokeStyle = "rgba(214,220,228,0.62)";
    ctx.lineWidth = 1.1;
    for (const x of [BRASS_COLLAR_IN, BRASS_COLLAR_OUT]) {
      ctx.beginPath();
      ctx.moveTo(dir * x, -GLASS_OUTER_R);
      ctx.lineTo(dir * x, GLASS_OUTER_R);
      ctx.stroke();
    }
    const slitX = dir * (BRASS_COLLAR_IN + BRASS_COLLAR_OUT) * 0.5;

    if (lamp > 0.02) {
      ctx.strokeStyle = `rgba(229,187,53,${0.25 + 0.75 * lamp})`;
      ctx.lineWidth = 3.2;
    } else {
      ctx.strokeStyle = "rgba(229,187,53,0.30)";
      ctx.lineWidth = 1.4;
    }
    ctx.beginPath();
    ctx.moveTo(slitX, -GLASS_OUTER_R + 2);
    ctx.lineTo(slitX, GLASS_OUTER_R - 2);
    ctx.stroke();

    for (const [y, r, tip] of [
      [-16, 4.5, PIN_TIP_X + 14],
      [16, 6.2, PIN_TIP_X],
    ]) {
      const x0 = dir * (INNER_HALF_W + 4),
        x1 = dir * tip;
      ctx.beginPath();
      ctx.roundRect(Math.min(x0, x1), y - r, Math.abs(x1 - x0), r * 2, r);
      ctx.strokeStyle =
        lamp > 0.02
          ? `rgba(229,187,53,${0.35 + 0.6 * lamp})`
          : "rgba(214,190,120,0.62)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = "rgba(190,198,208,0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-BRASS_CAP_TIP - 26, 0);
  ctx.lineTo(BRASS_CAP_TIP + 26, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = "rgba(210,216,224,0.34)";
    ctx.beginPath();
    ctx.moveTo(dir * 140, -GLASS_INNER_R + 4);
    ctx.lineTo(dir * 140, GLASS_INNER_R - 4);
    ctx.stroke();
  }

  for (let deg = -20; deg <= 20; deg += 5) {
    const x = (deg / 20) * 232;
    ctx.strokeStyle =
      deg === 0
        ? `rgba(229,187,53,${0.25 + 0.6 * state.lampCenter})`
        : "rgba(200,208,218,0.30)";
    ctx.lineWidth = deg === 0 ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(x, -GLASS_OUTER_R + 3);
    ctx.lineTo(x, -GLASS_OUTER_R + (deg % 10 === 0 ? 16 : 10));
    ctx.stroke();
  }
}

function bdPhysicsNodes() {
  const Y = "#E5BB35";
  const leftEdge = state.leftEdge,
    rightEdge = state.rightEdge;
  const pts = [];
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    const x = lerp(leftEdge + 14, rightEdge - 14, u);
    const topY = state.nodes[i].y - state.nodes[i].ry;
    pts.push([x, topY]);
  }

  ctx.strokeStyle = "rgba(229,187,53,0.55)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();

  const cx = (leftEdge + rightEdge) * 0.5;
  const cy = 34;
  ctx.strokeStyle = "rgba(229,187,53,0.45)";
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, -GLASS_INNER_R);
  ctx.lineTo(cx, GLASS_INNER_R);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const [x, y] of pts) {
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.strokeStyle = Y;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = Y;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.strokeStyle = Y;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy);
  ctx.lineTo(cx + 11, cy);
  ctx.moveTo(cx, cy - 11);
  ctx.lineTo(cx, cy + 11);
  ctx.strokeStyle = "rgba(229,187,53,0.7)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const vlen = clamp(state.slugV * 0.22, -120, 120);
  if (Math.abs(vlen) > 6) {
    const ex = cx + vlen;
    const sg = Math.sign(vlen);
    ctx.strokeStyle = Y;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + sg * 8, cy);
    ctx.lineTo(ex, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex, cy);
    ctx.lineTo(ex - sg * 7, cy - 4.5);
    ctx.lineTo(ex - sg * 7, cy + 4.5);
    ctx.closePath();
    ctx.fillStyle = Y;
    ctx.fill();
  }

  for (const dr of state.drops) {
    if (!dr.active) continue;
    const rr = Math.max(5, dr.r * dr.scale + 3);
    ctx.beginPath();
    ctx.arc(dr.x, dr.y, rr, 0, Math.PI * 2);
    ctx.strokeStyle = Y;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dr.x, dr.y, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = Y;
    ctx.fill();
    const vl = Math.hypot(dr.vx, dr.vy);
    if (vl > 40) {
      const k = clamp(vl * 0.09, 8, 46) / vl;
      ctx.beginPath();
      ctx.moveTo(dr.x, dr.y);
      ctx.lineTo(dr.x + dr.vx * k, dr.y + dr.vy * k);
      ctx.strokeStyle = "rgba(229,187,53,0.75)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
}

function bdClay() {
  const r = GLASS_OUTER_R;

  for (const dir of [-1, 1]) {
    bdBrassDomePath(dir);
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0.0, "#F1F0ED");
    g.addColorStop(0.28, "#E9E8E4");
    g.addColorStop(0.6, "#CFCECA");
    g.addColorStop(0.88, "#B6B5B1");
    g.addColorStop(1.0, "#C9C8C4");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const ao = ctx.createLinearGradient(
      dir * BRASS_COLLAR_IN,
      0,
      dir * (BRASS_COLLAR_IN + 30),
      0,
    );
    ao.addColorStop(0, "rgba(20,22,26,0.22)");
    ao.addColorStop(1, "rgba(20,22,26,0)");
    ctx.fillStyle = ao;
    ctx.fillRect(
      Math.min(dir * BRASS_COLLAR_IN, dir * (BRASS_COLLAR_IN + 30)),
      -r,
      30,
      r * 2,
    );
    ctx.fillStyle = "rgba(20,22,26,0.14)";
    ctx.fillRect(dir * BRASS_COLLAR_OUT - 1.2, -r, 2.4, r * 2);
    ctx.restore();
    ctx.strokeStyle = "rgba(30,32,36,0.16)";
    ctx.lineWidth = 1.1;
    bdBrassDomePath(dir);
    ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-GLASS_HALF_W, -r, GLASS_HALF_W * 2, r * 2, 18);
  ctx.clip();
  const gg = ctx.createLinearGradient(0, -r, 0, r);
  gg.addColorStop(0.0, "#F6F5F2");
  gg.addColorStop(0.14, "#ECEBE7");
  gg.addColorStop(0.5, "#E4E3DF");
  gg.addColorStop(0.86, "#D2D1CD");
  gg.addColorStop(1.0, "#DEDDD9");
  ctx.fillStyle = gg;
  ctx.fillRect(-GLASS_HALF_W, -r, GLASS_HALF_W * 2, r * 2);
  if (state.tubeLit > 0.005) {
    const lit = state.tubeLit;
    const gClayLit = ctx.createLinearGradient(
      0,
      -GLASS_INNER_R,
      0,
      GLASS_INNER_R,
    );
    gClayLit.addColorStop(
      0.0,
      `rgba(229, 187, 53, ${(0.46 * lit).toFixed(3)})`,
    );
    gClayLit.addColorStop(
      0.5,
      `rgba(255, 246, 208, ${(0.62 * lit).toFixed(3)})`,
    );
    gClayLit.addColorStop(
      1.0,
      `rgba(229, 187, 53, ${(0.48 * lit).toFixed(3)})`,
    );
    ctx.fillStyle = gClayLit;
    ctx.fillRect(-GLASS_HALF_W, -r, GLASS_HALF_W * 2, r * 2);
  }
  traceGlassInnerPath();
  const gc = ctx.createLinearGradient(0, -GLASS_INNER_R, 0, GLASS_INNER_R);
  gc.addColorStop(0.0, "rgba(30,32,36,0.13)");
  gc.addColorStop(0.22, "rgba(30,32,36,0.02)");
  gc.addColorStop(0.8, "rgba(30,32,36,0.03)");
  gc.addColorStop(1.0, "rgba(30,32,36,0.14)");
  ctx.fillStyle = gc;
  ctx.fill();
  ctx.restore();

  bdDrawMercuryGL(2);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-GLASS_HALF_W, -r, GLASS_HALF_W * 2, r * 2, 18);
  ctx.clip();
  const gTop = ctx.createLinearGradient(0, -r, 0, -GLASS_INNER_R + 4);
  gTop.addColorStop(0, "rgba(255,255,255,0.55)");
  gTop.addColorStop(0.7, "rgba(255,255,255,0.10)");
  gTop.addColorStop(1, "rgba(255,255,255,0.0)");
  ctx.fillStyle = gTop;
  ctx.fillRect(-GLASS_HALF_W, -r, GLASS_HALF_W * 2, WALL_T + 4);
  const gBot = ctx.createLinearGradient(0, GLASS_INNER_R - 4, 0, r);
  gBot.addColorStop(0, "rgba(40,42,46,0.0)");
  gBot.addColorStop(0.5, "rgba(40,42,46,0.10)");
  gBot.addColorStop(1, "rgba(255,255,255,0.25)");
  ctx.fillStyle = gBot;
  ctx.fillRect(-GLASS_HALF_W, GLASS_INNER_R - 4, GLASS_HALF_W * 2, WALL_T + 4);
  ctx.restore();

  for (const dir of [-1, 1]) {
    ctx.strokeStyle = "rgba(40,42,46,0.12)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dir * 140, -GLASS_INNER_R + 6);
    ctx.lineTo(dir * 140, GLASS_INNER_R - 6);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(30,32,36,0.18)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-GLASS_HALF_W, -r, GLASS_HALF_W * 2, r * 2, 18);
  ctx.stroke();
}

function bdSilverCaps() {
  const r = GLASS_OUTER_R;
  for (const dir of [-1, 1]) {
    bdBrassDomePath(dir);
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0.0, "#5C6168");
    g.addColorStop(0.18, "#B9BEC4");
    g.addColorStop(0.31, "#F4F6F8");
    g.addColorStop(0.46, "#C9CDD2");
    g.addColorStop(0.66, "#7C8188");
    g.addColorStop(0.86, "#4A4E54");
    g.addColorStop(1.0, "#8C9197");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const gt = ctx.createRadialGradient(
      dir * (BRASS_COLLAR_OUT + 18),
      -28,
      12,
      dir * (BRASS_COLLAR_OUT + 28),
      6,
      118,
    );
    gt.addColorStop(0, "rgba(255,255,255,0.40)");
    gt.addColorStop(0.55, "rgba(255,255,255,0)");
    gt.addColorStop(1, "rgba(10,12,16,0.42)");
    ctx.fillStyle = gt;
    ctx.fillRect(
      Math.min(dir * (BRASS_COLLAR_IN - 2), dir * (BRASS_CAP_TIP + 4)),
      -r - 2,
      BRASS_CAP_TIP - BRASS_COLLAR_IN + 6,
      r * 2 + 4,
    );
    ctx.fillStyle = "rgba(20,22,26,0.40)";
    ctx.fillRect(dir * BRASS_COLLAR_OUT - 0.7, -r, 1.4, r * 2);
    ctx.restore();
  }
}

function bdSilverPins() {
  for (const dir of [-1, 1]) {
    const baseX = dir * (INNER_HALF_W + 4);
    for (const [y, r, tip] of [
      [-16, 4.5, PIN_TIP_X + 14],
      [16, 6.2, PIN_TIP_X],
    ]) {
      const x1 = dir * tip;
      const g = ctx.createLinearGradient(0, y - r, 0, y + r);
      g.addColorStop(0.0, "#4C5056");
      g.addColorStop(0.3, "#D4D8DC");
      g.addColorStop(0.5, "#FFFFFF");
      g.addColorStop(0.78, "#8E939A");
      g.addColorStop(1.0, "#3A3D42");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(Math.min(baseX, x1), y - r, Math.abs(x1 - baseX), r * 2, r);
      ctx.fill();
    }
  }
}

function renderBreakdownPass(pass) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (pass === "final") {
    ctx.drawImage(bgCanvas, 0, 0);
  } else if (pass === "wire" || pass === "sdf") {
    ctx.drawImage(bdDarkBg, 0, 0);
  } else {
    ctx.drawImage(bdClayBg, 0, 0);
  }
  ctx.translate(0, BD_CY - CY);
  if (pass === "final" || pass === "chrome") {
    if (pass === "final") drawCausticShadow();
    else {
      bdFloorShadow(false, true);
    }
  } else if (pass === "clay") {
    bdFloorShadow(false, true);
  } else {
    bdFloorShadow(true, false);
  }

  bdBeginWorld();
  if (pass === "final") {
    mercGL.render(state, 0);
    drawBackGlass();
    drawBrassPins();
    bdDrawMercuryGL(0);
    drawFrontGlassAndEtchings();
    drawBrassEndCaps();
  } else if (pass === "wire") {
    bdWireframe(false);
    bdPhysicsNodes();
  } else if (pass === "sdf") {
    bdWireframe(true);
  } else if (pass === "clay") {
    bdClay();
  } else if (pass === "chrome") {
    drawBackGlass();
    bdSilverPins();
    bdDrawMercuryGL(3);
    drawFrontGlassAndEtchingsNoYellow();
    bdSilverCaps();
  }
  ctx.restore();
  ctx.restore();
}

function drawFrontGlassAndEtchingsNoYellow() {
  const prevC = state.lampCenter,
    prevL = state.lampL,
    prevR = state.lampR;
  state.lampCenter = 0;
  drawFrontGlassAndEtchings();
  state.lampCenter = prevC;
}

const bdLayerA = document.createElement("canvas");
bdLayerA.width = CANVAS_SIZE;
bdLayerA.height = CANVAS_SIZE;
const bdLayerB = document.createElement("canvas");
bdLayerB.width = CANVAS_SIZE;
bdLayerB.height = CANVAS_SIZE;

function renderBreakdownFrame(prevPass, nextPass, wipeX) {
  bdHideEtchedText = true;

  const a = bdLayerA.getContext("2d");
  const b = bdLayerB.getContext("2d");
  a.setTransform(1, 0, 0, 1, 0, 0);
  renderBreakdownPass(nextPass);
  a.drawImage(mainCanvas, 0, 0);
  const wiping = wipeX > -4 && wipeX < CANVAS_SIZE + 4 && prevPass !== nextPass;
  if (wiping) {
    renderBreakdownPass(prevPass);
    b.drawImage(mainCanvas, 0, 0);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!wiping) {
    ctx.drawImage(bdLayerA, 0, 0);
    return;
  }
  const x = clamp(wipeX, 0, CANVAS_SIZE);
  ctx.drawImage(bdLayerA, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, 0, CANVAS_SIZE - x, CANVAS_SIZE);
  ctx.clip();
  ctx.drawImage(bdLayerB, 0, 0);
  ctx.restore();

  ctx.fillStyle = "rgba(10,11,13,0.34)";
  ctx.fillRect(x - 2.0, 0, 1.0, CANVAS_SIZE);
  ctx.fillRect(x + 1.0, 0, 1.0, CANVAS_SIZE);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x - 1.0, 0, 2.0, CANVAS_SIZE);
  bdHideEtchedText = false;
}
