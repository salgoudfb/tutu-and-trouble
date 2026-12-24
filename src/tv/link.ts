import { CLOSE, type Paw, parseJson, type ToTv } from '../shared/protocol.ts';

export interface LinkEvents { message(message: ToTv): void; down(final: boolean): void }

const KEY = 'tutu-room';

/** The TV's connection. It keeps retrying, and the scene carries on meanwhile. */
export class Link {
  private ws: WebSocket | undefined;
  private paw: Paw = 'off';
  private delay = 500;
  private events: LinkEvents;

  constructor(events: LinkEvents) {
    this.events = events;
    this.open();
  }

  setPaw(paw: Paw) {
    this.paw = paw;
    this.send({ t: 'paw', paw });
  }

  private send(message: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  private open() {
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`));
    ws.onopen = () => this.send({ t: 'tv', key: sessionStorage.getItem(KEY) ?? undefined });
    ws.onmessage = (event) => {
      const message = parseJson(event.data) as ToTv;
      if (message.t === 'room') {
        this.delay = 500;
        sessionStorage.setItem(KEY, message.key);
        this.send({ t: 'paw', paw: this.paw });
      }
      this.events.message(message);
    };
    ws.onclose = ({ code }) => {
      const final = code === CLOSE.replaced;
      this.events.down(final);
      if (final) return;
      setTimeout(() => this.open(), this.delay);
      this.delay = Math.min(this.delay * 2, 5_000);
    };
  }
}
