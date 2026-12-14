// Placeholder images for the media stories (11): grey gradients with a
// slanted plate, as in the specification's drawings. Generated SVG, so no
// image files are committed; the sizes give each its own ratio.
import type { MediaItem } from "@shared/components/data";

const tones = [
  ["#2a2b2d", "#8e9195"],
  ["#5e6164", "#d1d3d4"],
  ["#161718", "#5e6164"],
  ["#8e9195", "#e6e7e8"],
  ["#3a3c3f", "#a7a9ac"],
  ["#75787c", "#f1f2f2"],
] as const;

/** An SVG data URL of WIDTH × HEIGHT in the tones of SEED. */
export function placeholder(seed: number, width = 1600, height = 900): string {
  const [dark, light] = tones[seed % tones.length] ?? tones[0];
  const flip = seed % 2 === 0;
  const plateWidth = width * 0.36;
  const plateHeight = height * 0.46;
  const left = (width - plateWidth) / 2;
  const top = (height - plateHeight) / 2;
  const slant = plateHeight * 0.4;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs><linearGradient id="g" x1="${flip ? 0 : 1}" y1="0" x2="${flip ? 1 : 0}" y2="1"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<polygon points="${left + slant},${top} ${left + plateWidth + slant},${top} ${left + plateWidth - slant},${top + plateHeight} ${left - slant},${top + plateHeight}" fill="#fff" fill-opacity="0.22"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const parts = [
  ["Inlet plenum", "SLM AlSi10Mg · 1.24 kg", "Rev C"],
  ["Runner, left", "SLM AlSi10Mg · 0.42 kg", "Rev A"],
  ["Exhaust manifold 4-1", "Inconel 718", "Rev B"],
  ["Throttle body", "6082-T6 · 0.88 kg", "Rev D"],
  ["Flange, outlet", "Ti-6Al-4V · 0.12 kg", "Rev B"],
  ["Heat shield", "Inconel 625 · 0.31 kg", "Rev A"],
  ["Collector", "Inconel 718 · 0.74 kg", "Rev C"],
  ["Bracket, upper", "7075-T6 · 0.09 kg", "Rev E"],
  ["Sensor boss", "SLM AlSi10Mg · 0.03 kg", "Rev A"],
  ["Plenum lid", "PA12-CF · 0.21 kg", "Rev B"],
  ["Velocity stack", "PA12-CF · 0.05 kg", "Rev C"],
  ["Mounting plate", "6082-T6 · 0.56 kg", "Rev A"],
] as const;

/** Ratios for mixed galleries: wide renders, tall photos, squares. */
const sizes = [
  [1600, 900],
  [900, 1200],
  [1200, 1200],
  [1600, 1000],
  [800, 1200],
  [1500, 1000],
] as const;

/** COUNT part photos (16:9 unless MIXED, then of several ratios). */
export function partPhotos(count = 6, mixed = false): MediaItem[] {
  return Array.from({ length: count }, (_, index) => {
    const [name, material, revision] = parts[index % parts.length] ?? parts[0];
    const [width, height] = mixed ? (sizes[index % sizes.length] ?? sizes[0]) : [1600, 900];
    return {
      key: index,
      src: placeholder(index, width, height),
      thumb: placeholder(index, Math.round(width / 10), Math.round(height / 10)),
      alt: `${name}, ${revision}: photo of the printed part`,
      title: `${name} · ${revision}`,
      caption: material,
      width,
      height,
    };
  });
}
