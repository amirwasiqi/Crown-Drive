import { readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const files = [];

async function walk(dir) {
  for (const entry of await readdir(dir)) {
    const full = join(dir, entry);
    const info = await stat(full);
    if (info.isDirectory()) await walk(full);
    else if (entry.endsWith('.js')) files.push(full);
  }
}

await walk(root);
files.sort();

let failed = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failed += 1;
    console.error(`✖ ${relative(process.cwd(), file)}\n${result.stderr}`);
  }
}

if (failed) {
  console.error(`\nSyntax check failed for ${failed} file(s).`);
  process.exit(1);
}
console.log(`✓ Syntax check passed for ${files.length} backend files.`);
