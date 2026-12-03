// src/UI/components/adjustments.js
//
// Non-destructive slider adjustments (brightness, saturation, contrast, blur).
// The photo canvas always keeps the sharp, unadjusted pixels. The adjusted look is
// rendered from it by renderAdjusted(), which is used for both the on-screen
// preview (a second canvas laid over the photo canvas) and the saved export,
// so the two always match.
//
// A CSS filter acts on the whole element, so blur also
// smeared the canvas's rounded corners/shadow and faded the image edges into
// transparency.

import { getCanvas } from './canvas.js';

const canvas = getCanvas();
const values = { brightness: 0, saturation: 0, contrast: 0, blur: 0 };

// Overlay that shows the adjusted image. Only visible while an adjustment is active.
const preview = document.createElement('canvas');
preview.id = 'photo-preview';
preview.style.display = 'none';
canvas.after(preview);

function hasAdjustments() {
  return Object.values(values).some(v => v !== 0);
}

// Blur slider value is a fraction of the image size (100 = 10% of the long side),
// so a given slider position looks the same on a 800px or a 4000px photo
// and the same on screen as in the exported file.
function blurRadiusPx(width, height) {
  return values.blur * Math.max(width, height) / 1000;
}

function getFilterString(width, height) {
  return `brightness(${100 + values.brightness}%) saturate(${100 + values.saturation}%) ` +
         `contrast(${100 + values.contrast}%) blur(${blurRadiusPx(width, height)}px)`;
}

// Copy of `source` with a border of `pad` px added on every side, filled by stretching
// the outermost pixel row/column outward. Blurring this (instead of the bare image)
// keeps the edges from fading to transparent.
function padEdges(source, pad) {
  const w = source.width;
  const h = source.height;
  const padded = document.createElement('canvas');
  padded.width = w + pad * 2;
  padded.height = h + pad * 2;
  const g = padded.getContext('2d');

  g.drawImage(source, pad, pad);
  g.drawImage(source, 0, 0, 1, h, 0, pad, pad, h);                  // left
  g.drawImage(source, w - 1, 0, 1, h, pad + w, pad, pad, h);        // right
  g.drawImage(source, 0, 0, w, 1, pad, 0, w, pad);                  // top
  g.drawImage(source, 0, h - 1, w, 1, pad, pad + h, w, pad);        // bottom
  g.drawImage(source, 0, 0, 1, 1, 0, 0, pad, pad);                  // corners
  g.drawImage(source, w - 1, 0, 1, 1, pad + w, 0, pad, pad);
  g.drawImage(source, 0, h - 1, 1, 1, 0, pad + h, pad, pad);
  g.drawImage(source, w - 1, h - 1, 1, 1, pad + w, pad + h, pad, pad);
  return padded;
}

// Draw `source` onto `target` (resized to match) with the current slider values applied.
export function renderAdjusted(source, target) {
  target.width = source.width;
  target.height = source.height;

  const g = target.getContext('2d');
  g.clearRect(0, 0, target.width, target.height);

  const radius = blurRadiusPx(source.width, source.height);
  g.filter = getFilterString(source.width, source.height);

  if (radius > 0) {
    const pad = Math.ceil(radius * 3);   // a gaussian is ~0 beyond 3 sigma
    g.drawImage(padEdges(source, pad), -pad, -pad);
  } else {
    g.drawImage(source, 0, 0);
  }
  g.filter = 'none';
}

// Put the overlay exactly on top of the photo canvas (same on-screen box)
function placePreview() {
  preview.style.left = `${canvas.offsetLeft}px`;
  preview.style.top = `${canvas.offsetTop}px`;
  preview.style.width = `${canvas.offsetWidth}px`;
  preview.style.height = `${canvas.offsetHeight}px`;
}

let refreshQueued = false;

function refreshPreview() {
  refreshQueued = false;

  if (!hasAdjustments() || !canvas.width) {
    preview.style.display = 'none';
    canvas.style.opacity = '';
    return;
  }

  renderAdjusted(canvas, preview);
  placePreview();
  preview.style.display = 'block';
  // opacity (not visibility/display) so the canvas still receives mouse events for tools
  canvas.style.opacity = '0';
}

// Slider drags fire many times a second: render at most once per frame
function queueRefresh() {
  if (refreshQueued) return;
  refreshQueued = true;
  requestAnimationFrame(refreshPreview);
}

// Used by history.js to snapshot and restore slider state
export function getValues() {
  return { ...values };
}

export function setValues(next) {
  Object.assign(values, next);
  queueRefresh();
  // toolbar.js listens so its sliders follow undo/redo, commits and resets
  document.dispatchEvent(new CustomEvent('adjustments:changed', { detail: { ...values } }));
}

// Bake the current slider values into the canvas pixels and reset the sliders to 0.
// For tools that draw crisp marks (e.g. the highlighter), which must land on top of
// the adjusted image instead of being blurred/recoloured along with it.
// Draws with the raw context, so it does not fire 'canvas:edited'; the calling tool
// records its own history step afterwards.
export function commitAdjustments() {
  if (!hasAdjustments() || !canvas.width) return;

  const adjusted = document.createElement('canvas');
  renderAdjusted(canvas, adjusted);

  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(adjusted, 0, 0);

  setValues({ brightness: 0, saturation: 0, contrast: 0, blur: 0 });
}

// toolbar.js emits { tool, key, value }; the blur slider's key is 'amount'
document.addEventListener('tool:input', ({ detail }) => {
  const key = detail.tool === 'blur' ? 'blur' : detail.key;
  if (!(key in values)) return;

  setValues({ [key]: detail.value });   // live preview
});

document.addEventListener('canvas:loaded', () => {
  setValues({ brightness: 0, saturation: 0, contrast: 0, blur: 0 });
});

// The sharp pixels changed (a tool drew, or undo/redo restored a snapshot): re-render
document.addEventListener('canvas:edited', queueRefresh);

// Keep the overlay aligned when the window or canvas size changes
new ResizeObserver(() => { if (preview.style.display !== 'none') placePreview(); }).observe(canvas);
