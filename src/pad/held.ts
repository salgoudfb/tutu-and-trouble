export type Control = 'left' | 'right' | 'paw';

/** Which fingers hold which control. The newest arrow wins, and lifting it falls back to one still held. */
export class Held {
  private fingers = new Map<number, Control>();

  press(finger: number, control: Control) {
    this.fingers.delete(finger);
    this.fingers.set(finger, control);
  }

  /** Follow a sliding finger from one arrow to the other. Drifting off an arrow, or over the paw, keeps the arrow. */
  slide(finger: number, control: Control | undefined) {
    const held = this.fingers.get(finger);
    if (!held || held === 'paw' || !control || control === 'paw' || control === held) return;
    this.press(finger, control);
  }

  release(finger: number) { this.fingers.delete(finger); }
  clear() { this.fingers.clear(); }
  has(control: Control) { return [...this.fingers.values()].includes(control); }

  get x(): -1 | 0 | 1 {
    const arrow = [...this.fingers.values()].filter((c) => c !== 'paw').pop();
    return arrow === 'left' ? -1 : arrow === 'right' ? 1 : 0;
  }

  get act() { return this.has('paw'); }
}
