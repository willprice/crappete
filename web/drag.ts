// Prefer the closest card center among rectangles within the snap margin.
export function nearestTarget<
  T extends { rect: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'> },
>(x: number, y: number, targets: T[], margin = 18) {
  let best: T | null = null,
    distance = Infinity;
  for (const target of targets) {
    const r = target.rect;
    if (x < r.left - margin || x > r.right + margin || y < r.top - margin || y > r.bottom + margin)
      continue;
    const d = (x - (r.left + r.right) / 2) ** 2 + (y - (r.top + r.bottom) / 2) ** 2;
    if (d < distance) {
      best = target;
      distance = d;
    }
  }
  return best;
}
