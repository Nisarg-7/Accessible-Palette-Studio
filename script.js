const baseColorInput = document.getElementById('baseColor');
const baseColorText = document.getElementById('baseColorText');
const paletteMode = document.getElementById('paletteMode');
const generateBtn = document.getElementById('generateBtn');
const randomBtn = document.getElementById('randomBtn');
const presetButtons = document.querySelectorAll('.preset-btn');
const previewThemeButtons = document.querySelectorAll('.preview-theme-btn');
const savePaletteBtn = document.getElementById('savePaletteBtn');
const paletteGrid = document.getElementById('paletteGrid');
const foregroundColor = document.getElementById('foregroundColor');
const backgroundColor = document.getElementById('backgroundColor');
const contrastPreview = document.getElementById('contrastPreview');
const previewText = document.getElementById('previewText');
const previewKicker = document.getElementById('previewKicker');
const previewHeading = document.getElementById('previewHeading');
const previewCopy = document.getElementById('previewCopy');
const previewActionBtn = document.getElementById('previewActionBtn');
const previewGhostBtn = document.getElementById('previewGhostBtn');
const livePreview = document.getElementById('livePreview');
const contrastRatio = document.getElementById('contrastRatio');
const contrastRating = document.getElementById('contrastRating');
const contrastHint = document.getElementById('contrastHint');
const warningList = document.getElementById('warningList');
const exportOutput = document.getElementById('exportOutput');
const copyBtn = document.getElementById('copyBtn');
const heroStatus = document.getElementById('hero-status');
const savedPalettesList = document.getElementById('savedPalettesList');
const tabButtons = document.querySelectorAll('.tab-btn');

const paletteLabels = ['Primary', 'Accent 1', 'Accent 2', 'Neutral 1', 'Neutral 2'];
const presetConfigs = {
  ocean: { label: 'Ocean', color: '#1f6feb', mode: 'triadic' },
  sunset: { label: 'Sunset', color: '#f97316', mode: 'complementary' },
  forest: { label: 'Forest', color: '#15803d', mode: 'monochromatic' },
  plum: { label: 'Plum', color: '#7c3aed', mode: 'analogous' },
};
const STORAGE_KEY = 'palette-pilot-saved-palettes';

let currentPalette = [];
let lockedSlots = [];
let currentFormat = 'css';
let previewTheme = 'light';
let savedPalettes = loadSavedPalettes();

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeHex(value) {
  const trimmed = String(value ?? '').trim().replace('#', '').toLowerCase();
  if (/^[0-9a-f]{3}$/i.test(trimmed)) {
    return `#${trimmed.split('').map((char) => char + char).join('')}`;
  }
  if (/^[0-9a-f]{6}$/i.test(trimmed)) {
    return `#${trimmed}`;
  }
  return null;
}

function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) {
    return { r: 0, g: 0, b: 0 };
  }

  const clean = normalized.slice(1);
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b]
    .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

function rgbToHsl(r, g, b) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;

  let hue = 0;
  let saturation = 0;
  const lightness = (max + min) / 2;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));

    switch (max) {
      case red:
        hue = 60 * (((green - blue) / delta) % 6);
        break;
      case green:
        hue = 60 * ((blue - red) / delta + 2);
        break;
      default:
        hue = 60 * ((red - green) / delta + 4);
        break;
    }
  }

  return {
    h: (hue + 360) % 360,
    s: saturation * 100,
    l: lightness * 100,
  };
}

function hslToRgb(h, s, l) {
  const saturation = s / 100;
  const lightness = l / 100;
  const c = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lightness - c / 2;

  let red = 0;
  let green = 0;
  let blue = 0;

  if (h >= 0 && h < 60) {
    red = c;
    green = x;
    blue = 0;
  } else if (h >= 60 && h < 120) {
    red = x;
    green = c;
    blue = 0;
  } else if (h >= 120 && h < 180) {
    red = 0;
    green = c;
    blue = x;
  } else if (h >= 180 && h < 240) {
    red = 0;
    green = x;
    blue = c;
  } else if (h >= 240 && h < 300) {
    red = x;
    green = 0;
    blue = c;
  } else {
    red = c;
    green = 0;
    blue = x;
  }

  return {
    r: Math.round((red + m) * 255),
    g: Math.round((green + m) * 255),
    b: Math.round((blue + m) * 255),
  };
}

function adjustLightness(color, delta) {
  const rgb = hexToRgb(color);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return rgbToHex(...Object.values(hslToRgb(hsl.h, hsl.s, clamp(hsl.l + delta, 8, 92))));
}

function rotateHue(color, delta) {
  const rgb = hexToRgb(color);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return rgbToHex(...Object.values(hslToRgb((hsl.h + delta + 360) % 360, hsl.s, hsl.l)));
}

function generatePalette(baseHex, mode) {
  const base = normalizeHex(baseHex) || '#1f6feb';
  const colors = [base];

  if (mode === 'complementary') {
    colors.push(rotateHue(base, 180), adjustLightness(base, 16), adjustLightness(base, -14), rotateHue(base, 180));
  } else if (mode === 'analogous') {
    colors.push(rotateHue(base, -30), rotateHue(base, 30), adjustLightness(base, 12), adjustLightness(base, -12));
  } else if (mode === 'triadic') {
    colors.push(rotateHue(base, 120), rotateHue(base, 240), adjustLightness(base, 14), adjustLightness(base, -14));
  } else {
    colors.push(adjustLightness(base, 12), adjustLightness(base, 22), adjustLightness(base, -12), adjustLightness(base, -22));
  }

  return colors.slice(0, 5);
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channels = [r, g, b].map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatioValue(colorA, colorB) {
  const luminanceA = relativeLuminance(colorA);
  const luminanceB = relativeLuminance(colorB);
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
}

function getRating(ratio) {
  if (ratio >= 7) return { label: 'AAA', className: 'warning-ok' };
  if (ratio >= 4.5) return { label: 'AA', className: 'warning-ok' };
  if (ratio >= 3) return { label: 'Large text only', className: 'warning-mid' };
  return { label: 'Fail', className: 'warning-bad' };
}

function recommendedTextColor(background) {
  const blackContrast = contrastRatioValue('#000000', background);
  const whiteContrast = contrastRatioValue('#ffffff', background);
  return blackContrast > whiteContrast ? '#000000' : '#ffffff';
}

function loadSavedPalettes() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedPalettes() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPalettes));
  } catch {
    heroStatus.textContent = 'Palette saved in this session only';
  }
}

function getPalettePairData(palette) {
  const pairs = [];

  for (let i = 0; i < palette.length; i += 1) {
    for (let j = i + 1; j < palette.length; j += 1) {
      pairs.push(contrastRatioValue(palette[i], palette[j]));
    }
  }

  return pairs;
}

function setPreviewTheme(theme) {
  previewTheme = theme;
  previewThemeButtons.forEach((button) => {
    const active = button.dataset.theme === theme;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  updatePreview();
}

function updatePreview() {
  const primary = currentPalette[0] || '#1f6feb';
  const accent = currentPalette[1] || '#60a5fa';
  const support = currentPalette[2] || '#e2e8f0';
  const accentText = recommendedTextColor(accent);
  const primaryText = recommendedTextColor(primary);
  const supportText = recommendedTextColor(support);

  livePreview.classList.toggle('light', previewTheme === 'light');
  livePreview.classList.toggle('dark', previewTheme === 'dark');
  livePreview.style.borderColor = `${accent}40`;
  livePreview.style.boxShadow = `0 24px 60px ${primary}20`;
  previewKicker.style.background = accent;
  previewKicker.style.color = accentText;
  previewHeading.style.color = primary;
  previewCopy.style.color = previewTheme === 'dark' ? 'rgba(226, 232, 240, 0.88)' : '#334155';
  previewActionBtn.style.background = primary;
  previewActionBtn.style.color = primaryText;
  previewActionBtn.style.border = '0';
  previewGhostBtn.style.background = previewTheme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)';
  previewGhostBtn.style.border = previewTheme === 'dark' ? '1px solid rgba(255, 255, 255, 0.28)' : '1px solid rgba(15, 23, 42, 0.16)';
  previewGhostBtn.style.color = previewTheme === 'dark' ? '#ffffff' : '#0f172a';
}

function updateWarnings() {
  const pairs = getPalettePairData(currentPalette);
  const lowPairs = pairs.filter((ratio) => ratio < 4.5);
  const nearPairs = pairs.filter((ratio) => ratio >= 3 && ratio < 4.5);
  const bestContrast = pairs.length ? Math.max(...pairs) : 0;

  const warnings = [];

  if (lowPairs.length > 0) {
    warnings.push({
      className: 'warning-bad',
      text: `${lowPairs.length} color pair${lowPairs.length === 1 ? '' : 's'} do not meet normal text contrast needs.`,
    });
  } else {
    warnings.push({
      className: 'warning-ok',
      text: 'All palette colors have strong contrast support for normal text when paired carefully.',
    });
  }

  if (nearPairs.length > 0) {
    warnings.push({
      className: 'warning-mid',
      text: `${nearPairs.length} pair${nearPairs.length === 1 ? '' : 's'} may work only for large text or bold labels.`,
    });
  }

  warnings.push({
    className: 'warning-ok',
    text: `Strongest internal contrast in this palette is ${bestContrast.toFixed(2)}:1.`,
  });

  warningList.innerHTML = warnings.map((warning) => `<li class="${warning.className}">${warning.text}</li>`).join('');
}

function updateContrast() {
  const foreground = normalizeHex(foregroundColor.value);
  const background = normalizeHex(backgroundColor.value);

  if (!foreground || !background) {
    return;
  }

  const ratio = contrastRatioValue(foreground, background);
  const rating = getRating(ratio);
  const readable = ratio >= 4.5;

  contrastPreview.style.color = foreground;
  contrastPreview.style.background = background;
  previewText.textContent = 'Aa';
  contrastRatio.textContent = `Contrast ratio: ${ratio.toFixed(2)}:1`;
  contrastRating.textContent = `Rating: ${rating.label}`;
  contrastHint.textContent = readable
    ? 'This pairing is safe for normal body text.'
    : 'Try a darker or lighter pairing to increase readability.';

  heroStatus.textContent = `${rating.label} contrast between ${foreground.toUpperCase()} and ${background.toUpperCase()}`;
}

function buildExportText(palette) {
  if (currentFormat === 'json') {
    return JSON.stringify(
      {
        palette: palette.map((hex, index) => ({
          name: paletteLabels[index] || `Color ${index + 1}`,
          hex,
        })),
      },
      null,
      2,
    );
  }

  if (currentFormat === 'text') {
    return palette.map((hex, index) => `${paletteLabels[index] || `Color ${index + 1}`}: ${hex.toUpperCase()}`).join('\n');
  }

  return [
    ':root {',
    ...palette.map((hex, index) => `  --${(paletteLabels[index] || `color-${index + 1}`).toLowerCase().replace(/\s+/g, '-')}: ${hex.toUpperCase()};`),
    '}',
  ].join('\n');
}

function updateExport() {
  exportOutput.textContent = buildExportText(currentPalette);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    heroStatus.textContent = 'Copied to clipboard';
  } catch {
    heroStatus.textContent = 'Copy failed. You can select the export text manually.';
  }
}

function ensureLockState(length) {
  if (lockedSlots.length !== length) {
    lockedSlots = Array.from({ length }, (_, index) => Boolean(lockedSlots[index]));
  }
}

function chooseBestPair(palette) {
  let bestPair = { foregroundIndex: 0, backgroundIndex: Math.min(1, palette.length - 1), ratio: 0 };

  for (let i = 0; i < palette.length; i += 1) {
    for (let j = 0; j < palette.length; j += 1) {
      if (i === j) {
        continue;
      }

      const ratio = contrastRatioValue(palette[i], palette[j]);
      if (ratio > bestPair.ratio) {
        bestPair = { foregroundIndex: i, backgroundIndex: j, ratio };
      }
    }
  }

  return bestPair;
}

function updateSwatches() {
  const previousForeground = normalizeHex(foregroundColor.value);
  const previousBackground = normalizeHex(backgroundColor.value);

  paletteGrid.innerHTML = '';
  foregroundColor.innerHTML = '';
  backgroundColor.innerHTML = '';

  currentPalette.forEach((hex, index) => {
    const name = paletteLabels[index] || `Color ${index + 1}`;

    const swatch = document.createElement('article');
    swatch.className = 'swatch';
    swatch.style.background = hex;
    swatch.style.color = recommendedTextColor(hex);

    if (lockedSlots[index]) {
      swatch.classList.add('is-locked');
    }

    swatch.innerHTML = `
      <div class="swatch-top">
        <div>
          <div class="swatch-name">${name}</div>
          <div class="swatch-code">${hex.toUpperCase()}</div>
        </div>
        <button type="button" data-copy="${hex}">Copy</button>
      </div>
      <div class="swatch-actions">
        <button type="button" data-use="foreground">Use as foreground</button>
        <button type="button" data-use="background">Use as background</button>
        <button type="button" data-lock>${lockedSlots[index] ? 'Unlock' : 'Lock'}</button>
      </div>
    `;

    swatch.querySelector('[data-copy]').addEventListener('click', () => copyToClipboard(hex.toUpperCase()));
    swatch.querySelector('[data-use="foreground"]').addEventListener('click', () => {
      foregroundColor.value = hex;
      updateContrast();
    });
    swatch.querySelector('[data-use="background"]').addEventListener('click', () => {
      backgroundColor.value = hex;
      updateContrast();
    });
    swatch.querySelector('[data-lock]').addEventListener('click', () => {
      lockedSlots[index] = !lockedSlots[index];
      heroStatus.textContent = lockedSlots[index] ? `${name} locked` : `${name} unlocked`;
      renderCurrentPalette({ preserveLocks: true });
    });

    paletteGrid.appendChild(swatch);

    const fgOption = document.createElement('option');
    fgOption.value = hex;
    fgOption.textContent = `${name} (${hex.toUpperCase()})`;
    foregroundColor.appendChild(fgOption);

    const bgOption = fgOption.cloneNode(true);
    backgroundColor.appendChild(bgOption);
  });

  if (previousForeground && currentPalette.includes(previousForeground)) {
    foregroundColor.value = previousForeground;
  }

  if (previousBackground && currentPalette.includes(previousBackground)) {
    backgroundColor.value = previousBackground;
  }

  if (foregroundColor.value === backgroundColor.value || !currentPalette.includes(foregroundColor.value) || !currentPalette.includes(backgroundColor.value)) {
    const bestPair = chooseBestPair(currentPalette);
    foregroundColor.selectedIndex = bestPair.foregroundIndex;
    backgroundColor.selectedIndex = bestPair.backgroundIndex;
  }
}

function renderCurrentPalette({ preserveLocks = true } = {}) {
  if (preserveLocks) {
    ensureLockState(currentPalette.length);
  }

  updateSwatches();
  updateWarnings();
  updateContrast();
  updatePreview();
  updateExport();
  updateSavedPalettesView();
}

function renderPalette(nextPalette, { preserveLocks = true } = {}) {
  const previousPalette = currentPalette.slice();
  currentPalette = nextPalette.slice(0, 5);
  ensureLockState(currentPalette.length);

  if (preserveLocks && previousPalette.length === currentPalette.length) {
    currentPalette = currentPalette.map((hex, index) => (lockedSlots[index] ? previousPalette[index] : hex));
  }

  renderCurrentPalette({ preserveLocks });
}

function applyPalette(baseHex, mode) {
  renderPalette(generatePalette(baseHex, mode), { preserveLocks: true });
}

function randomHex() {
  const value = Math.floor(Math.random() * 0xffffff);
  return `#${value.toString(16).padStart(6, '0')}`;
}

function setPreset(presetId) {
  const preset = presetConfigs[presetId];
  if (!preset) {
    return;
  }

  baseColorInput.value = preset.color;
  baseColorText.value = preset.color.toUpperCase();
  paletteMode.value = preset.mode;
  applyPalette(preset.color, preset.mode);
  heroStatus.textContent = `${preset.label} preset applied`;
}

function updateSavedPalettesView() {
  if (!savedPalettes.length) {
    savedPalettesList.innerHTML = '<p class="saved-empty">No saved palettes yet. Save one from the current palette to keep it.</p>';
    return;
  }

  savedPalettesList.innerHTML = savedPalettes
    .map((entry) => {
      const swatches = entry.palette
        .map((hex) => `<span style="background:${hex}"></span>`)
        .join('');

      return `
        <article class="saved-palette-card">
          <div class="saved-palette-title">
            <div>
              <strong>${entry.name}</strong>
              <span>${entry.modeLabel} · ${entry.baseColor.toUpperCase()}</span>
            </div>
            <span>${new Date(entry.createdAt).toLocaleDateString()}</span>
          </div>
          <div class="saved-swatches">${swatches}</div>
          <div class="saved-palette-meta">${entry.palette.map((hex) => hex.toUpperCase()).join(' · ')}</div>
          <div class="saved-palette-actions">
            <button type="button" data-load="${entry.id}">Load</button>
            <button type="button" data-delete="${entry.id}">Delete</button>
          </div>
        </article>
      `;
    })
    .join('');

  savedPalettesList.querySelectorAll('[data-load]').forEach((button) => {
    button.addEventListener('click', () => {
      const entry = savedPalettes.find((item) => item.id === button.dataset.load);
      if (!entry) {
        return;
      }

      lockedSlots = Array.isArray(entry.lockedSlots) ? entry.lockedSlots.slice(0, 5) : Array.from({ length: entry.palette.length }, () => false);
      baseColorInput.value = entry.baseColor;
      baseColorText.value = entry.baseColor.toUpperCase();
      paletteMode.value = entry.mode;
      renderPalette(entry.palette, { preserveLocks: false });
      previewTheme = entry.previewTheme === 'dark' ? 'dark' : 'light';
      setPreviewTheme(previewTheme);
      heroStatus.textContent = `${entry.name} loaded`;
    });
  });

  savedPalettesList.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', () => {
      savedPalettes = savedPalettes.filter((item) => item.id !== button.dataset.delete);
      persistSavedPalettes();
      updateSavedPalettesView();
      heroStatus.textContent = 'Saved palette removed';
    });
  });
}

function saveCurrentPalette() {
  if (!currentPalette.length) {
    return;
  }

  const modeLabel = paletteMode.options[paletteMode.selectedIndex]?.textContent ?? 'Palette';
  const entry = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    name: `${modeLabel} ${baseColorInput.value.toUpperCase()}`,
    baseColor: baseColorInput.value,
    mode: paletteMode.value,
    modeLabel,
    palette: currentPalette.slice(),
    lockedSlots: lockedSlots.slice(),
    previewTheme,
    createdAt: new Date().toISOString(),
  };

  savedPalettes = [entry, ...savedPalettes].slice(0, 12);
  persistSavedPalettes();
  updateSavedPalettesView();
  heroStatus.textContent = 'Palette saved';
}

baseColorInput.addEventListener('input', () => {
  baseColorText.value = baseColorInput.value.toUpperCase();
  applyPalette(baseColorInput.value, paletteMode.value);
});

baseColorText.addEventListener('input', () => {
  const normalized = normalizeHex(baseColorText.value);
  if (normalized) {
    baseColorInput.value = normalized;
    applyPalette(normalized, paletteMode.value);
  }
});

paletteMode.addEventListener('change', () => applyPalette(baseColorInput.value, paletteMode.value));

generateBtn.addEventListener('click', () => applyPalette(baseColorInput.value, paletteMode.value));

randomBtn.addEventListener('click', () => {
  const randomColor = randomHex();
  baseColorInput.value = randomColor;
  baseColorText.value = randomColor.toUpperCase();
  applyPalette(randomColor, paletteMode.value);
  heroStatus.textContent = 'Random palette generated';
});

presetButtons.forEach((button) => {
  button.addEventListener('click', () => setPreset(button.dataset.preset));
});

previewThemeButtons.forEach((button) => {
  button.addEventListener('click', () => setPreviewTheme(button.dataset.theme === 'dark' ? 'dark' : 'light'));
});

foregroundColor.addEventListener('change', updateContrast);
backgroundColor.addEventListener('change', updateContrast);

copyBtn.addEventListener('click', () => copyToClipboard(exportOutput.textContent));
savePaletteBtn.addEventListener('click', saveCurrentPalette);

tabButtons.forEach((button) => {
  button.addEventListener('click', () => {
    tabButtons.forEach((item) => {
      item.classList.remove('active');
      item.setAttribute('aria-selected', 'false');
    });
    button.classList.add('active');
    button.setAttribute('aria-selected', 'true');
    currentFormat = button.dataset.format;
    updateExport();
  });
});

applyPalette(baseColorInput.value, paletteMode.value);
updateSavedPalettesView();
setPreviewTheme('light');
