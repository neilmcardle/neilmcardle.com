const SIZE = 1080;

const POD = {
  x: 312,
  y: 312,
  w: 456,
  h: 456,
  r: 88,
};

const WELLS = {
  defrost: { x: 340, y: 340, w: 186, h: 186, r: 64, cx: 433, cy: 433 },
  cool: { x: 340, y: 554, w: 186, h: 186, r: 64, cx: 433, cy: 647 },
  rocker: { x: 554, y: 340, w: 186, h: 400, r: 68, cx: 647, cy: 540 },
};

const MAX_DROPS = 64;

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

  const bgGrad = ctx.createRadialGradient(540, 420, 80, 540, 540, 840);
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
  roundRectPath(ctx, POD.x, POD.y + 18, POD.w, POD.h, POD.r);
  ctx.shadowColor = "rgba(15, 16, 18, 0.20)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#141518";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, POD.x + 2, POD.y + 6, POD.w - 4, POD.h - 2, POD.r);
  ctx.shadowColor = "rgba(10, 11, 13, 0.30)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = "#16171A";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, POD.x, POD.y, POD.w, POD.h, POD.r);
  ctx.clip();

  const bodyGrad = ctx.createLinearGradient(POD.x, POD.y, POD.x, POD.y + POD.h);
  bodyGrad.addColorStop(0.0, "#3A3C41");
  bodyGrad.addColorStop(0.04, "#2A2B2F");
  bodyGrad.addColorStop(0.18, "#202125");
  bodyGrad.addColorStop(0.84, "#1C1D20");
  bodyGrad.addColorStop(0.96, "#151619");
  bodyGrad.addColorStop(1.0, "#101114");
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(POD.x, POD.y, POD.w, POD.h);

  const rng = mulberry32(411099);
  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = POD.w;
  grainCanvas.height = POD.h;
  const gCtx = grainCanvas.getContext("2d");
  const imgData = gCtx.createImageData(POD.w, POD.h);
  const d = imgData.data;

  const cw = Math.ceil(POD.w / 2);
  const coarse = new Float32Array(cw * Math.ceil(POD.h / 2));
  for (let i = 0; i < coarse.length; i++) {
    coarse[i] = rng() - 0.5;
  }

  for (let y = 0; y < POD.h; y++) {
    const cy = y >> 1;
    for (let x = 0; x < POD.w; x++) {
      const cx = x >> 1;
      const n1 = coarse[cy * cw + cx];
      const n2 = rng() - 0.5;
      const grain = n1 * 24 + n2 * 22;
      const idx = (y * POD.w + x) * 4;
      const v = clamp(128 + grain, 0, 255);
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
      d[idx + 3] = 52;
    }
  }
  gCtx.putImageData(imgData, 0, 0);
  ctx.drawImage(grainCanvas, POD.x, POD.y);

  const rimGrad = ctx.createLinearGradient(POD.x, POD.y, POD.x, POD.y + POD.h);
  rimGrad.addColorStop(0.0, "rgba(255, 255, 255, 0.24)");
  rimGrad.addColorStop(0.12, "rgba(255, 255, 255, 0.06)");
  rimGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.0)");
  rimGrad.addColorStop(0.88, "rgba(0, 0, 0, 0.16)");
  rimGrad.addColorStop(1.0, "rgba(0, 0, 0, 0.42)");
  roundRectPath(
    ctx,
    POD.x + 1.5,
    POD.y + 1.5,
    POD.w - 3,
    POD.h - 3,
    POD.r - 1.5,
  );
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 3;
  ctx.stroke();

  roundRectPath(ctx, POD.x + 5, POD.y + 5, POD.w - 10, POD.h - 10, POD.r - 5);
  const innerRim = ctx.createLinearGradient(POD.x, POD.y, POD.x, POD.y + 80);
  innerRim.addColorStop(0, "rgba(255,255,255,0.08)");
  innerRim.addColorStop(1, "rgba(255,255,255,0.0)");
  ctx.strokeStyle = innerRim;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.restore();

  for (const key of Object.keys(WELLS)) {
    const w = WELLS[key];
    ctx.save();
    roundRectPath(ctx, w.x - 1, w.y + 1.5, w.w + 2, w.h + 1, w.r + 1);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.075)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, w.x, w.y, w.w, w.h, w.r);
    ctx.fillStyle = "#08090B";
    ctx.fill();
    ctx.restore();
  }

  return c;
}

function createMaskCanvas() {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d");

  const rC = document.createElement("canvas");
  const gC = document.createElement("canvas");
  const bC = document.createElement("canvas");
  rC.width = gC.width = bC.width = SIZE;
  rC.height = gC.height = bC.height = SIZE;

  const rCtx = rC.getContext("2d");
  const gCtx = gC.getContext("2d");
  const bCtx = bC.getContext("2d");

  rCtx.save();
  roundRectPath(rCtx, POD.x, POD.y, POD.w, POD.h, POD.r);
  rCtx.shadowColor = "#FFFFFF";
  rCtx.shadowBlur = 6;
  rCtx.fillStyle = "#FFFFFF";
  rCtx.fill();
  rCtx.restore();

  gCtx.save();
  roundRectPath(gCtx, POD.x + 8, POD.y + 8, POD.w - 16, POD.h - 16, POD.r - 8);
  gCtx.strokeStyle = "#FFFFFF";
  gCtx.lineWidth = 22;
  gCtx.filter = "blur(5px)";
  gCtx.stroke();
  for (const key of Object.keys(WELLS)) {
    const w = WELLS[key];
    roundRectPath(gCtx, w.x, w.y, w.w, w.h, w.r);
    gCtx.strokeStyle = "#FFFFFF";
    gCtx.lineWidth = 14;
    gCtx.stroke();
  }
  gCtx.restore();

  bCtx.fillStyle = "#FFFFFF";
  for (const key of Object.keys(WELLS)) {
    const w = WELLS[key];
    roundRectPath(bCtx, w.x + 4.5, w.y + 4.5, w.w - 9, w.h - 9, w.r - 4);
    bCtx.fill();
  }

  const rData = rCtx.getImageData(0, 0, SIZE, SIZE).data;
  const gData = gCtx.getImageData(0, 0, SIZE, SIZE).data;
  const bData = bCtx.getImageData(0, 0, SIZE, SIZE).data;
  const out = ctx.createImageData(SIZE, SIZE);
  const o = out.data;

  for (let i = 0; i < SIZE * SIZE * 4; i += 4) {
    o[i] = rData[i];
    o[i + 1] = gData[i];
    o[i + 2] = bData[i];
    o[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

function drawLedPill(ctx, cx, cy, intensity, tintRgb) {
  const pw = 34;
  const ph = 8.5;
  const px = cx - pw * 0.5;
  const py = cy - ph * 0.5;

  if (intensity > 0.01) {
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, 44);
    glow.addColorStop(
      0.0,
      `rgba(${tintRgb[0]}, ${tintRgb[1]}, ${tintRgb[2]}, ${0.36 * intensity})`,
    );
    glow.addColorStop(
      0.38,
      `rgba(${tintRgb[0]}, ${tintRgb[1]}, ${tintRgb[2]}, ${0.13 * intensity})`,
    );
    glow.addColorStop(
      1.0,
      `rgba(${tintRgb[0]}, ${tintRgb[1]}, ${tintRgb[2]}, 0)`,
    );
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  roundRectPath(ctx, px - 1.2, py - 1.2, pw + 2.4, ph + 2.4, ph * 0.65);
  ctx.fillStyle = "#0D0E10";
  ctx.fill();

  roundRectPath(ctx, px, py, pw, ph, ph * 0.5);
  if (intensity <= 0.01) {
    const offGrad = ctx.createLinearGradient(px, py, px, py + ph);
    offGrad.addColorStop(0, "#4B4D52");
    offGrad.addColorStop(0.5, "#606369");
    offGrad.addColorStop(1, "#3E4045");
    ctx.fillStyle = offGrad;
    ctx.fill();
  } else {
    const r = Math.round(lerp(88, tintRgb[0], intensity));
    const g = Math.round(lerp(90, tintRgb[1], intensity));
    const b = Math.round(lerp(96, tintRgb[2], intensity));
    const onGrad = ctx.createLinearGradient(px, py, px, py + ph);
    onGrad.addColorStop(
      0,
      `rgb(${Math.min(255, r + 35)}, ${Math.min(255, g + 35)}, ${Math.min(255, b + 55)})`,
    );
    onGrad.addColorStop(0.55, `rgb(${r}, ${g}, ${b})`);
    onGrad.addColorStop(
      1,
      `rgb(${Math.round(r * 0.82)}, ${Math.round(g * 0.78)}, ${Math.round(b * 0.7)})`,
    );
    ctx.fillStyle = onGrad;
    ctx.fill();

    roundRectPath(ctx, px + 5, py + 1.8, pw - 10, ph - 3.6, 2.5);
    ctx.fillStyle = `rgba(255, 246, 205, ${0.58 * intensity})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawDefrostIcon(ctx, cx, cy, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(226, 228, 231, ${alpha})`;
  ctx.lineWidth = 4.0;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-26, -15);
  ctx.quadraticCurveTo(0, -21, 26, -15);
  ctx.lineTo(35, 11);
  ctx.quadraticCurveTo(0, 17, -35, 11);
  ctx.closePath();
  ctx.stroke();

  const xs = [-15, 0, 15];
  for (const ox of xs) {
    ctx.beginPath();
    ctx.moveTo(ox, 26);
    ctx.bezierCurveTo(ox - 5, 18, ox + 5, 8, ox, -3);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(ox - 4.2, 2.2);
    ctx.lineTo(ox, -4.2);
    ctx.lineTo(ox + 4.2, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnowflakeIcon(ctx, cx, cy, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(226, 228, 231, ${alpha})`;
  ctx.lineWidth = 3.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const armLen = 28;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(0, armLen);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6.5, 16.5);
    ctx.lineTo(0, 22.5);
    ctx.lineTo(6.5, 16.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const px = Math.cos(a) * 6.5;
    const py = Math.sin(a) * 6.5;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawVentInIcon(ctx, cx, cy, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(226, 228, 231, ${alpha})`;
  ctx.lineWidth = 3.9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-18, -17);
  ctx.lineTo(14, -17);
  ctx.quadraticCurveTo(28, -17, 28, -3);
  ctx.lineTo(28, 5);
  ctx.quadraticCurveTo(28, 18, 14, 18);
  ctx.lineTo(-18, 18);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-34, 0.5);
  ctx.lineTo(9, 0.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(1, -7.5);
  ctx.lineTo(10, 0.5);
  ctx.lineTo(1, 8.5);
  ctx.stroke();

  ctx.restore();
}

function drawRecirculateIcon(ctx, cx, cy, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(226, 228, 231, ${alpha})`;
  ctx.lineWidth = 3.9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-12, -16);
  ctx.lineTo(14, -16);
  ctx.arc(14, 0, 16, -Math.PI * 0.5, Math.PI * 0.5, false);
  ctx.lineTo(-14, 16);
  ctx.arc(-14, 0, 16, Math.PI * 0.5, Math.PI * 1.18, false);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-19, -22.5);
  ctx.lineTo(-10.5, -16);
  ctx.lineTo(-19, -9.5);
  ctx.stroke();

  ctx.restore();
}

function drawSquareKeycap(ctx, well, press, ledIntensity, ledRgb, drawIconFn) {
  const inset = 4.5;
  const kx = well.x + inset;
  const ky = well.y + inset + press * 2.2;
  const kw = well.w - inset * 2;
  const kh = well.h - inset * 2;
  const kr = well.r - inset;

  ctx.save();
  roundRectPath(ctx, kx, ky + (1 - press) * 3.5, kw, kh, kr);
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = lerp(10, 4, press);
  ctx.shadowOffsetY = lerp(5, 1, press);
  ctx.fillStyle = "#151619";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, kx, ky, kw, kh, kr);
  ctx.clip();

  const lift = 1 - press * 0.45;
  const grad = ctx.createLinearGradient(kx, ky, kx, ky + kh);
  grad.addColorStop(
    0.0,
    `rgb(${Math.round(58 * lift + 14)}, ${Math.round(60 * lift + 14)}, ${Math.round(65 * lift + 15)})`,
  );
  grad.addColorStop(
    0.09,
    `rgb(${Math.round(44 * lift + 12)}, ${Math.round(46 * lift + 12)}, ${Math.round(50 * lift + 13)})`,
  );
  grad.addColorStop(0.28, "#292B30");
  grad.addColorStop(0.75, "#222428");
  grad.addColorStop(0.93, "#1A1B1F");
  grad.addColorStop(1.0, "#131417");
  ctx.fillStyle = grad;
  ctx.fillRect(kx, ky, kw, kh);

  const dome = ctx.createRadialGradient(
    kx + kw * 0.5,
    ky + kh * 0.16,
    6,
    kx + kw * 0.5,
    ky + kh * 0.25,
    kw * 0.65,
  );
  dome.addColorStop(0, `rgba(255, 255, 255, ${0.11 * lift})`);
  dome.addColorStop(0.55, `rgba(255, 255, 255, ${0.03 * lift})`);
  dome.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = dome;
  ctx.fillRect(kx, ky, kw, kh);

  roundRectPath(ctx, kx + 1, ky + 1, kw - 2, kh - 2, kr - 1);
  const bevel = ctx.createLinearGradient(kx, ky, kx, ky + kh);
  bevel.addColorStop(0.0, `rgba(255, 255, 255, ${0.22 * lift})`);
  bevel.addColorStop(0.18, `rgba(255, 255, 255, ${0.04 * lift})`);
  bevel.addColorStop(0.82, "rgba(0, 0, 0, 0.08)");
  bevel.addColorStop(1.0, "rgba(0, 0, 0, 0.42)");
  ctx.strokeStyle = bevel;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  if (press > 0.02) {
    const depShadow = ctx.createLinearGradient(kx, ky, kx, ky + 28);
    depShadow.addColorStop(0, `rgba(0, 0, 0, ${0.45 * press})`);
    depShadow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = depShadow;
    ctx.fillRect(kx, ky, kw, 28);
  }

  drawLedPill(ctx, kx + kw * 0.5, ky + 41, ledIntensity, ledRgb);
  drawIconFn(ctx, kx + kw * 0.5, ky + kh * 0.585, lerp(0.9, 0.78, press));
  ctx.restore();
}

function drawRockerSwitch(ctx, well, tilt) {
  const inset = 4.5;
  const kx = well.x + inset;
  const ky = well.y + inset;
  const kw = well.w - inset * 2;
  const kh = well.h - inset * 2;
  const kr = well.r - inset;
  const midY = ky + kh * 0.5;
  const topLift = clamp(tilt, -1, 1);

  ctx.save();
  roundRectPath(ctx, kx, ky, kw, kh, kr);
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 11;
  ctx.shadowOffsetY = topLift > 0 ? -3 : 6;
  ctx.fillStyle = "#16171B";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, kx, ky, kw, kh, kr);
  ctx.clip();

  const grad = ctx.createLinearGradient(kx, ky, kx, ky + kh);
  if (topLift >= 0) {
    const s = topLift;
    grad.addColorStop(
      0.0,
      `rgb(${Math.round(52 + s * 36)}, ${Math.round(54 + s * 36)}, ${Math.round(59 + s * 37)})`,
    );
    grad.addColorStop(
      0.07,
      `rgb(${Math.round(48 + s * 44)}, ${Math.round(50 + s * 44)}, ${Math.round(54 + s * 45)})`,
    );
    grad.addColorStop(
      0.16,
      `rgb(${Math.round(36 + s * 10)}, ${Math.round(38 + s * 10)}, ${Math.round(42 + s * 11)})`,
    );
    grad.addColorStop(0.47, "#282A2F");
    grad.addColorStop(
      0.51,
      `rgb(${Math.round(38 + s * 6)}, ${Math.round(40 + s * 6)}, ${Math.round(44 + s * 6)})`,
    );
    grad.addColorStop(0.55, "#23252A");
    grad.addColorStop(
      0.88,
      `rgb(${Math.round(28 - s * 8)}, ${Math.round(29 - s * 8)}, ${Math.round(33 - s * 8)})`,
    );
    grad.addColorStop(
      1.0,
      `rgb(${Math.round(18 - s * 6)}, ${Math.round(19 - s * 6)}, ${Math.round(22 - s * 6)})`,
    );
  } else {
    const s = -topLift;
    grad.addColorStop(
      0.0,
      `rgb(${Math.round(22 - s * 8)}, ${Math.round(23 - s * 8)}, ${Math.round(26 - s * 8)})`,
    );
    grad.addColorStop(
      0.12,
      `rgb(${Math.round(28 - s * 6)}, ${Math.round(30 - s * 6)}, ${Math.round(34 - s * 6)})`,
    );
    grad.addColorStop(0.45, "#23252A");
    grad.addColorStop(
      0.5,
      `rgb(${Math.round(40 + s * 10)}, ${Math.round(42 + s * 10)}, ${Math.round(46 + s * 10)})`,
    );
    grad.addColorStop(0.54, "#2B2D33");
    grad.addColorStop(
      0.84,
      `rgb(${Math.round(42 + s * 22)}, ${Math.round(44 + s * 22)}, ${Math.round(49 + s * 23)})`,
    );
    grad.addColorStop(
      0.93,
      `rgb(${Math.round(52 + s * 32)}, ${Math.round(54 + s * 32)}, ${Math.round(59 + s * 33)})`,
    );
    grad.addColorStop(
      1.0,
      `rgb(${Math.round(34 + s * 12)}, ${Math.round(35 + s * 12)}, ${Math.round(39 + s * 12)})`,
    );
  }
  ctx.fillStyle = grad;
  ctx.fillRect(kx, ky, kw, kh);

  if (topLift > 0.05) {
    const spec = ctx.createRadialGradient(
      kx + kw * 0.5,
      ky + 34,
      8,
      kx + kw * 0.5,
      ky + 48,
      kw * 0.72,
    );
    spec.addColorStop(0, `rgba(255, 255, 255, ${0.2 * topLift})`);
    spec.addColorStop(0.5, `rgba(255, 255, 255, ${0.06 * topLift})`);
    spec.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = spec;
    ctx.fillRect(kx, ky, kw, kh * 0.5);
  } else if (topLift < -0.05) {
    const s = -topLift;
    const spec = ctx.createRadialGradient(
      kx + kw * 0.5,
      ky + kh - 36,
      8,
      kx + kw * 0.5,
      ky + kh - 50,
      kw * 0.72,
    );
    spec.addColorStop(0, `rgba(255, 255, 255, ${0.18 * s})`);
    spec.addColorStop(0.5, `rgba(255, 255, 255, ${0.05 * s})`);
    spec.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = spec;
    ctx.fillRect(kx, midY, kw, kh * 0.5);
  }

  const hingeGrad = ctx.createLinearGradient(kx, midY - 12, kx, midY + 12);
  if (topLift >= 0) {
    hingeGrad.addColorStop(0.0, "rgba(0,0,0,0)");
    hingeGrad.addColorStop(0.45, `rgba(0,0,0,${0.18 * topLift})`);
    hingeGrad.addColorStop(0.52, `rgba(255,255,255,${0.09 * topLift})`);
    hingeGrad.addColorStop(1.0, "rgba(0,0,0,0)");
  } else {
    const s = -topLift;
    hingeGrad.addColorStop(0.0, "rgba(0,0,0,0)");
    hingeGrad.addColorStop(0.48, `rgba(255,255,255,${0.11 * s})`);
    hingeGrad.addColorStop(0.55, `rgba(0,0,0,${0.2 * s})`);
    hingeGrad.addColorStop(1.0, "rgba(0,0,0,0)");
  }
  ctx.fillStyle = hingeGrad;
  ctx.fillRect(kx, midY - 12, kw, 24);

  if (topLift < 0) {
    const s = -topLift;
    const topShadow = ctx.createLinearGradient(kx, ky, kx, ky + 36);
    topShadow.addColorStop(0, `rgba(0, 0, 0, ${0.52 * s})`);
    topShadow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topShadow;
    ctx.fillRect(kx, ky, kw, 36);
  } else {
    const botShadow = ctx.createLinearGradient(kx, ky + kh - 36, kx, ky + kh);
    botShadow.addColorStop(0, "rgba(0, 0, 0, 0)");
    botShadow.addColorStop(1, `rgba(0, 0, 0, ${0.48 * topLift})`);
    ctx.fillStyle = botShadow;
    ctx.fillRect(kx, ky + kh - 36, kw, 36);
  }

  roundRectPath(ctx, kx + 1, ky + 1, kw - 2, kh - 2, kr - 1);
  const rim = ctx.createLinearGradient(kx, ky, kx, ky + kh);
  rim.addColorStop(
    0.0,
    `rgba(255, 255, 255, ${lerp(0.06, 0.3, (topLift + 1) * 0.5)})`,
  );
  rim.addColorStop(0.5, "rgba(255, 255, 255, 0.03)");
  rim.addColorStop(
    1.0,
    `rgba(255, 255, 255, ${lerp(0.24, 0.04, (topLift + 1) * 0.5)})`,
  );
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  const topIconY = ky + kh * 0.255 - topLift * 2.5;
  const botIconY = ky + kh * 0.745 - topLift * 2.5;
  const topAlpha = lerp(0.76, 0.94, (topLift + 1) * 0.5);
  const botAlpha = lerp(0.94, 0.76, (topLift + 1) * 0.5);

  drawVentInIcon(ctx, kx + kw * 0.5, topIconY, topAlpha);
  drawRecirculateIcon(ctx, kx + kw * 0.5, botIconY, botAlpha);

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

uniform sampler2D uPodTex;
uniform sampler2D uMaskTex;

uniform float uTime;
uniform float uFrostProgress;
uniform float uMeltProgress;
uniform float uWetness;
uniform float uDryFactor;
uniform int uDropCount;

uniform vec4 uDrops[64];
uniform vec4 uDropMeta[64];

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i + vec2(0.0, 0.0)), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p * 2.04 + vec2(13.7, 7.3);
    a *= 0.5;
  }
  return v;
}

float ridgedFbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 m = mat2(0.82, -0.57, 0.57, 0.82);
  for (int i = 0; i < 4; i++) {
    float n = vnoise(p);
    float r = 1.0 - abs(n * 2.0 - 1.0);
    r = r * r;
    v += a * r;
    p = m * p * 2.18 + vec2(9.1, 4.7);
    a *= 0.5;
  }
  return v;
}

vec2 voronoiEdge(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  vec2 mg, mr;
  float md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        mr = r;
        mg = g;
      }
    }
  }
  md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + o - f;
      if (dot(mr - r, mr - r) > 0.00001) {
        md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
      }
    }
  }
  return vec2(md, length(mr));
}

void main() {
  vec2 uv = vUv;
  vec3 col = texture(uPodTex, uv).rgb;

  // Fast skip for the ~82% of pixels outside the pod when no droplets can exist there
  bool inDropBand = (uDropCount > 0 && uv.x > 0.26 && uv.x < 0.74 && uv.y > 0.26);
  vec4 mask = texture(uMaskTex, uv);
  float podMask = mask.r;

  if (podMask > 0.01 && (uFrostProgress > 0.002 || uWetness > 0.002)) {
    float seamMask = mask.g;
    float btnMask = mask.b;

    vec2 pPod = (uv - vec2(0.5)) * 2.25;
    float organicWarp = fbm(pPod * 4.2 + vec2(2.3, 5.1));
    float fineWarp = fbm(pPod * 12.5 + vec2(8.1, 1.7));

    // Organic radial frost creep from bottom-left COOL button, racing slightly along seams
    float distCool = length(uv - vec2(0.401, 0.599));
    float frostWave = uFrostProgress * 0.74 - distCool + (organicWarp - 0.45) * 0.17 + seamMask * 0.065;
    float frostEnv = smoothstep(0.0, 0.16, frostWave) * smoothstep(0.18, 0.88, podMask);

    // Warm melt wave radiating outward from top-left DEFROST button
    float distDefrost = length(uv - vec2(0.401, 0.401));
    float meltWave = uMeltProgress * 0.88 - distDefrost + (organicWarp - 0.48) * 0.16 - seamMask * 0.03;
    float meltMask = smoothstep(0.0, 0.20, meltWave);

    float localFrost = frostEnv * (1.0 - meltMask);
    // Patchy residual thin ice-fracture web only right near the melt transition front
    float residualWebMask = frostEnv * smoothstep(0.08, 0.52, meltMask) * (1.0 - smoothstep(0.52, 0.94, meltMask));

    float frostDensity = 0.0;
    float veins = 0.0;
    float crystalFacet = 0.0;
    float sparkle = 0.0;

    if (localFrost > 0.005 || residualWebMask > 0.005) {
      // Strongly domain-warped Voronoi for jagged dendritic ice fractures (NOT clean polygon cells!)
      vec2 warpField = vec2(
        fbm(pPod * 9.0 + vec2(1.4, 3.7)),
        fbm(pPod * 9.0 + vec2(6.2, 2.1))
      );
      vec2 warpUv = pPod * 8.2 + (warpField - 0.5) * 2.15 + (fineWarp - 0.5) * 0.55;
      vec2 vor1 = voronoiEdge(warpUv);
      vec2 vor2 = voronoiEdge(warpUv * 2.25 + vec2(4.2, 1.9));

      // Sharp hairline dendritic fractures
      float crack1 = 1.0 - smoothstep(0.0, 0.048, vor1.x);
      float crack2 = 1.0 - smoothstep(0.0, 0.062, vor2.x);

      // Multi-scale feathery dendritic frost needles & high-contrast organic blotches
      float needles1 = ridgedFbm(pPod * 16.0 + warpField * 2.4);
      float needles2 = ridgedFbm(pPod * 34.0 + vec2(needles1 * 1.8, fineWarp * 2.2));
      float macroPatch = fbm(pPod * 6.8 + vec2(3.1, 7.4));

      // Keep dark charcoal plastic peeking through in organic blotches (photographic contrast!)
      float patchGate = smoothstep(0.26, 0.72, macroPatch * 0.72 + needles1 * 0.42 + seamMask * 0.16);
      veins = clamp((crack1 * 0.78 + crack2 * 0.48) * smoothstep(0.22, 0.68, macroPatch + 0.18), 0.0, 1.0);
      crystalFacet = smoothstep(0.30, 0.84, needles1 * 0.58 + needles2 * 0.52) * patchGate;

      // Subtle rare crystalline micro-glints only on dense ice ridges
      sparkle = pow(hash12(floor(uv * 540.0)), 34.0) * smoothstep(0.35, 0.85, crystalFacet + veins);

      // Natural frost density: crisp white dendrites + patchy feathery clusters, heavier slightly along seams
      frostDensity = clamp(
        localFrost * (crystalFacet * 0.78 + veins * 0.52 + seamMask * patchGate * 0.14) +
        residualWebMask * (crack1 * 0.48 + crack2 * 0.22) * smoothstep(0.28, 0.72, macroPatch + 0.12),
        0.0, 1.0
      );

      // Delicate rime frost flecks right on the outer bezel rim
      float outerRime = smoothstep(0.08, 0.42, podMask) * (1.0 - smoothstep(0.62, 0.96, podMask));
      frostDensity = clamp(frostDensity + outerRime * localFrost * smoothstep(0.52, 0.88, needles2) * 0.38, 0.0, 1.0);

      // Subsurface frost refraction & frosted LED scatter
      vec2 frostRefract = vec2(
        (needles1 - 0.5) * 0.0042 + (crack1 - 0.15) * 0.0024,
        (needles2 - 0.5) * 0.0042
      ) * localFrost;
      col = texture(uPodTex, uv + frostRefract).rgb;

      float r = 0.0048 * localFrost;
      vec3 blurCol = (
        texture(uPodTex, uv + vec2( r,  r)).rgb +
        texture(uPodTex, uv + vec2(-r,  r)).rgb +
        texture(uPodTex, uv + vec2( r, -r)).rgb +
        texture(uPodTex, uv + vec2(-r, -r)).rgb +
        texture(uPodTex, uv + vec2( 0.0, r * 1.4)).rgb
      ) * 0.2;
      col = mix(col, blurCol, clamp(frostDensity * 0.65, 0.0, 0.65));
    }

    // Glossy Wet Condensation Film
    float localWet = uWetness * smoothstep(0.06, 0.50, meltMask) * smoothstep(0.35, 0.88, podMask) * (1.0 - uDryFactor);
    if (localWet > 0.005) {
      col = mix(col, col * 0.82, localWet * 0.78);
      float streakNoise = fbm(vec2(uv.x * 68.0, uv.y * 8.5 - uTime * 0.08));
      float streak = smoothstep(0.54, 0.82, streakNoise) * localWet;
      float topSheen = smoothstep(0.72, 0.30, uv.y) * btnMask * localWet;
      float wetSpec = (streak * 0.095 + topSheen * 0.075) * (0.4 + 0.6 * btnMask);
      col += vec3(0.90, 0.93, 0.98) * wetSpec;
    }

    // Composite high-contrast crystalline frost over dark charcoal hardware
    if (frostDensity > 0.002) {
      vec3 iceShadow = vec3(0.76, 0.80, 0.85);
      vec3 iceBright = vec3(0.96, 0.98, 1.00);
      vec3 frostCol = mix(iceShadow, iceBright, clamp(veins * 0.70 + crystalFacet * 0.65, 0.0, 1.0));
      frostCol += vec3(1.0) * sparkle * 0.85;
      col = mix(col, frostCol, clamp(frostDensity * 0.86, 0.0, 0.86));
    }
  }

  // Physics-Simulated 3D Refracting Water Droplets (only evaluated inside the pod/fall band)
  if (inDropBand) {
    for (int i = 0; i < 64; i++) {
      if (i >= uDropCount) break;
      vec4 drop = uDrops[i];
      vec4 meta = uDropMeta[i];
      float dAlpha = meta.x;
      if (dAlpha <= 0.005) continue;

      vec2 center = drop.xy;
      float rad = drop.z;
      float elong = drop.w;

      vec2 diff = uv - center;
      if (abs(diff.x) > rad * 1.9 || abs(diff.y) > rad * elong * 2.2 + meta.y) continue;

      float trailLen = meta.y;
      if (trailLen > 0.002 && diff.y < 0.0 && diff.y > -trailLen) {
        float tProg = -diff.y / trailLen;
        float tw = rad * (0.48 - tProg * 0.25);
        float trailMask = (1.0 - smoothstep(tw * 0.3, tw, abs(diff.x))) * (1.0 - tProg) * smoothstep(0.3, 0.8, podMask);
        col += vec3(0.85, 0.90, 0.96) * trailMask * 0.09 * dAlpha;
      }

      vec2 p = diff;
      p.y /= elong;
      if (elong > 1.05 && p.y < 0.0) {
        float taper = 1.0 + (-p.y / rad) * min(0.45, (elong - 1.0) * 0.45);
        p.x *= taper;
      }

      float angle = atan(p.y, p.x);
      float wobble = 1.0 + 0.045 * sin(angle * 2.0 + meta.z * 6.28) + 0.03 * cos(angle * 3.0 - meta.z * 4.1);
      float dist = length(p) / (rad * wobble);

      vec2 sp = diff - vec2(rad * 0.16, rad * elong * 0.28);
      sp.y /= elong;
      float sDist = length(sp) / (rad * 1.08);
      if (sDist < 1.35 && dist >= 0.92) {
        float shadow = (1.0 - smoothstep(0.55, 1.32, sDist)) * 0.36 * dAlpha;
        col *= (1.0 - shadow);
      }

      if (dist < 1.0) {
        float edgeAA = 1.0 - smoothstep(0.90, 1.0, dist);
        vec2 nxy = p / (rad * wobble);
        float nz = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));
        vec3 N = normalize(vec3(nxy, nz * 1.15));

        float refractStrength = rad * 1.45;
        vec2 refUv = clamp(uv - N.xy * refractStrength, 0.001, 0.999);
        vec3 refracted = texture(uPodTex, refUv).rgb;

        float dropPod = texture(uMaskTex, refUv).r;
        refracted = mix(refracted, refracted * 0.86, dropPod * 0.55);

        float fresnel = pow(1.0 - nz, 2.2);
        vec3 dropCol = refracted * mix(1.02, 0.42, fresnel);

        float caustic = smoothstep(0.15, 0.85, nxy.y) * smoothstep(0.25, 0.90, dist) * (1.0 - smoothstep(0.86, 1.0, dist));
        dropCol += vec3(0.75, 0.82, 0.90) * caustic * mix(0.14, 0.24, dropPod);
        // Subtle cool-glass tint when falling through bright studio air so drop reads as clear water
        dropCol = mix(dropCol * vec3(0.88, 0.90, 0.92), dropCol, dropPod);

        vec3 L1 = normalize(vec3(-0.38, -0.52, 0.76));
        vec3 H1 = normalize(L1 + vec3(0.0, 0.0, 1.0));
        float spec1 = pow(max(dot(N, H1), 0.0), 64.0);
        float specBroad = pow(max(dot(N, H1), 0.0), 9.0) * 0.22;

        vec3 L2 = normalize(vec3(0.42, 0.58, 0.68));
        vec3 H2 = normalize(L2 + vec3(0.0, 0.0, 1.0));
        float spec2 = pow(max(dot(N, H2), 0.0), 42.0) * 0.35;

        dropCol += vec3(1.0, 1.0, 1.0) * (spec1 * 0.95 + specBroad + spec2);

        float rimDark = smoothstep(0.78, 0.98, dist) * 0.38;
        dropCol *= (1.0 - rimDark);

        col = mix(col, dropCol, edgeAA * dAlpha);
      }
    }
  }

  fragColor = vec4(col, 1.0);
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
  throw new Error("WebGL2 context unavailable");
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

const vao = gl.createVertexArray();
gl.bindVertexArray(vao);

const backdropCanvas = createBackdropCanvas();
const housingCanvas = createHousingCanvas();
const maskCanvas = createMaskCanvas();

const podCanvas = document.createElement("canvas");
podCanvas.width = SIZE;
podCanvas.height = SIZE;
const podCtx = podCanvas.getContext("2d");

const captureCanvas = document.createElement("canvas");
captureCanvas.width = SIZE;
captureCanvas.height = SIZE;
const captureCtx = captureCanvas.getContext("2d");

function createTexture(unit) {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

const podTex = createTexture(0);
const maskTex = createTexture(1);
gl.activeTexture(gl.TEXTURE1);
gl.bindTexture(gl.TEXTURE_2D, maskTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);

const loc = {
  uPodTex: gl.getUniformLocation(prog, "uPodTex"),
  uMaskTex: gl.getUniformLocation(prog, "uMaskTex"),
  uTime: gl.getUniformLocation(prog, "uTime"),
  uFrostProgress: gl.getUniformLocation(prog, "uFrostProgress"),
  uMeltProgress: gl.getUniformLocation(prog, "uMeltProgress"),
  uWetness: gl.getUniformLocation(prog, "uWetness"),
  uDryFactor: gl.getUniformLocation(prog, "uDryFactor"),
  uDropCount: gl.getUniformLocation(prog, "uDropCount"),
  uDrops: gl.getUniformLocation(prog, "uDrops[0]"),
  uDropMeta: gl.getUniformLocation(prog, "uDropMeta[0]"),
};

gl.uniform1i(loc.uPodTex, 0);
gl.uniform1i(loc.uMaskTex, 1);

const dropsUniformData = new Float32Array(MAX_DROPS * 4);
const dropMetaUniformData = new Float32Array(MAX_DROPS * 4);

let rng = mulberry32(20261218);

const cursorState = { x: -100, y: -100, opacity: 0, scale: 1 };

const state = {
  time: 0,
  defrostOn: false,
  coolOn: false,
  rockerTarget: -0.85,
  rockerTilt: -0.85,
  rockerVel: 0,

  defrostPress: 0,
  defrostPressTimer: 0,
  coolPress: 0,
  coolPressTimer: 0,

  defrostLed: 0,
  coolLed: 0,

  frostProgress: 0,
  meltProgress: 0,
  wetness: 0,
  dryFactor: 0,
  wasFrosted: false,

  dropsSpawned: false,
  drops: [],
};

function spawnMeltDroplets() {
  state.drops = [];
  rng = mulberry32(9334110);

  const lipZones = [
    { cx: 433, y: 516, spread: 48, count: 4 },
    { cx: 433, y: 730, spread: 54, count: 5 },
    { cx: 647, y: 730, spread: 54, count: 5 },
  ];
  for (const z of lipZones) {
    for (let i = 0; i < z.count; i++) {
      const t = z.count > 1 ? (i / (z.count - 1)) * 2 - 1 : 0;
      const x = z.cx + t * z.spread + (rng() - 0.5) * 12;
      const y = z.y - Math.abs(t) * 6 + (rng() - 0.5) * 5;
      state.drops.push({
        kind: "lip",
        x: x / SIZE,
        y: y / SIZE,
        r: (4.8 + rng() * 4.2) / SIZE,
        targetR: (6.0 + rng() * 4.5) / SIZE,
        vy: 0,
        elong: 1.0,
        alpha: 0,
        delay: 0.5 + rng() * 2.2,
        age: 0,
        trail: 0,
        seed: rng(),
        fallTrigger: i % 2 === 1 ? 2.6 + rng() * 3.5 : 99,
      });
    }
  }

  const slideCols = [
    368, 396, 424, 456, 492, 535, 582, 616, 650, 686, 718, 412, 634, 672,
  ];
  for (let i = 0; i < slideCols.length; i++) {
    const x = slideCols[i] + (rng() - 0.5) * 12;
    const startY = 365 + rng() * 235;
    state.drops.push({
      kind: "slider",
      x: x / SIZE,
      y: startY / SIZE,
      r: (5.5 + rng() * 3.0) / SIZE,
      targetR: (7.5 + rng() * 4.6) / SIZE,
      vy: 0,
      elong: 1.0,
      alpha: 0,
      delay: 0.4 + i * 0.34 + rng() * 0.4,
      age: 0,
      trail: 0,
      seed: rng(),
      slideDelay: 1.0 + rng() * 2.6,
      gravity: 0.042 + rng() * 0.038,
      detached: false,
    });
  }

  while (state.drops.length < MAX_DROPS) {
    const x = POD.x + 22 + rng() * (POD.w - 44);
    const y = POD.y + 22 + rng() * (POD.h - 44);
    const dx = Math.max(0, Math.abs(x - 540) - (POD.w * 0.5 - POD.r));
    const dy = Math.max(0, Math.abs(y - 540) - (POD.h * 0.5 - POD.r));
    if (dx * dx + dy * dy > (POD.r - 14) * (POD.r - 14)) continue;

    state.drops.push({
      kind: "bead",
      x: x / SIZE,
      y: y / SIZE,
      r: (2.2 + rng() * 3.2) / SIZE,
      targetR: (3.0 + rng() * 4.2) / SIZE,
      vy: 0,
      elong: 1.0,
      alpha: 0,
      delay: 0.25 + rng() * 2.8,
      age: 0,
      trail: 0,
      seed: rng(),
    });
  }
}

function stepSimulation(dt) {
  state.time += dt;

  if (state.defrostPressTimer > 0) {
    state.defrostPressTimer = Math.max(0, state.defrostPressTimer - dt);
  }
  state.defrostPress = lerp(
    state.defrostPress,
    state.defrostPressTimer > 0 ? 1 : 0,
    clamp(dt * 22, 0, 1),
  );

  if (state.coolPressTimer > 0) {
    state.coolPressTimer = Math.max(0, state.coolPressTimer - dt);
  }
  state.coolPress = lerp(
    state.coolPress,
    state.coolPressTimer > 0 ? 1 : 0,
    clamp(dt * 22, 0, 1),
  );

  state.defrostLed = lerp(
    state.defrostLed,
    state.defrostOn ? 1 : 0,
    clamp(dt * 10, 0, 1),
  );
  state.coolLed = lerp(
    state.coolLed,
    state.coolOn ? 1 : 0,
    clamp(dt * 10, 0, 1),
  );

  const accel =
    (state.rockerTarget - state.rockerTilt) * 150 - state.rockerVel * 18;
  state.rockerVel += accel * dt;
  state.rockerTilt = clamp(
    state.rockerTilt + state.rockerVel * dt,
    -1.05,
    1.05,
  );

  if (state.coolOn && !state.defrostOn) {
    state.frostProgress = clamp(state.frostProgress + dt * 0.145, 0, 1);
    if (state.frostProgress > 0.15) state.wasFrosted = true;
    state.meltProgress = clamp(state.meltProgress - dt * 0.25, 0, 1);
    state.wetness = clamp(state.wetness - dt * 0.35, 0, 1);
    state.dryFactor = 0;
  } else if (state.defrostOn) {
    state.dryFactor = 0;
    if (state.wasFrosted || state.frostProgress > 0.05) {
      state.meltProgress = clamp(state.meltProgress + dt * 0.185, 0, 1);
      state.wetness = clamp(state.wetness + dt * 0.32, 0, 1);
      if (!state.dropsSpawned && state.meltProgress > 0.08) {
        state.dropsSpawned = true;
        spawnMeltDroplets();
      }
    }
  } else {
    state.dryFactor = clamp(state.dryFactor + dt * 0.72, 0, 1);
    if (state.dryFactor >= 0.999) {
      state.frostProgress = 0;
      state.meltProgress = 0;
      state.wetness = 0;
      state.wasFrosted = false;
      state.dropsSpawned = false;
      state.drops = [];
    } else {
      state.frostProgress = clamp(state.frostProgress - dt * 0.65, 0, 1);
      state.wetness = clamp(state.wetness - dt * 0.65, 0, 1);
    }
  }

  const podBottomUv = (POD.y + POD.h) / SIZE;
  const evap = state.dryFactor;

  for (let i = 0; i < state.drops.length; i++) {
    const d = state.drops[i];
    d.age += dt;
    if (d.age < d.delay) continue;

    const liveT = d.age - d.delay;
    const appear = smoothstep(0, 0.85, liveT);
    d.r = lerp(d.r, d.targetR, clamp(dt * 1.4, 0, 1));
    d.alpha = appear * (1 - smoothstep(0.0, 0.95, evap));

    if (d.kind === "slider") {
      if (liveT > d.slideDelay) {
        const onPod = d.y < podBottomUv - 0.004;
        if (onPod) {
          const stickWave = 0.55 + 0.45 * Math.sin(d.y * 85.0 + d.seed * 12.0);
          d.vy = Math.min(0.11, d.vy + d.gravity * stickWave * dt);
          d.y += d.vy * dt;
          d.trail = Math.min(0.16, d.trail + d.vy * dt * 0.95);
          d.elong = lerp(
            d.elong,
            1.0 + clamp(d.vy * 8.5, 0, 0.85),
            clamp(dt * 8, 0, 1),
          );

          for (let j = 0; j < state.drops.length; j++) {
            if (i === j) continue;
            const o = state.drops[j];
            if (o.kind !== "bead" || o.alpha < 0.1) continue;
            const dx = o.x - d.x;
            const dy = o.y - d.y;
            const sumR = d.r + o.r;
            if (dx * dx + dy * dy < sumR * sumR * 0.85) {
              d.targetR = Math.min(
                13.5 / SIZE,
                Math.hypot(d.targetR, o.r * 0.72),
              );
              o.alpha = 0;
              o.delay = 9999;
            }
          }
        } else {
          d.detached = true;
          d.vy += 0.42 * dt;
          d.y += d.vy * dt;
          d.trail = Math.max(0, d.trail - dt * 0.35);
          d.elong = lerp(d.elong, 2.35, clamp(dt * 7, 0, 1));
          if (d.y > 0.96) {
            d.alpha *= Math.max(0, 1 - (d.y - 0.96) * 18);
          }
        }
      }
    } else if (d.kind === "lip") {
      if (liveT > d.fallTrigger) {
        d.vy += 0.28 * dt;
        d.y += d.vy * dt;
        d.elong = lerp(d.elong, 2.1, clamp(dt * 6, 0, 1));
        if (d.y > 0.96) d.alpha = 0;
      }
    }

    if (evap > 0.01) {
      d.r *= 1 - dt * 0.55;
    }
  }
}

function renderFrame() {
  podCtx.drawImage(backdropCanvas, 0, 0);
  podCtx.drawImage(housingCanvas, 0, 0);

  const duckYellow = [229, 187, 53];
  drawSquareKeycap(
    podCtx,
    WELLS.defrost,
    state.defrostPress,
    state.defrostLed,
    duckYellow,
    drawDefrostIcon,
  );
  drawSquareKeycap(
    podCtx,
    WELLS.cool,
    state.coolPress,
    state.coolLed,
    duckYellow,
    drawSnowflakeIcon,
  );
  drawRockerSwitch(podCtx, WELLS.rocker, state.rockerTilt);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, podTex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    podCanvas,
  );

  let activeCount = 0;
  for (let i = 0; i < state.drops.length && activeCount < MAX_DROPS; i++) {
    const d = state.drops[i];
    if (d.alpha <= 0.005) continue;
    const base = activeCount * 4;
    dropsUniformData[base] = d.x;
    dropsUniformData[base + 1] = d.y;
    dropsUniformData[base + 2] = d.r;
    dropsUniformData[base + 3] = d.elong;

    dropMetaUniformData[base] = d.alpha;
    dropMetaUniformData[base + 1] = d.trail;
    dropMetaUniformData[base + 2] = d.seed;
    dropMetaUniformData[base + 3] = d.detached ? 1 : 0;
    activeCount++;
  }

  gl.viewport(0, 0, SIZE, SIZE);
  gl.uniform1f(loc.uTime, state.time);
  gl.uniform1f(loc.uFrostProgress, state.frostProgress);
  gl.uniform1f(loc.uMeltProgress, state.meltProgress);
  gl.uniform1f(loc.uWetness, state.wetness);
  gl.uniform1f(loc.uDryFactor, state.dryFactor);
  gl.uniform1i(loc.uDropCount, activeCount);
  if (activeCount > 0) {
    gl.uniform4fv(loc.uDrops, dropsUniformData);
    gl.uniform4fv(loc.uDropMeta, dropMetaUniformData);
  }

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

function hitTest(x, y) {
  const inRect = (r) =>
    x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  if (inRect(WELLS.defrost)) return "defrost";
  if (inRect(WELLS.cool)) return "cool";
  if (inRect(WELLS.rocker)) {
    return y < WELLS.rocker.cy ? "rocker-top" : "rocker-bottom";
  }
  return null;
}

function triggerAction(target) {
  if (target === "defrost") {
    state.defrostOn = !state.defrostOn;
    state.defrostPressTimer = 0.14;
  } else if (target === "cool") {
    state.coolOn = !state.coolOn;
    state.coolPressTimer = 0.14;
  } else if (target === "rocker-top") {
    state.rockerTarget = -1.0;
  } else if (target === "rocker-bottom") {
    state.rockerTarget = 1.0;
  }
}

function canvasPointFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * SIZE,
    y: ((e.clientY - rect.top) / rect.height) * SIZE,
  };
}

canvas.addEventListener("pointermove", (e) => {
  const p = canvasPointFromEvent(e);
  canvas.style.cursor = hitTest(p.x, p.y) ? "pointer" : "default";
});

canvas.addEventListener("pointerdown", (e) => {
  const p = canvasPointFromEvent(e);
  const hit = hitTest(p.x, p.y);
  if (hit) triggerAction(hit);
});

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

window.__podDemo = {
  WELLS,
  state,
  triggerAction,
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
    state.defrostOn = false;
    state.coolOn = false;
    state.rockerTarget = -0.85;
    state.rockerTilt = -0.85;
    state.rockerVel = 0;
    state.defrostPress = 0;
    state.defrostPressTimer = 0;
    state.coolPress = 0;
    state.coolPressTimer = 0;
    state.defrostLed = 0;
    state.coolLed = 0;
    state.frostProgress = 0;
    state.meltProgress = 0;
    state.wetness = 0;
    state.dryFactor = 0;
    state.wasFrosted = false;
    state.dropsSpawned = false;
    state.drops = [];
    setDemoCursor(-100, -100, 0, 1);
    renderFrame();
  },
};

renderFrame();

if (!captureMode) {
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepSimulation(dt);
    renderFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
