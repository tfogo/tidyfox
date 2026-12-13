import { getCurrentWindow, currentMonitor } from "@tauri-apps/api/window";
import { LogicalSize, LogicalPosition } from "@tauri-apps/api/dpi";

const COMPACT_WIDTH = 800;
const COMPACT_HEIGHT = 600;
const FULL_MIN_WIDTH = 900;
const FULL_MIN_HEIGHT = 600;

const ANIMATION_DURATION_MS = 300;

// Ease-out cubic: fast start, smooth deceleration
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

async function animateWindowSize(
  targetWidth: number,
  targetHeight: number,
  beforeAnimate?: () => Promise<void>,
) {
  const win = getCurrentWindow();
  const scaleFactor = await win.scaleFactor();

  // Read current state (physical pixels → logical)
  const physSize = await win.innerSize();
  const physPos = await win.outerPosition();
  const startW = physSize.width / scaleFactor;
  const startH = physSize.height / scaleFactor;
  const startX = physPos.x / scaleFactor;
  const startY = physPos.y / scaleFactor;

  // Current center of the window (decoration offsets cancel out)
  const centerX = startX + startW / 2;
  const centerY = startY + startH / 2;

  // Get monitor bounds to clamp position
  const monitor = await currentMonitor();
  const screenW = monitor ? monitor.size.width / monitor.scaleFactor : Infinity;
  const screenH = monitor ? monitor.size.height / monitor.scaleFactor : Infinity;
  const monitorX = monitor ? monitor.position.x / monitor.scaleFactor : 0;
  const monitorY = monitor ? monitor.position.y / monitor.scaleFactor : 0;

  if (beforeAnimate) {
    await beforeAnimate();
  }

  return new Promise<void>((resolve) => {
    const startTime = performance.now();

    function step(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / ANIMATION_DURATION_MS, 1);
      const eased = easeOutCubic(progress);

      const w = Math.round(startW + (targetWidth - startW) * eased);
      const h = Math.round(startH + (targetHeight - startH) * eased);

      // Keep the window centered on the same point, clamped to screen bounds
      let x = Math.round(centerX - w / 2);
      let y = Math.round(centerY - h / 2);
      x = Math.max(monitorX, Math.min(x, monitorX + screenW - w));
      y = Math.max(monitorY, Math.min(y, monitorY + screenH - h));

      win.setSize(new LogicalSize(w, h)).catch(() => {});
      win.setPosition(new LogicalPosition(x, y)).catch(() => {});

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(step);
  });
}

export async function setHomeWindowSize() {
  // Shrink min size first so the window can shrink below the old minimum
  await animateWindowSize(COMPACT_WIDTH, COMPACT_HEIGHT, async () => {
    const win = getCurrentWindow();
    await win.setMinSize(new LogicalSize(COMPACT_WIDTH, COMPACT_HEIGHT));
  });
}

export async function setFullWindowSize() {
  // Get monitor dimensions and target ~90% of the screen
  const monitor = await currentMonitor();
  let targetWidth = 1100;
  let targetHeight = 750;
  if (monitor) {
    const scaleFactor = monitor.scaleFactor;
    const screenW = monitor.size.width / scaleFactor;
    const screenH = monitor.size.height / scaleFactor;
    targetWidth = Math.round(screenW * 0.9);
    targetHeight = Math.round(screenH * 0.9);
  }

  // Animate first, then set the larger min size so it doesn't fight the animation
  await animateWindowSize(targetWidth, targetHeight);
  const win = getCurrentWindow();
  await win.setMinSize(new LogicalSize(FULL_MIN_WIDTH, FULL_MIN_HEIGHT));
}
