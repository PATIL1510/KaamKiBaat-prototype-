import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const cacheDir = fs.mkdtempSync(path.join(process.cwd(), 'node_modules', '.kaamkibaat-test-'));
const outfile = path.join(cacheDir, 'voiceToolsAndConfirmation.test.mjs');

try {
  await build({
    entryPoints: ['src/lib/__tests__/voiceToolsAndConfirmation.test.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    packages: 'external',
  });

  const res = spawnSync(process.execPath, ['--test', outfile], { stdio: 'inherit' });
  process.exitCode = res.status ?? 1;
} finally {
  fs.rmSync(cacheDir, { recursive: true, force: true });
}
