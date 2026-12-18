(() => {
  const nativeFrame = window.requestAnimationFrame.bind(window);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const contexts = new Set();
  const resting = new Set();
  let held = [];
  let onScreen = true;
  let awakeUntil = performance.now() + 1500;

  const shown = () => onScreen && !document.hidden;
  const running = () =>
    shown() && (!still.matches || performance.now() < awakeUntil);

  window.requestAnimationFrame = (callback) => {
    if (running()) return nativeFrame(callback);
    held.push(callback);
    return 0;
  };

  const release = () => {
    if (!running()) return;
    const waiting = held;
    held = [];
    waiting.forEach((callback) => nativeFrame(callback));
  };

  const Native = window.AudioContext || window.webkitAudioContext;
  if (Native) {
    window.AudioContext = class extends Native {
      constructor(...args) {
        super(...args);
        contexts.add(this);
      }
    };
  }

  const sync = () => {
    if (shown()) {
      resting.forEach((context) => context.resume().catch(() => {}));
      resting.clear();
      release();
      return;
    }
    contexts.forEach((context) => {
      if (context.state !== "running") return;
      resting.add(context);
      context.suspend().catch(() => {});
    });
  };

  const wake = () => {
    awakeUntil = performance.now() + 4000;
    release();
  };

  ["pointerdown", "pointermove", "keydown"].forEach((type) =>
    window.addEventListener(type, wake, { capture: true, passive: true }),
  );
  still.addEventListener("change", release);
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("DOMContentLoaded", () => {
    new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1].intersectionRatio > 0.15;
        sync();
      },
      { threshold: [0, 0.15, 0.3] },
    ).observe(document.getElementById("stage"));
  });
})();
