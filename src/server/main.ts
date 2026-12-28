import { join } from 'node:path';
import { readConfig } from './config.ts';
import { createGame } from './server.ts';

try {
  const config = readConfig(process.env);
  const root = join(__dirname, '..');
  const server = createGame({ config, publicDir: join(__dirname, 'public'), assetsDir: join(root, 'assets'), log: console.log });
  server.on('error', (error) => { console.error(error.message); process.exit(1); });
  server.listen(config.port, () => {
    console.log(`TV:     ${config.origin}/tv`);
    console.log('Pads join by scanning the code on the TV.');
    if (/\/\/(localhost|127\.)/.test(config.origin)) console.log('A phone cannot reach this address. Set PUBLIC_ORIGIN to this computer\'s network address.');
  });
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
