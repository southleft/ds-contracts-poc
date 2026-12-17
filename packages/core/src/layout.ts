// Where things go on the canvas. Nothing that is already there is moved, except the variants of a set whose sizes changed.

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
type Spot = { x: number; y: number };

/**
 * Where the copies of `sources` go inside a set: below everything in `all`, each in its
 * source's column. Sources that shared a row share one again, and the new rows sit `gap`
 * apart with no empty rows between them, however far apart the sources were.
 */
export function below(all: Box[], sources: Box[], gap: number): Spot[] {
  const order = sources.map((_, index) => index).sort((a, b) => sources[a]!.y - sources[b]!.y || a - b);
  const spots: Spot[] = [];
  // The row being filled: where it was among the sources, and where its copy starts.
  let [top, bottom, at] = [0, -Infinity, Math.max(...all.map((box) => box.y + box.height))];
  for (const index of order) {
    const box = sources[index]!;
    if (box.y >= bottom) {
      at += (bottom > top ? bottom - top : 0) + gap;
      [top, bottom] = [box.y, box.y + box.height];
    }
    bottom = Math.max(bottom, box.y + box.height);
    spots[index] = { x: box.x, y: at + box.y - top };
  }
  return spots;
}

/** Where a new set goes: right of everything on the page, level with its top. Sets grow downward, so side by side they stay clear of each other. */
export function beside(all: Box[], gap: number): Spot {
  if (!all.length) return { x: 0, y: 0 };
  return { x: Math.max(...all.map((box) => box.x + box.width)) + gap, y: Math.min(...all.map((box) => box.y)) };
}

/** Whether a box lies over any of the others. Boxes that only touch do not. */
export const overlaps = (box: Box, others: Box[]): boolean =>
  others.some((other) => box.x < other.x + other.width && other.x < box.x + box.width && box.y < other.y + other.height && other.y < box.y + box.height);

/** New places for variants whose sizes changed: the same rows and columns, each as wide and as high as its biggest variant, `gap` apart and from the edge. */
export function regrid(boxes: Box[], gap: number): { spots: Spot[]; width: number; height: number } {
  // Along one axis: where each row (or column) starts now, by where it was, and where the last one ends.
  const run = (at: (box: Box) => number, size: (box: Box) => number) => {
    const starts = new Map<number, number>();
    let next = gap;
    for (const was of [...new Set(boxes.map(at))].sort((a, b) => a - b)) {
      starts.set(was, next);
      next += Math.max(...boxes.filter((box) => at(box) === was).map(size)) + gap;
    }
    return { starts, end: next };
  };
  const columns = run((box) => box.x, (box) => box.width);
  const rows = run((box) => box.y, (box) => box.height);
  return { spots: boxes.map((box) => ({ x: columns.starts.get(box.x)!, y: rows.starts.get(box.y)! })), width: columns.end, height: rows.end };
}
