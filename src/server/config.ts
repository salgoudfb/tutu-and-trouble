import { networkInterfaces } from 'node:os';

export interface Config { port: number; origin: string; hosts: Set<string> }

/** The first private IPv4 address, which on a home network is usually the one a phone can reach. */
function lanAddresses(): string[] {
  return Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i!.address);
}

export function readConfig(env: NodeJS.ProcessEnv, addresses?: string[]): Config {
  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be a port number');
  if (!env.PUBLIC_ORIGIN && env.NODE_ENV === 'production') {
    // Inside a container the detected address is Docker's own, which no phone can reach.
    throw new Error('Set PUBLIC_ORIGIN to the address phones use, for example http://192.168.1.50:8090');
  }
  addresses ??= env.PUBLIC_ORIGIN ? [] : lanAddresses();
  const url = new URL(env.PUBLIC_ORIGIN || `http://${addresses[0] ?? 'localhost'}:${port}`);
  if (!/^https?:$/.test(url.protocol) || url.pathname !== '/' || url.search || url.hash || url.username) {
    throw new Error('PUBLIC_ORIGIN must be only http(s)://host[:port]');
  }
  const local = ['localhost', '127.0.0.1', ...(env.PUBLIC_ORIGIN ? [] : addresses)];
  return { port, origin: url.origin, hosts: new Set([url.host, ...local.map((h) => `${h}:${port}`)]) };
}
