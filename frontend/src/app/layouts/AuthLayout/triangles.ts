// The low-poly pattern of the sign-in pages: a jittered grid split into
// triangles, each with its own faint shade. Seeded, so the same pattern draws
// on every visit and in every test (no Math.random).

export interface Triangle {
  /** The SVG polygon points, "x,y x,y x,y". */
  points: string;
  /** The fill opacity of currentColor. */
  shade: number;
}

export interface PatternOptions {
  columns: number;
  rows: number;
  /** Cell size in viewBox units. */
  cell: number;
  seed: number;
  /** Shades range from MIN to MAX opacity; lighter toward the top right. */
  min: number;
  max: number;
}

/** Mulberry32: a small deterministic generator of numbers in [0, 1). */
export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value: number) => Math.round(value * 100) / 100;

export function triangles(options: PatternOptions): Triangle[] {
  const { columns, rows, cell, seed, min, max } = options;
  const next = random(seed);
  // Grid points, moved by up to 40 % of a cell; the edges stay straight.
  const points: [number, number][][] = [];
  for (let row = 0; row <= rows; row += 1) {
    const line: [number, number][] = [];
    for (let column = 0; column <= columns; column += 1) {
      const inner = row > 0 && row < rows && column > 0 && column < columns;
      const dx = inner ? (next() - 0.5) * 0.8 * cell : 0;
      const dy = inner ? (next() - 0.5) * 0.8 * cell : 0;
      line.push([round(column * cell + dx), round(row * cell + dy)]);
    }
    points.push(line);
  }
  const result: Triangle[] = [];
  const at = (row: number, column: number) => points.at(row)?.at(column) ?? [0, 0];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = at(row, column);
      const b = at(row, column + 1);
      const c = at(row + 1, column + 1);
      const d = at(row + 1, column);
      // Alternate the diagonal, so the mesh has no single direction.
      const halves =
        next() < 0.5
          ? [
              [a, b, c],
              [a, c, d],
            ]
          : [
              [a, b, d],
              [b, c, d],
            ];
      // Lighter toward the top right, where light falls on the cover.
      const light = (column / columns + (1 - row / rows)) / 2;
      for (const half of halves) {
        const shade = min + (max - min) * (0.35 * light + 0.65 * next());
        result.push({
          points: half.map(([x, y]) => `${x},${y}`).join(" "),
          shade: round(shade * 1000) / 1000,
        });
      }
    }
  }
  return result;
}
