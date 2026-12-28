// The jump sheet contains four individually drawn poses. Register each pose
// to the same floor and head height so the tuck pulls her feet up.
const poses = [
  { center: 327, floor: 580 }, // plié
  { center: 310, floor: 572 }, // push off
  { center: 325, floor: 570 }, // tucked knees
  { center: 310, floor: 596 }, // reach for the ground
] as const;

export function jumpPose(seconds: number) {
  const f = Math.max(0, Math.min(1, (seconds - 0.15) / 0.64));
  const frame =
    seconds < 0 || seconds >= 0.94
      ? -1
      : seconds < 0.15 || seconds >= 0.79
        ? 0
        : f < 0.21
          ? 1
          : f < 0.78
            ? 2
            : 3;
  return { frame, lift: 4 * f * (1 - f), progress: f };
}

export function tutu(
  c: CanvasRenderingContext2D,
  pics: HTMLImageElement[],
  time: number,
  size: number,
  action: 'idle' | 'run' | 'jump',
  age = 0,
  travel = 0,
) {
  const { frame, lift, progress } = jumpPose(action === 'jump' ? age : -1);
  const pose = poses[frame];
  const distance = travel * progress;
  c.save();
  c.scale(size / 280, size / 280);
  c.fillStyle = 'rgba(48,18,12,' + 0.39 * (1 - 0.66 * lift) * (1 - distance) + ')';
  c.beginPath();
  c.ellipse(0, 0, 65 - 24 * lift, 12 - 5 * lift, 0, 0, 7);
  c.fill();
  c.translate(0, -78 * lift - 320 * distance);
  c.scale(1 - 0.66 * distance, 1 - 0.66 * distance);
  if (pose) {
    const scale = 242 / 571;
    c.scale(scale, scale);
    c.drawImage(
      pics[12]!,
      (frame % 2) * 627,
      Math.floor(frame / 2) * 627,
      627,
      627,
      -pose.center,
      -pose.floor,
      627,
      627,
    );
  } else {
    const running = action === 'run';
    const f = running ? Math.floor(time * 24) % 15 : Math.floor(time * 8) % 32;
    c.drawImage(
      pics[running ? 3 : 2]!,
      (f % 4) * 512,
      Math.floor(f / 4) * 512,
      512,
      512,
      -140,
      -254,
      280,
      280,
    );
  }
  c.restore();
}
