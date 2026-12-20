import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

// Share a read-only archive on loopback. Never reuse another app's port.
export async function openGame(pack) {
  const runner = fileURLToPath(new URL('./play.py', import.meta.url));
  const args = [runner, '--port', '0', ...(pack ? ['--pack', pack] : [])];
  const service = spawn(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), args,
    { stdio: ['ignore', 'pipe', 'inherit'] });
  const lines = createInterface({ input: service.stdout });
  try {
    const [line] = await Promise.race([once(lines, 'line'), once(service, 'exit')]);
    const url = String(line).match(/^KO-OP Korea (http:\/\/127\.0\.0\.1:\d+\/)$/)?.[1];
    if (!url) throw Error('Could not start the local game pack');
    return { url, close: () => service.kill() };
  } catch (e) {
    service.kill();
    throw e;
  } finally {
    lines.close();
  }
}

export function localOnly(page, url, external) {
  if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw Error('invalid local origin');
  return page.route('**/*', route => {
    const req = route.request().url();
    if (req.startsWith(url) || /^(blob|data):/.test(req)) return route.continue();
    external?.push(new URL(req).hostname);
    return route.abort();
  });
}
