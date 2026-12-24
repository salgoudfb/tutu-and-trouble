import { INPUT_TIMEOUT_MS, type PadInput } from '../shared/protocol.ts';

/** Turns pad packets into a direction and single paw presses, and lets go when packets stop. */
export class PadGate {
  painting: PadInput['painting'];
  plate?: number;
  ink: PadInput['ink'];
  private seq = -1;
  private x = 0;
  private at = -Infinity;
  /** Starts true so a paw already held while joining does not count as a press. */
  private act = true;
  private presses = 0;
  private returning = false;
  home() {
    this.returning = true;
  }
  takeHome() {
    const hit = this.returning;
    this.returning = false;
    return hit;
  }

  /** Call when a pad joins or leaves. Its sequence starts again. */
  reset() {
    this.painting = undefined;
    this.plate = undefined;
    this.ink = undefined;
    this.seq = -1;
    this.x = 0;
    this.at = -Infinity;
    this.act = true;
    this.presses = 0;
    this.returning = false;
  }

  receive({ seq, x, act, home, ink, plate, painting }: PadInput, now: number) {
    if (seq <= this.seq) return;
    if (painting) this.painting = painting;
    if (plate !== undefined) this.plate = plate;
    if (ink) this.ink = ink;
    if (home) this.home();
    this.seq = seq;
    this.x = x;
    this.at = now;
    if (act && !this.act) this.presses++;
    this.act = act;
  }

  direction(now: number): number {
    return now - this.at >= INPUT_TIMEOUT_MS ? 0 : this.x;
  }

  /** True once per press, even when press and release both arrived since the last frame. */
  takePress(): boolean {
    const pressed = this.presses > 0;
    this.presses = 0;
    return pressed;
  }
}
