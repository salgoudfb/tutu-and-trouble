/** One minute of real frame intervals, for the Android TV check in docs/first-playable.md. */
export interface FrameReport { seconds: number; fps: number; p50: number; p95: number; p99: number; worst: number; over33: number }

export function summarise(intervals: number[]): FrameReport {
  const sorted = [...intervals].sort((a, b) => a - b);
  const total = sorted.reduce((a, b) => a + b, 0);
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const round = (n: number) => Math.round(n * 10) / 10;
  return {
    seconds: round(total / 1000),
    fps: total ? round((sorted.length * 1000) / total) : 0,
    p50: round(at(0.5)), p95: round(at(0.95)), p99: round(at(0.99)), worst: round(at(1)),
    // 34 rather than 33.3, so a steady 30 fps with ordinary timer noise does not count as slow.
    over33: sorted.length ? round((100 * sorted.filter((ms) => ms > 34).length) / sorted.length) : 0,
  };
}
