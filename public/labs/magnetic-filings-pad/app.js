const SIZE = 1080;

const POD = { x: 246, y: 206, w: 588, h: 668, r: 64 };
const BEVEL = { x: 280, y: 240, w: 520, h: 432, r: 30 };
const TRAY = { x: 292, y: 252, w: 496, h: 408, r: 20 };
const TRAY_CX = TRAY.x + TRAY.w * 0.5;
const TRAY_CY = TRAY.y + TRAY.h * 0.5;

const SEAM_Y = 696;
const BTN_FIELD = { x: 284, y: 720, w: 244, h: 118, r: 26 };
const BTN_POLARITY = { x: 552, y: 720, w: 244, h: 118, r: 26 };

const BALL_R = 38;
const NUM_FILINGS = 7500;

const GRID_CELL = 8;
const GRID_W = Math.ceil(TRAY.w / GRID_CELL);
const GRID_H = Math.ceil(TRAY.h / GRID_CELL);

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

function sdRoundBoxJS(px, py, cx, cy, hx, hy, r) {
  const qx = Math.abs(px - cx) - (hx - r);
  const qy = Math.abs(py - cy) - (hy - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm2(x, y) {
  return (
    0.55 * valueNoise2D(x, y) +
    0.3 * valueNoise2D(x * 2.13 + 5.2, y * 2.13 + 1.7) +
    0.15 * valueNoise2D(x * 4.31 + 11.4, y * 4.31 + 7.9)
  );
}

function createStaticChassisCanvas() {
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d");

  const bgGrad = ctx.createRadialGradient(540, 390, 80, 540, 540, 860);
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
    POD.y + 40,
    20,
    540,
    POD.y + 180,
    420,
  );
  sheen.addColorStop(0, "rgba(255,255,255,0.055)");
  sheen.addColorStop(1, "rgba(255,255,255,0.0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(POD.x, POD.y, POD.w, POD.h);

  const rng = mulberry32(4112);
  const stipple = ctx.getImageData(POD.x, POD.y, POD.w, POD.h);
  const sd = stipple.data;
  for (let i = 0; i < sd.length; i += 4) {
    const g = (rng() - 0.5) * 7.0;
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
  roundRectPath(ctx, BEVEL.x, BEVEL.y, BEVEL.w, BEVEL.h, BEVEL.r);
  const bevGrad = ctx.createLinearGradient(0, BEVEL.y, 0, BEVEL.y + BEVEL.h);
  bevGrad.addColorStop(0, "#090A0C");
  bevGrad.addColorStop(0.12, "#0E0F12");
  bevGrad.addColorStop(0.88, "#16181C");
  bevGrad.addColorStop(1, "#25272C");
  ctx.fillStyle = bevGrad;
  ctx.fill();

  roundRectPath(
    ctx,
    BEVEL.x - 0.5,
    BEVEL.y - 0.5,
    BEVEL.w + 1,
    BEVEL.h + 1,
    BEVEL.r + 0.5,
  );
  const bevRim = ctx.createLinearGradient(0, BEVEL.y, 0, BEVEL.y + BEVEL.h);
  bevRim.addColorStop(0, "rgba(0,0,0,0.55)");
  bevRim.addColorStop(0.82, "rgba(255,255,255,0.03)");
  bevRim.addColorStop(1, "rgba(255,255,255,0.11)");
  ctx.strokeStyle = bevRim;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, TRAY.x, TRAY.y, TRAY.w, TRAY.h, TRAY.r);
  ctx.clip();

  const trayGrad = ctx.createRadialGradient(
    TRAY_CX - 30,
    TRAY_CY - 60,
    30,
    TRAY_CX,
    TRAY_CY,
    340,
  );
  trayGrad.addColorStop(0, "#F3F0EA");
  trayGrad.addColorStop(0.65, "#EDEAE3");
  trayGrad.addColorStop(1, "#E5E1D9");
  ctx.fillStyle = trayGrad;
  ctx.fillRect(TRAY.x, TRAY.y, TRAY.w, TRAY.h);

  const tRng = mulberry32(8821);
  const tImg = ctx.getImageData(TRAY.x, TRAY.y, TRAY.w, TRAY.h);
  const td = tImg.data;
  for (let i = 0; i < td.length; i += 4) {
    const g = (tRng() - 0.5) * 5.2;
    td[i] = clamp(td[i] + g, 0, 255);
    td[i + 1] = clamp(td[i + 1] + g, 0, 255);
    td[i + 2] = clamp(td[i + 2] + g * 0.95, 0, 255);
  }
  ctx.putImageData(tImg, TRAY.x, TRAY.y);

  ctx.strokeStyle = "rgba(28, 28, 25, 0.085)";
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(TRAY_CX - 14, TRAY_CY);
  ctx.lineTo(TRAY_CX + 14, TRAY_CY);
  ctx.moveTo(TRAY_CX, TRAY_CY - 14);
  ctx.lineTo(TRAY_CX, TRAY_CY + 14);
  ctx.stroke();

  ctx.strokeStyle = "rgba(28, 28, 25, 0.045)";
  ctx.beginPath();
  ctx.moveTo(TRAY.x + 28, TRAY_CY);
  ctx.lineTo(TRAY.x + TRAY.w - 28, TRAY_CY);
  ctx.moveTo(TRAY_CX, TRAY.y + 28);
  ctx.lineTo(TRAY_CX, TRAY.y + TRAY.h - 28);
  ctx.stroke();

  ctx.strokeStyle = "rgba(28, 28, 25, 0.11)";
  ctx.lineWidth = 1.1;
  const m = 18;
  const arm = 10;
  const corners = [
    [TRAY.x + m, TRAY.y + m, 1, 1],
    [TRAY.x + TRAY.w - m, TRAY.y + m, -1, 1],
    [TRAY.x + m, TRAY.y + TRAY.h - m, 1, -1],
    [TRAY.x + TRAY.w - m, TRAY.y + TRAY.h - m, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * arm);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * arm, cy);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(28, 28, 25, 0.08)";
  ctx.lineWidth = 1;
  for (let x = TRAY_CX - 192; x <= TRAY_CX + 192; x += 32) {
    const major = (x - TRAY_CX) % 64 === 0;
    const h = major ? 6 : 3.5;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, TRAY.y + 8);
    ctx.lineTo(x + 0.5, TRAY.y + 8 + h);
    ctx.moveTo(x + 0.5, TRAY.y + TRAY.h - 8);
    ctx.lineTo(x + 0.5, TRAY.y + TRAY.h - 8 - h);
    ctx.stroke();
  }

  const topAO = ctx.createLinearGradient(0, TRAY.y, 0, TRAY.y + 26);
  topAO.addColorStop(0, "rgba(10, 10, 12, 0.28)");
  topAO.addColorStop(0.35, "rgba(10, 10, 12, 0.11)");
  topAO.addColorStop(1, "rgba(10, 10, 12, 0.0)");
  ctx.fillStyle = topAO;
  ctx.fillRect(TRAY.x, TRAY.y, TRAY.w, 26);

  const leftAO = ctx.createLinearGradient(TRAY.x, 0, TRAY.x + 18, 0);
  leftAO.addColorStop(0, "rgba(10, 10, 12, 0.16)");
  leftAO.addColorStop(1, "rgba(10, 10, 12, 0.0)");
  ctx.fillStyle = leftAO;
  ctx.fillRect(TRAY.x, TRAY.y, 18, TRAY.h);

  const rightAO = ctx.createLinearGradient(
    TRAY.x + TRAY.w,
    0,
    TRAY.x + TRAY.w - 18,
    0,
  );
  rightAO.addColorStop(0, "rgba(10, 10, 12, 0.16)");
  rightAO.addColorStop(1, "rgba(10, 10, 12, 0.0)");
  ctx.fillStyle = rightAO;
  ctx.fillRect(TRAY.x + TRAY.w - 18, TRAY.y, 18, TRAY.h);

  const botAO = ctx.createLinearGradient(
    0,
    TRAY.y + TRAY.h,
    0,
    TRAY.y + TRAY.h - 14,
  );
  botAO.addColorStop(0, "rgba(10, 10, 12, 0.09)");
  botAO.addColorStop(1, "rgba(10, 10, 12, 0.0)");
  ctx.fillStyle = botAO;
  ctx.fillRect(TRAY.x, TRAY.y + TRAY.h - 14, TRAY.w, 14);

  roundRectPath(
    ctx,
    TRAY.x + 0.5,
    TRAY.y + 0.5,
    TRAY.w - 1,
    TRAY.h - 1,
    TRAY.r - 0.5,
  );
  ctx.strokeStyle = "rgba(8, 9, 11, 0.32)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "#090A0C";
  ctx.fillRect(POD.x + 20, SEAM_Y, POD.w - 40, 2);
  ctx.fillStyle = "rgba(255,255,255,0.065)";
  ctx.fillRect(POD.x + 20, SEAM_Y + 2, POD.w - 40, 1);
  ctx.restore();

  for (const b of [BTN_FIELD, BTN_POLARITY]) {
    ctx.save();
    roundRectPath(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, b.r + 3);
    ctx.fillStyle = "#08090B";
    ctx.fill();
    roundRectPath(ctx, b.x - 4.5, b.y - 4.5, b.w + 9, b.h + 9, b.r + 3.5);
    const wellRim = ctx.createLinearGradient(0, b.y - 4, 0, b.y + b.h + 4);
    wellRim.addColorStop(0, "rgba(0,0,0,0.6)");
    wellRim.addColorStop(0.8, "rgba(255,255,255,0.02)");
    wellRim.addColorStop(1, "rgba(255,255,255,0.09)");
    ctx.strokeStyle = wellRim;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  return c;
}

function drawDynamicControls(
  ctx,
  ledLevel,
  fieldPress,
  rockerTilt,
  polarityPress,
) {
  {
    const b = BTN_FIELD;
    const py = fieldPress * 2.2;

    ctx.save();
    roundRectPath(ctx, b.x, b.y + 3 - py * 0.6, b.w, b.h, b.r);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, b.x, b.y + py, b.w, b.h, b.r);
    ctx.clip();

    const capGrad = ctx.createLinearGradient(0, b.y + py, 0, b.y + b.h + py);
    capGrad.addColorStop(0, fieldPress > 0.2 ? "#212327" : "#282A2F");
    capGrad.addColorStop(0.18, "#202226");
    capGrad.addColorStop(0.85, "#17181C");
    capGrad.addColorStop(1, "#121316");
    ctx.fillStyle = capGrad;
    ctx.fillRect(b.x, b.y + py, b.w, b.h);

    const pill = ctx.createRadialGradient(
      b.x + b.w * 0.5,
      b.y + py + 18,
      10,
      b.x + b.w * 0.5,
      b.y + py + 58,
      145,
    );
    pill.addColorStop(0, "rgba(255,255,255,0.055)");
    pill.addColorStop(1, "rgba(255,255,255,0.0)");
    ctx.fillStyle = pill;
    ctx.fillRect(b.x, b.y + py, b.w, b.h);

    const ledCx = b.x + b.w * 0.5;
    const ledCy = b.y + py + 24;
    if (ledLevel > 0.005) {
      const bounce = ctx.createRadialGradient(
        ledCx,
        ledCy,
        3,
        ledCx,
        ledCy,
        76,
      );
      bounce.addColorStop(0, `rgba(229, 187, 53, ${0.28 * ledLevel})`);
      bounce.addColorStop(0.35, `rgba(229, 187, 53, ${0.09 * ledLevel})`);
      bounce.addColorStop(1, "rgba(229, 187, 53, 0.0)");
      ctx.fillStyle = bounce;
      ctx.fillRect(b.x, b.y + py, b.w, b.h);
    }

    roundRectPath(ctx, b.x + 1, b.y + py + 1, b.w - 2, b.h - 2, b.r - 1);
    const rim = ctx.createLinearGradient(0, b.y + py, 0, b.y + b.h + py);
    rim.addColorStop(0, "rgba(255,255,255,0.14)");
    rim.addColorStop(0.25, "rgba(255,255,255,0.03)");
    rim.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const lw = 24;
    const lh = 6;
    const lx = ledCx - lw * 0.5;
    const ly = ledCy - lh * 0.5;
    roundRectPath(ctx, lx - 1, ly - 1, lw + 2, lh + 2, 4);
    ctx.fillStyle = "#0B0C0E";
    ctx.fill();

    roundRectPath(ctx, lx, ly, lw, lh, 3);
    if (ledLevel > 0.005) {
      const r = Math.round(lerp(18, 229, ledLevel));
      const g = Math.round(lerp(19, 187, ledLevel));
      const bl = Math.round(lerp(22, 53, ledLevel));
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fill();

      roundRectPath(ctx, lx + 3, ly + 1.2, lw - 6, lh - 2.4, 2);
      ctx.fillStyle = `rgba(255, 240, 165, ${0.75 * ledLevel})`;
      ctx.fill();
    } else {
      ctx.fillStyle = "#121316";
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(lx + 3, ly + 1, lw - 6, 1);
    }

    const icx = b.x + b.w * 0.5;
    const icy = b.y + py + 58;
    ctx.strokeStyle =
      ledLevel > 0.5
        ? "rgba(246, 244, 236, 0.94)"
        : "rgba(228, 228, 224, 0.78)";
    ctx.lineWidth = 1.65;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.ellipse(
      icx,
      icy - 5.5,
      11.5,
      5.5,
      0,
      Math.PI * 0.12,
      Math.PI * 0.88,
      true,
    );
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(
      icx,
      icy + 5.5,
      11.5,
      5.5,
      0,
      -Math.PI * 0.12,
      -Math.PI * 0.88,
      false,
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(icx, icy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = ledLevel > 0.5 ? "#E5BB35" : "rgba(228, 228, 224, 0.82)";
    ctx.fill();

    ctx.fillStyle =
      ledLevel > 0.5
        ? "rgba(244, 242, 236, 0.92)"
        : "rgba(218, 218, 214, 0.74)";
    ctx.font =
      '600 12.5px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawTrackedText(ctx, "FIELD", icx, b.y + py + 93, 2.2);

    ctx.restore();
  }

  {
    const b = BTN_POLARITY;

    const tilt = clamp(rockerTilt, -1, 1);
    const py = polarityPress * 1.4;

    ctx.save();
    roundRectPath(ctx, b.x - tilt * 2.2, b.y + 3.5 + py, b.w, b.h, b.r);
    ctx.fillStyle = "rgba(0,0,0,0.62)";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, b.x, b.y + py, b.w, b.h, b.r);
    ctx.clip();

    const leftBright = lerp(34, 46, (tilt + 1) * 0.5);
    const rightBright = lerp(46, 34, (tilt + 1) * 0.5);
    const midBright = 32;

    const rockGrad = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
    rockGrad.addColorStop(
      0.0,
      `rgb(${leftBright}, ${leftBright + 2}, ${leftBright + 5})`,
    );
    rockGrad.addColorStop(
      0.48,
      `rgb(${midBright}, ${midBright + 1}, ${midBright + 4})`,
    );
    rockGrad.addColorStop(0.5, "#151619");
    rockGrad.addColorStop(
      0.52,
      `rgb(${midBright}, ${midBright + 1}, ${midBright + 4})`,
    );
    rockGrad.addColorStop(
      1.0,
      `rgb(${rightBright}, ${rightBright + 2}, ${rightBright + 5})`,
    );
    ctx.fillStyle = rockGrad;
    ctx.fillRect(b.x, b.y + py, b.w, b.h);

    const vGrad = ctx.createLinearGradient(0, b.y + py, 0, b.y + b.h + py);
    vGrad.addColorStop(0, "rgba(255,255,255,0.06)");
    vGrad.addColorStop(0.5, "rgba(0,0,0,0.0)");
    vGrad.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(b.x, b.y + py, b.w, b.h);

    if (Math.abs(tilt) > 0.05) {
      const raisedRight = tilt < 0;
      const hx = raisedRight ? b.x + b.w - 3 : b.x + 1;
      const hGrad = ctx.createLinearGradient(
        raisedRight ? b.x + b.w : b.x,
        0,
        raisedRight ? b.x + b.w - 28 : b.x + 28,
        0,
      );
      hGrad.addColorStop(0, `rgba(255,255,255,${0.16 * Math.abs(tilt)})`);
      hGrad.addColorStop(1, "rgba(255,255,255,0.0)");
      ctx.fillStyle = hGrad;
      ctx.fillRect(raisedRight ? b.x + b.w - 28 : b.x, b.y + py, 28, b.h);
      void hx;
    }

    const midX = b.x + b.w * 0.5;
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.fillRect(midX - 1, b.y + py + 12, 1.5, b.h - 24);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(midX + 0.5, b.y + py + 12, 1, b.h - 24);

    roundRectPath(ctx, b.x + 1, b.y + py + 1, b.w - 2, b.h - 2, b.r - 1);
    const rim = ctx.createLinearGradient(0, b.y + py, 0, b.y + b.h + py);
    rim.addColorStop(0, "rgba(255,255,255,0.13)");
    rim.addColorStop(0.3, "rgba(255,255,255,0.03)");
    rim.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const nActive = smoothstep(0.25, -0.25, tilt);
    const sActive = smoothstep(-0.25, 0.25, tilt);
    const nShift = (1 - nActive) * -1.5;
    const sShift = (1 - sActive) * -1.5;

    ctx.font =
      '600 18px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = `rgba(244, 242, 236, ${lerp(0.46, 0.94, nActive)})`;
    ctx.fillText("N", b.x + b.w * 0.25, b.y + py + 54 + nShift);

    ctx.fillStyle = `rgba(244, 242, 236, ${lerp(0.46, 0.94, sActive)})`;
    ctx.fillText("S", b.x + b.w * 0.75, b.y + py + 54 + sShift);

    const dotCol = (act) => {
      if (ledLevel > 0.05) {
        const r = Math.round(lerp(220, 229, ledLevel));
        const g = Math.round(lerp(220, 187, ledLevel));
        const bl = Math.round(lerp(215, 53, ledLevel));
        return `rgba(${r},${g},${bl},${act * 0.92})`;
      }
      return `rgba(225, 225, 220, ${act * 0.55})`;
    };

    if (nActive > 0.02) {
      ctx.beginPath();
      ctx.arc(b.x + b.w * 0.25, b.y + py + 76 + nShift, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = dotCol(nActive);
      ctx.fill();
    }
    if (sActive > 0.02) {
      ctx.beginPath();
      ctx.arc(b.x + b.w * 0.75, b.y + py + 76 + sShift, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = dotCol(sActive);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(210, 210, 206, 0.52)";
    ctx.font =
      '600 10.5px "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    drawTrackedText(ctx, "POLARITY", midX, b.y + py + 97, 2.0);

    ctx.restore();
  }
}

function drawTrackedText(ctx, text, cx, cy, tracking) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total =
    widths.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1);
  let x = cx - total * 0.5;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x + widths[i] * 0.5, cy);
    x += widths[i] + tracking;
  }
}

const BASE_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  vec2 p = pos[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const BASE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uBaseTex;
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  fragColor = texture(uBaseTex, uv);
}
`;

const FILING_VERT = `#version 300 es
precision highp float;

// Per-vertex quad corner in [-1, +1]
layout(location = 0) in vec2 aCorner;
// Per-instance filing attributes:
// aPosAng: (x, y, angle, length)
// aStyle:  (width, shade, lift, seed)
layout(location = 1) in vec4 aPosAng;
layout(location = 2) in vec4 aStyle;

uniform highp int uPass; // 0 = shadow, 1 = metallic body

out vec2 vLocal;   // local coordinates in px along (length, width)
out vec2 vHalf;    // (halfLen, halfWid)
out vec2 vScreen;  // 1080x1080 screen px
out float vAngle;
out float vShade;
out float vLift;
out float vSeed;

void main() {
  vec2 pos = aPosAng.xy;
  float ang = aPosAng.z;
  float len = aPosAng.w;
  float wid = aStyle.x;
  float shade = aStyle.y;
  float lift = aStyle.z;
  float seed = aStyle.w;

  // Slightly shorten visual length when standing upright in 3D whiskers near poles
  float effLen = len * (1.0 - 0.16 * lift);
  float halfLen = effLen * 0.5;
  float halfWid = wid * 0.5;

  // Pad quad for anti-aliasing and shadow softness
  float pad = (uPass == 0) ? 2.4 : 1.5;
  vec2 local = aCorner * vec2(halfLen + pad, halfWid + pad);

  float c = cos(ang);
  float s = sin(ang);
  vec2 rot = vec2(local.x * c - local.y * s, local.x * s + local.y * c);

  vec2 shadowOff = (uPass == 0) ? vec2(0.9 + lift * 1.1, 1.5 + lift * 1.8) : vec2(0.0);
  vec2 screen = pos + rot + shadowOff;

  vec2 ndc = vec2(screen.x / 540.0 - 1.0, 1.0 - screen.y / 540.0);
  gl_Position = vec4(ndc, 0.0, 1.0);

  vLocal = local;
  vHalf = vec2(halfLen, halfWid);
  vScreen = screen;
  vAngle = ang;
  vShade = shade;
  vLift = lift;
  vSeed = seed;
}
`;

const FILING_FRAG = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec2 vHalf;
in vec2 vScreen;
in float vAngle;
in float vShade;
in float vLift;
in float vSeed;

uniform highp int uPass;

out vec4 fragColor;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  // Clip strictly inside the recessed warm-ivory tray
  float dTray = sdRoundBox(vScreen - vec2(540.0, 456.0), vec2(248.0, 204.0), 20.0);
  if (dTray > 0.0) discard;
  float trayClip = 1.0 - smoothstep(-1.5, 0.2, dTray);

  // Tapered organic iron shaving SDF: narrower near tips, subtle organic asymmetry
  float u = clamp(vLocal.x / max(vHalf.x, 0.5), -1.0, 1.0);
  float taper = 1.0 - 0.58 * (u * u) + 0.10 * sin(u * 4.2 + vSeed * 12.0);
  float localHalfW = max(0.32, vHalf.y * taper);

  // Distance to tapered capsule-needle
  float dx = max(abs(vLocal.x) - vHalf.x * 0.88, 0.0);
  float dy = abs(vLocal.y);
  float dist = length(vec2(dx, max(dy - localHalfW, 0.0)));
  if (dx == 0.0 && dy < localHalfW) {
    dist = dy - localHalfW;
  }

  if (uPass == 0) {
    // Soft grounded contact shadow onto matte-ivory tray
    float alpha = (1.0 - smoothstep(-0.3, 1.55, dist)) * 0.23 * trayClip;
    if (alpha < 0.005) discard;
    fragColor = vec4(0.08, 0.075, 0.065, alpha);
    return;
  }

  // Pass 1: Crisp metallic graphite shaving body
  float alpha = (1.0 - smoothstep(-0.45, 0.55, dist)) * trayClip;
  if (alpha < 0.01) discard;

  // Cylindrical cross-section across shaving width for metallic micro-bevel
  float ny = clamp(vLocal.y / max(localHalfW, 0.35), -1.0, 1.0);
  float nz = sqrt(max(0.05, 1.0 - ny * ny));

  // Rotate local cross-section normal into studio space
  float ca = cos(vAngle);
  float sa = sin(vAngle);
  // Perpendicular to filing axis in 2D is (-sa, ca)
  vec3 N = normalize(vec3(-sa * ny * 0.78, ca * ny * 0.78, nz));

  // Overhead studio softbox light (slightly top-left)
  vec3 L = normalize(vec3(-0.26, -0.58, 0.77));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, H), 0.0), 16.0);

  // Anisotropic metallic glint along the filing's faceted edge
  float orientGlint = pow(abs(sin(vAngle - 0.42)), 3.0) * (0.45 + 0.55 * vSeed);

  // Dark metallic graphite palette (#16171A .. #2E3138)
  vec3 baseCol = mix(vec3(0.075, 0.078, 0.088), vec3(0.155, 0.162, 0.178), vShade);
  vec3 col = baseCol * (0.58 + 0.62 * diff);

  // Crisp subtle studio metallic specular glint
  float glintAmt = (0.14 + 0.24 * orientGlint + 0.22 * vLift) * spec;
  col += vec3(0.58, 0.60, 0.64) * glintAmt;

  // Slight rich darkening at the base of dense upright pole whiskers
  col *= (1.0 - 0.14 * vLift * (1.0 - nz));

  fragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}
`;

const BALL_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
uniform vec2 uBallPos;
uniform float uExtent;
out vec2 vScreen;
void main() {
  vec2 screen = uBallPos + aCorner * uExtent;
  vec2 ndc = vec2(screen.x / 540.0 - 1.0, 1.0 - screen.y / 540.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  vScreen = screen;
}
`;

const BALL_FRAG = `#version 300 es
precision highp float;

in vec2 vScreen;
uniform vec2 uBallPos;
uniform float uBallR;
uniform float uDipoleAngle; // radians, direction of North pole in XY tray plane
uniform vec2 uRollPhase;    // subtle micro-texture roll
uniform float uFieldLevel;  // 0..1

out vec4 fragColor;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - (b - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Analytical studio environment map for solid mirror-polished chrome steel bearing
vec3 sampleStudioEnv(vec3 R) {
  // Smooth continuous studio dome: dark gunmetal horizon, bright overhead softbox, subtle warm lower bounce
  float z = R.z;
  // Base studio metallic tonal gradient (no hard banding!)
  vec3 col = mix(vec3(0.22, 0.23, 0.25), vec3(0.56, 0.58, 0.61), smoothstep(-0.15, 0.85, z));

  // Rich dark charcoal studio horizon reflection (reflecting the matte-black Braun chassis)
  float darkBand = exp(-pow((z - 0.14) / 0.24, 2.0));
  col = mix(col, vec3(0.065, 0.070, 0.080), darkBand * 0.86);

  // Subtle warm-ivory lower tray bounce (only on deep underside reflection z < -0.18)
  float trayBounce = smoothstep(-0.10, -0.68, z);
  col = mix(col, vec3(0.64, 0.61, 0.55), trayBounce * 0.68);

  // Primary overhead studio softbox (large, crisp, slightly upper-left)
  // Rectangular softbox projection on upper dome
  vec2 sb = R.xy / max(R.z + 0.35, 0.35);
  vec2 sbBoxD = abs(sb - vec2(-0.24, -0.32)) - vec2(0.32, 0.22);
  float sbSdf = length(max(sbBoxD, 0.0)) + min(max(sbBoxD.x, sbBoxD.y), 0.0);
  float softbox = (1.0 - smoothstep(-0.05, 0.13, sbSdf)) * smoothstep(0.18, 0.45, z);
  col = mix(col, vec3(0.99, 0.99, 0.98), softbox * 0.96);

  // Secondary crisp narrow studio rim light (lower-right / right edge catch)
  vec2 stBoxD = abs(sb - vec2(0.66, 0.12)) - vec2(0.09, 0.34);
  float stSdf = length(max(stBoxD, 0.0)) + min(max(stBoxD.x, stBoxD.y), 0.0);
  float strip = (1.0 - smoothstep(-0.04, 0.14, stSdf)) * smoothstep(0.02, 0.30, z);
  col = mix(col, vec3(0.84, 0.86, 0.89), strip * 0.52);

  return col;
}

void main() {
  // Clip cleanly to recessed tray
  float dTray = sdRoundBox(vScreen - vec2(540.0, 456.0), vec2(248.0, 204.0), 20.0);
  if (dTray > 0.0) discard;
  float trayClip = 1.0 - smoothstep(-1.5, 0.2, dTray);

  vec2 d = vScreen - uBallPos;
  float r = length(d);

  // 1) Grounded contact AO + soft overhead studio cast shadow underneath the sphere
  vec2 castOff = d - vec2(6.5, 13.5);
  float castR = length(castOff);
  float castShadow = (1.0 - smoothstep(uBallR * 0.55, uBallR * 1.48, castR)) * 0.28;

  vec2 contactOff = d - vec2(1.5, 3.2);
  float contactR = length(contactOff);
  float contactShadow = (1.0 - smoothstep(uBallR * 0.72, uBallR * 1.08, contactR)) * 0.46;

  float shadowAlpha = clamp(castShadow + contactShadow, 0.0, 0.58) * trayClip;

  // Outside sphere: render pure shadow
  if (r > uBallR + 1.2) {
    if (shadowAlpha < 0.004) discard;
    fragColor = vec4(0.05, 0.05, 0.055, shadowAlpha);
    return;
  }

  // 2) Analytical 3D Sphere
  float rNorm = r / uBallR;
  float sphereMask = (1.0 - smoothstep(0.968, 1.012, rNorm)) * trayClip;

  float rr = min(rNorm, 0.9995);
  vec2 uv = d / uBallR;
  float nz = sqrt(max(0.0, 1.0 - rr * rr));
  vec3 N = normalize(vec3(uv.x, uv.y, nz));

  // Local sphere coordinates aligned with dipole axis (xLocal = +1 at North pole, -1 at South pole)
  float cd = cos(uDipoleAngle);
  float sd = sin(uDipoleAngle);
  float xLoc = N.x * cd + N.y * sd;
  float yLoc = -N.x * sd + N.y * cd;

  // Precision-machined hairline equatorial groove (xLoc ≈ 0)
  float eqGroove = 1.0 - smoothstep(0.009, 0.024, abs(xLoc));

  // Sleek precision-machined duck-beak yellow (#E5BB35) North-pole indicator ring
  float bandDist = abs(xLoc - 0.61) - 0.046;
  float yellowBand = 1.0 - smoothstep(-0.010, 0.014, bandDist);
  float bandEdge = (1.0 - smoothstep(0.0, 0.020, abs(bandDist))) * (1.0 - yellowBand * 0.7);

  // Micro radial brushed-steel anisotropy
  float brushNoise = sin(xLoc * 160.0 + sin(yLoc * 24.0 + uRollPhase.x) * 1.2) * 0.010;
  vec3 Nb = normalize(N + vec3(cd, sd, 0.0) * (brushNoise + eqGroove * 0.12 * sign(xLoc)));

  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 R = reflect(-V, Nb);
  float ndotv = max(dot(Nb, V), 0.0);

  // Polished machined chrome steel reflection (crisp mirror + subtle satin sheen)
  vec3 envSharp = sampleStudioEnv(R);
  vec3 envSoft = sampleStudioEnv(normalize(mix(R, Nb, 0.38)));
  vec3 steelCol = mix(envSoft, envSharp, 0.76) * vec3(0.95, 0.965, 0.99);

  // Studio key specular + subtle dark silhouette contact rim (prevents pale ring illusion!)
  vec3 L = normalize(vec3(-0.34, -0.52, 0.78));
  vec3 H = normalize(L + V);
  float specKey = pow(max(dot(Nb, H), 0.0), 72.0);
  steelCol += vec3(1.0, 0.995, 0.98) * specKey * 0.55;

  // Crisp metallic edge darkening right at the grazing perimeter so it reads as solid heavy chrome
  float grazingDark = smoothstep(0.82, 0.99, rNorm);
  steelCol *= (1.0 - grazingDark * 0.42);

  // Darken equatorial machined groove
  steelCol *= (1.0 - eqGroove * 0.50);

  // Duck-beak yellow (#E5BB35) satin-anodized inlaid pole indicator ring
  if (yellowBand > 0.005 || bandEdge > 0.005) {
    float diffY = max(dot(N, L), 0.0);
    float specY = pow(max(dot(N, H), 0.0), 32.0);
    vec3 yellowBase = vec3(0.898, 0.733, 0.208); // #E5BB35
    vec3 yellowLit = yellowBase * (0.46 + 0.70 * diffY) + vec3(1.0, 0.95, 0.76) * specY * 0.38;
    yellowLit = mix(yellowLit, envSoft * yellowBase * 1.35, 0.16);
    yellowLit *= (0.94 + 0.12 * uFieldLevel);
    steelCol = mix(steelCol, steelCol * 0.42, bandEdge * 0.78);
    steelCol = mix(steelCol, yellowLit, yellowBand);
  }

  // Subtle ambient occlusion right at the silhouette edge so sphere seats crisply
  float rimAO = smoothstep(1.0, 0.84, rNorm);
  steelCol *= (0.82 + 0.18 * rimAO);

  // Composite sphere cleanly over its shadow edge
  vec3 shadowCol = vec3(0.05, 0.05, 0.055);
  float outAlpha = sphereMask + shadowAlpha * (1.0 - sphereMask);
  vec3 outCol = (steelCol * sphereMask + shadowCol * shadowAlpha * (1.0 - sphereMask)) / max(outAlpha, 0.0001);

  fragColor = vec4(clamp(outCol, 0.0, 1.0), outAlpha);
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

if (!gl) throw new Error("WebGL2 not available");

function compileShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error("Shader compile error: " + gl.getShaderInfoLog(s));
  }
  return s;
}

function linkProgram(vSrc, fSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vSrc));
  gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error("Program link error: " + gl.getProgramInfoLog(p));
  }
  return p;
}

const baseProg = linkProgram(BASE_VERT, BASE_FRAG);
const filingProg = linkProgram(FILING_VERT, FILING_FRAG);
const ballProg = linkProgram(BALL_VERT, BALL_FRAG);

const staticChassisCanvas = createStaticChassisCanvas();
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

gl.useProgram(baseProg);
gl.uniform1i(gl.getUniformLocation(baseProg, "uBaseTex"), 0);

const quadVerts = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);

const filingVao = gl.createVertexArray();
gl.bindVertexArray(filingVao);

const quadBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

const instData = new Float32Array(NUM_FILINGS * 8);
const instBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
gl.bufferData(gl.ARRAY_BUFFER, instData.byteLength, gl.DYNAMIC_DRAW);

gl.enableVertexAttribArray(1);
gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
gl.vertexAttribDivisor(1, 1);

gl.enableVertexAttribArray(2);
gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
gl.vertexAttribDivisor(2, 1);

gl.bindVertexArray(null);

const ballVao = gl.createVertexArray();
gl.bindVertexArray(ballVao);
gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindVertexArray(null);

const uFilingPass = gl.getUniformLocation(filingProg, "uPass");
const uBallPos = gl.getUniformLocation(ballProg, "uBallPos");
const uBallR = gl.getUniformLocation(ballProg, "uBallR");
const uDipoleAngle = gl.getUniformLocation(ballProg, "uDipoleAngle");
const uRollPhase = gl.getUniformLocation(ballProg, "uRollPhase");
const uFieldLevel = gl.getUniformLocation(ballProg, "uFieldLevel");

const fx = new Float32Array(NUM_FILINGS);
const fy = new Float32Array(NUM_FILINGS);
const fvx = new Float32Array(NUM_FILINGS);
const fvy = new Float32Array(NUM_FILINGS);
const fang = new Float32Array(NUM_FILINGS);
const fomg = new Float32Array(NUM_FILINGS);
const flen = new Float32Array(NUM_FILINGS);
const fwid = new Float32Array(NUM_FILINGS);
const fshade = new Float32Array(NUM_FILINGS);
const flift = new Float32Array(NUM_FILINGS);
const finertia = new Float32Array(NUM_FILINGS);
const fseed = new Float32Array(NUM_FILINGS);
const fbandOff = new Float32Array(NUM_FILINGS);

const densityGrid = new Float32Array(GRID_W * GRID_H);

const state = {
  time: 0,
  fieldOn: false,
  fieldLevel: 0.0,
  ledLevel: 0.0,
  fieldPress: 0.0,

  polarity: -1, // -1 = N (dipoleAngle = Math.PI, N on left), +1 = S (dipoleAngle = 0, N on right)
  rockerTilt: -1.0,
  rockerVel: 0.0,
  polarityPress: 0.0,

  dipoleAngle: Math.PI,
  dipoleTarget: Math.PI,
  dipoleVel: 0.0,

  ballX: TRAY_CX,
  ballY: TRAY_CY,
  ballTargetX: TRAY_CX,
  ballTargetY: TRAY_CY,
  ballVx: 0,
  ballVy: 0,
  ballDragging: false,
  rollX: 0,
  rollY: 0,

  controlsDirty: true,
};

const cursorState = { x: -100, y: -100, opacity: 0, scale: 1 };

function clampBallToTray(x, y) {
  const pad = BALL_R + 14;
  const cx = clamp(x, TRAY.x + pad, TRAY.x + TRAY.w - pad);
  const cy = clamp(y, TRAY.y + pad, TRAY.y + TRAY.h - pad);
  return [cx, cy];
}

function initFilings(seed = 20261218) {
  const rng = mulberry32(seed);
  const margin = 10;
  let i = 0;
  let guard = 0;

  while (i < NUM_FILINGS && guard < NUM_FILINGS * 20) {
    guard++;
    const px = TRAY.x + margin + rng() * (TRAY.w - margin * 2);
    const py = TRAY.y + margin + rng() * (TRAY.h - margin * 2);

    const dTray = sdRoundBoxJS(
      px,
      py,
      TRAY_CX,
      TRAY_CY,
      TRAY.w * 0.5 - 8,
      TRAY.h * 0.5 - 8,
      TRAY.r - 6,
    );
    if (dTray > 0) continue;

    const dx = px - TRAY_CX;
    const dy = py - TRAY_CY;
    const dist = Math.hypot(dx, dy);
    if (dist < BALL_R + 4.5) continue;

    const nx = (px - TRAY.x) / 95.0;
    const ny = (py - TRAY.y) / 95.0;
    const n = fbm2(nx + 3.1, ny + 7.4);
    const rx = (px - TRAY_CX) / (TRAY.w * 0.52);
    const ry = (py - TRAY_CY) / (TRAY.h * 0.52);
    const radial = 1.0 - 0.34 * (rx * rx + ry * ry);
    const acceptProb = clamp((0.36 + 0.85 * n) * radial, 0.12, 0.98);
    if (rng() > acceptProb) continue;

    fx[i] = px;
    fy[i] = py;
    fvx[i] = 0;
    fvy[i] = 0;
    fang[i] = rng() * Math.PI * 2;
    fomg[i] = 0;

    const uLen = rng();
    if (uLen < 0.16) {
      flen[i] = 2.0 + rng() * 1.6;
      fwid[i] = 0.85 + rng() * 0.45;
    } else {
      flen[i] = 3.9 + Math.pow(rng(), 1.35) * 5.6;
      fwid[i] = 0.82 + rng() * 0.72;
    }

    fshade[i] = rng();
    flift[i] = 0;
    finertia[i] = 0.72 + rng() * 0.65;
    fseed[i] = rng();
    fbandOff[i] = (rng() - 0.5) * 0.22;
    i++;
  }
}

function resetSimulation() {
  state.time = 0;
  state.fieldOn = false;
  state.fieldLevel = 0;
  state.ledLevel = 0;
  state.fieldPress = 0;
  state.polarity = -1;
  state.rockerTilt = -1.0;
  state.rockerVel = 0;
  state.polarityPress = 0;
  state.dipoleAngle = Math.PI;
  state.dipoleTarget = Math.PI;
  state.dipoleVel = 0;
  state.ballX = TRAY_CX;
  state.ballY = TRAY_CY;
  state.ballTargetX = TRAY_CX;
  state.ballTargetY = TRAY_CY;
  state.ballVx = 0;
  state.ballVy = 0;
  state.ballDragging = false;
  state.rollX = 0;
  state.rollY = 0;
  state.controlsDirty = true;

  initFilings(20261218);
  syncInstanceBuffer();
}

function setFieldOn(on) {
  if (state.fieldOn !== on) {
    state.fieldOn = on;
    state.controlsDirty = true;
  }
}

function toggleField() {
  setFieldOn(!state.fieldOn);
}

function flipPolarity() {
  state.polarity = -state.polarity;

  state.dipoleTarget += Math.PI;
  state.controlsDirty = true;
}

function stepSimulation(dt) {
  state.time += dt;

  const prevLed = state.ledLevel;
  const prevTilt = state.rockerTilt;
  const prevFP = state.fieldPress;
  const prevPP = state.polarityPress;

  const targetField = state.fieldOn ? 1.0 : 0.0;
  const fieldRate = state.fieldOn ? 3.8 : 2.6;
  state.fieldLevel = lerp(
    state.fieldLevel,
    targetField,
    clamp(dt * fieldRate, 0, 1),
  );
  state.ledLevel = lerp(state.ledLevel, targetField, clamp(dt * 12.0, 0, 1));

  const rockerTarget = state.polarity;
  const rAcc =
    (rockerTarget - state.rockerTilt) * 140.0 - state.rockerVel * 17.5;
  state.rockerVel += rAcc * dt;
  state.rockerTilt = clamp(
    state.rockerTilt + state.rockerVel * dt,
    -1.04,
    1.04,
  );

  const dAcc =
    (state.dipoleTarget - state.dipoleAngle) * 9.5 - state.dipoleVel * 5.4;
  state.dipoleVel += dAcc * dt;
  state.dipoleAngle += state.dipoleVel * dt;

  state.fieldPress = Math.max(0, state.fieldPress - dt * 6.0);
  state.polarityPress = Math.max(0, state.polarityPress - dt * 6.0);

  if (
    Math.abs(state.ledLevel - prevLed) > 0.001 ||
    Math.abs(state.rockerTilt - prevTilt) > 0.001 ||
    Math.abs(state.fieldPress - prevFP) > 0.001 ||
    Math.abs(state.polarityPress - prevPP) > 0.001
  ) {
    state.controlsDirty = true;
  }

  const [tx, ty] = clampBallToTray(state.ballTargetX, state.ballTargetY);
  const prevBx = state.ballX;
  const prevBy = state.ballY;
  const follow = state.ballDragging
    ? clamp(dt * 18.0, 0, 1)
    : clamp(dt * 10.0, 0, 1);
  state.ballX = lerp(state.ballX, tx, follow);
  state.ballY = lerp(state.ballY, ty, follow);
  state.ballVx = (state.ballX - prevBx) / Math.max(dt, 0.001);
  state.ballVy = (state.ballY - prevBy) / Math.max(dt, 0.001);
  state.rollX += (state.ballX - prevBx) * 0.04;
  state.rollY += (state.ballY - prevBy) * 0.04;

  densityGrid.fill(0);
  const invCell = 1.0 / GRID_CELL;
  for (let i = 0; i < NUM_FILINGS; i++) {
    const gx = clamp(((fx[i] - TRAY.x) * invCell) | 0, 0, GRID_W - 1);
    const gy = clamp(((fy[i] - TRAY.y) * invCell) | 0, 0, GRID_H - 1);
    densityGrid[gy * GRID_W + gx] += 1.0;
  }

  const bx = state.ballX;
  const by = state.ballY;
  const bvx = state.ballVx;
  const bvy = state.ballVy;
  const mx = Math.cos(state.dipoleAngle);
  const my = Math.sin(state.dipoleAngle);
  const F = state.fieldLevel;
  const minR = BALL_R + 1.6;
  const trayMinX = TRAY.x + 8;
  const trayMaxX = TRAY.x + TRAY.w - 8;
  const trayMinY = TRAY.y + 8;
  const trayMaxY = TRAY.y + TRAY.h - 8;
  const halfW = TRAY.w * 0.5 - 7;
  const halfH = TRAY.h * 0.5 - 7;
  const cornerR = TRAY.r - 5;

  const isRelaxing = !state.fieldOn && F > 0.005;

  for (let i = 0; i < NUM_FILINGS; i++) {
    let px = fx[i];
    let py = fy[i];
    let vx = fvx[i];
    let vy = fvy[i];
    let ang = fang[i];
    let omg = fomg[i];

    const dx = px - bx;
    const dy = py - by;
    let r2 = dx * dx + dy * dy;
    let r = Math.sqrt(r2);
    if (r < 0.001) r = 0.001;
    const invR = 1.0 / r;
    const rx = dx * invR;
    const ry = dy * invR;

    if (F > 0.002) {
      const mDotR = mx * rx + my * ry;
      const Bx = 3.0 * mDotR * rx - mx;
      const By = 3.0 * mDotR * ry - my;
      const Bnorm = Math.sqrt(Bx * Bx + By * By) + 1e-6;
      const bDirX = Bx / Bnorm;
      const bDirY = By / Bnorm;

      const rn = r / BALL_R;

      const fieldReach =
        (1.0 / (0.28 + 0.16 * rn * rn)) * (0.55 + 0.45 * Bnorm * 0.5);
      const localF = F * Math.min(2.2, fieldReach);

      const targetAng = Math.atan2(By, Bx);
      let diff = targetAng - ang;

      diff = diff - Math.PI * Math.round(diff / Math.PI);

      const inertia = finertia[i];
      const torque = (diff * (28.0 + 46.0 * localF) * F) / inertia;
      omg += (torque - omg * 9.5) * dt;
      ang += omg * dt;

      const poleBias = 0.18 + 0.82 * (mDotR * mDotR);
      if (r < 225.0) {
        const pullFalloff = Math.exp(-(r - BALL_R) * 0.0175);
        const pullMag = (F * poleBias * pullFalloff * 185.0) / inertia;
        vx -= rx * pullMag * dt;
        vy -= ry * pullMag * dt;
      }

      if (r < 135.0) {
        const signPole = mDotR >= 0 ? 1.0 : -1.0;

        const tx = signPole * mx - mDotR * rx * signPole;
        const ty = signPole * my - mDotR * ry * signPole;
        const tangFalloff = Math.exp(-(r - BALL_R) * 0.028);
        const tangMag = (F * tangFalloff * 135.0) / inertia;
        vx += tx * tangMag * dt;
        vy += ty * tangMag * dt;
      }

      const sin2 = Math.max(0.0, 1.0 - mDotR * mDotR);
      const psi = sin2 / (rn + 0.15);

      const bandCoord = Math.log(psi + 0.035) * 4.65 + fbandOff[i];
      const bandForce = -Math.sin(bandCoord * Math.PI * 2.0);

      const perpX = -bDirY;
      const perpY = bDirX;

      const gPsiX = 2.0 * mDotR * (mDotR * rx - mx) - sin2 * rx;
      const gPsiY = 2.0 * mDotR * (mDotR * ry - my) - sin2 * ry;
      const gLen = Math.hypot(gPsiX, gPsiY) + 1e-5;
      const chainEnvelope =
        smoothstep(BALL_R + 6.0, BALL_R + 28.0, r) *
        (1.0 - smoothstep(170.0, 290.0, r));
      const chainMag = (F * chainEnvelope * bandForce * 52.0) / inertia;
      vx += (gPsiX / gLen) * chainMag * dt;
      vy += (gPsiY / gLen) * chainMag * dt;
      void perpX;
      void perpY;

      const targetLift = clamp(
        F * poleBias * Math.exp(-(r - BALL_R) * 0.045) * 1.15,
        0,
        1,
      );
      flift[i] = lerp(flift[i], targetLift, clamp(dt * 8.0, 0, 1));
    } else {
      omg *= Math.max(0, 1.0 - dt * 11.0);
      ang += omg * dt;
      flift[i] = lerp(flift[i], 0.0, clamp(dt * 5.0, 0, 1));
    }

    if (isRelaxing) {
      const relaxKick = (1.0 - F) * F * 4.0;
      const sgn = fseed[i] > 0.5 ? 1.0 : -1.0;
      omg += sgn * relaxKick * (0.55 + fseed[i] * 1.1) * dt * 5.5;

      if (r < BALL_R + 32.0) {
        vx += rx * relaxKick * 42.0 * dt;
        vy += ry * relaxKick * 42.0 * dt;
      }
    }

    const gx = clamp(((px - TRAY.x) * invCell) | 0, 1, GRID_W - 2);
    const gy = clamp(((py - TRAY.y) * invCell) | 0, 1, GRID_H - 2);
    const rhoC = densityGrid[gy * GRID_W + gx];
    if (rhoC > 3.2) {
      const rhoL = densityGrid[gy * GRID_W + (gx - 1)];
      const rhoR = densityGrid[gy * GRID_W + (gx + 1)];
      const rhoU = densityGrid[(gy - 1) * GRID_W + gx];
      const rhoD = densityGrid[(gy + 1) * GRID_W + gx];
      const excess = Math.min(rhoC - 3.2, 16.0);
      const repScale = 22.0 + excess * 3.6;
      vx -= (rhoR - rhoL) * repScale * dt;
      vy -= (rhoD - rhoU) * repScale * dt;
    }

    const damp = Math.exp(-dt * 8.2);
    vx *= damp;
    vy *= damp;

    px += vx * dt;
    py += vy * dt;

    const ndx = px - bx;
    const ndy = py - by;
    const nr = Math.hypot(ndx, ndy);
    if (nr < minR) {
      const nInv = 1.0 / Math.max(nr, 0.001);
      const nrx = ndx * nInv;
      const nry = ndy * nInv;
      px = bx + nrx * minR;
      py = by + nry * minR;

      vx = vx * 0.4 + bvx * 0.28 + nrx * 18.0;
      vy = vy * 0.4 + bvy * 0.28 + nry * 18.0;
    }

    if (px < trayMinX) {
      px = trayMinX;
      vx = Math.abs(vx) * 0.2;
    } else if (px > trayMaxX) {
      px = trayMaxX;
      vx = -Math.abs(vx) * 0.2;
    }
    if (py < trayMinY) {
      py = trayMinY;
      vy = Math.abs(vy) * 0.2;
    } else if (py > trayMaxY) {
      py = trayMaxY;
      vy = -Math.abs(vy) * 0.2;
    }

    const dCorner = sdRoundBoxJS(
      px,
      py,
      TRAY_CX,
      TRAY_CY,
      halfW,
      halfH,
      cornerR,
    );
    if (dCorner > 0) {
      const toCx = TRAY_CX - px;
      const toCy = TRAY_CY - py;
      const toLen = Math.hypot(toCx, toCy) + 1e-5;
      px += (toCx / toLen) * (dCorner + 0.5);
      py += (toCy / toLen) * (dCorner + 0.5);
    }

    fx[i] = px;
    fy[i] = py;
    fvx[i] = vx;
    fvy[i] = vy;
    fang[i] = ang;
    fomg[i] = omg;
  }
}

function syncInstanceBuffer() {
  for (let i = 0; i < NUM_FILINGS; i++) {
    const o = i * 8;
    instData[o + 0] = fx[i];
    instData[o + 1] = fy[i];
    instData[o + 2] = fang[i];
    instData[o + 3] = flen[i];
    instData[o + 4] = fwid[i];
    instData[o + 5] = fshade[i];
    instData[o + 6] = flift[i];
    instData[o + 7] = fseed[i];
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData);
}

function renderFrame() {
  if (state.controlsDirty) {
    baseCtx.drawImage(staticChassisCanvas, 0, 0);
    drawDynamicControls(
      baseCtx,
      state.ledLevel,
      state.fieldPress,
      state.rockerTilt,
      state.polarityPress,
    );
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
    state.controlsDirty = false;
  }

  syncInstanceBuffer();

  gl.viewport(0, 0, SIZE, SIZE);
  gl.disable(gl.DEPTH_TEST);

  gl.disable(gl.BLEND);
  gl.useProgram(baseProg);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  gl.useProgram(filingProg);
  gl.bindVertexArray(filingVao);

  gl.uniform1i(uFilingPass, 0);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, NUM_FILINGS);

  gl.uniform1i(uFilingPass, 1);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, NUM_FILINGS);

  gl.useProgram(ballProg);
  gl.bindVertexArray(ballVao);
  gl.uniform2f(uBallPos, state.ballX, state.ballY);
  gl.uniform1f(uBallR, BALL_R);
  gl.uniform1f(uDipoleAngle, state.dipoleAngle);
  gl.uniform2f(uRollPhase, state.rollX, state.rollY);
  gl.uniform1f(uFieldLevel, state.fieldLevel);
  gl.uniform1f(gl.getUniformLocation(ballProg, "uExtent"), BALL_R * 2.1);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  gl.bindVertexArray(null);
}

function drawCursorOn2D(ctx, x, y, opacity, scale) {
  if (opacity <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = clamp(opacity, 0, 1);

  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-9, -6);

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

function setDemoCursor(x, y, opacity, scale = 1.0) {
  cursorState.x = x;
  cursorState.y = y;
  cursorState.opacity = opacity;
  cursorState.scale = scale;
  if (cursorEl) {
    cursorEl.style.opacity = String(opacity);
    cursorEl.style.transform = `translate3d(${x - 9}px, ${y - 6}px, 0) scale(${scale})`;
  }
}

function grabPngBase64() {
  renderFrame();
  captureCtx.drawImage(canvas, 0, 0);
  drawCursorOn2D(
    captureCtx,
    cursorState.x,
    cursorState.y,
    cursorState.opacity,
    cursorState.scale,
  );
  const dataUrl = captureCanvas.toDataURL("image/png");
  return dataUrl.slice("data:image/png;base64,".length);
}

function getCanvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return [
    ((e.clientX - rect.left) / rect.width) * SIZE,
    ((e.clientY - rect.top) / rect.height) * SIZE,
  ];
}

function hitRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

canvas.addEventListener("pointerdown", (e) => {
  const [px, py] = getCanvasPoint(e);
  const distBall = Math.hypot(px - state.ballX, py - state.ballY);

  if (distBall <= BALL_R + 18 || hitRect(px, py, TRAY)) {
    state.ballDragging = true;
    const [cx, cy] = clampBallToTray(px, py);
    state.ballTargetX = cx;
    state.ballTargetY = cy;
    canvas.setPointerCapture(e.pointerId);
    return;
  }

  if (hitRect(px, py, BTN_FIELD)) {
    state.fieldPress = 1.0;
    toggleField();
    return;
  }

  if (hitRect(px, py, BTN_POLARITY)) {
    state.polarityPress = 1.0;
    flipPolarity();
    return;
  }
});

canvas.addEventListener("pointermove", (e) => {
  const [px, py] = getCanvasPoint(e);
  if (state.ballDragging) {
    const [cx, cy] = clampBallToTray(px, py);
    state.ballTargetX = cx;
    state.ballTargetY = cy;
    canvas.style.cursor = "grabbing";
    return;
  }

  const distBall = Math.hypot(px - state.ballX, py - state.ballY);
  if (distBall <= BALL_R + 12) {
    canvas.style.cursor = "grab";
  } else if (hitRect(px, py, BTN_FIELD) || hitRect(px, py, BTN_POLARITY)) {
    canvas.style.cursor = "pointer";
  } else {
    canvas.style.cursor = "default";
  }
});

function endDrag() {
  state.ballDragging = false;
  canvas.style.cursor = "default";
}

canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

const isCapture =
  new URLSearchParams(window.location.search).get("capture") === "1";
if (isCapture) {
  document.body.classList.add("capture-mode");
}

resetSimulation();
renderFrame();

window.__magneticDemo = {
  state,
  reset: resetSimulation,
  setFieldOn,
  flipPolarity,
  setButtonPress(fieldPress, polarityPress) {
    if (fieldPress > state.fieldPress) {
      state.fieldPress = fieldPress;
      state.controlsDirty = true;
    }
    if (polarityPress > state.polarityPress) {
      state.polarityPress = polarityPress;
      state.controlsDirty = true;
    }
  },
  setBallTarget(x, y, dragging) {
    const [cx, cy] = clampBallToTray(x, y);
    state.ballTargetX = cx;
    state.ballTargetY = cy;
    state.ballDragging = Boolean(dragging);
  },
  stepSimOnly(dt) {
    stepSimulation(dt);
  },
  setDemoCursor,
  grabPngBase64,
};

if (!isCapture) {
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastT) / 1000, 0.033);
    lastT = now;
    stepSimulation(dt);
    renderFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
