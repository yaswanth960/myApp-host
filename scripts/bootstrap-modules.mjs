#!/usr/bin/env node
/**
 * Multi-repo host: clone module repos into modules/* (see config/module-manifest.json).
 *
 * BOOTSTRAP_MODULES=off|auto|force
 *   off   — do nothing
 *   auto  — clone only if target packagePath has no package.json (default)
 *   force — remove target dir and clone every module
 *
 * GH_PAT — optional, for private GitHub repos (contents:read).
 * options.ciForce in manifest: if true and CI env is set, same as force for clone decisions.
 */
import { readFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const manifestPath = join(root, 'config', 'module-manifest.json');

function readJson(p) {
  return JSON.parse(readFileSync(p, 'utf8'));
}

const manifest = readJson(manifestPath);
const mode =
  process.env.BOOTSTRAP_MODULES ||
  manifest.options?.defaultBootstrapMode ||
  'auto';

if (mode === 'off') {
  console.log('[bootstrap-modules] BOOTSTRAP_MODULES=off, skipping.');
  process.exit(0);
}

const ciForce = Boolean(process.env.CI) && Boolean(manifest.options?.ciForce);
const effectiveForce = mode === 'force' || ciForce;

function withAuth(url) {
  const pat = process.env.GH_PAT;
  if (pat && url.includes('https://github.com/')) {
    return url.replace('https://github.com/', `https://x-access-token:${pat}@github.com/`);
  }
  return url;
}

function run(cmd) {
  const r = spawnSync(cmd, { shell: true, stdio: 'inherit' });
  if (r.error) {
    throw r.error;
  }
  return r.status ?? 1;
}

function gitCloneWithRef(url, ref, dest) {
  const u = withAuth(url);
  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }
  mkdirSync(dirname(dest), { recursive: true });

  let st = run(`git clone --depth 1 --branch "${ref}" "${u}" "${dest}"`);
  if (st === 0 && existsSync(join(dest, 'package.json'))) {
    return;
  }

  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }
  st = run(`git clone "${u}" "${dest}"`);
  if (st !== 0) {
    process.exit(st);
  }
  st = run(`git -C "${dest}" checkout "${ref}"`);
  if (st !== 0) {
    process.exit(st);
  }
  if (!existsSync(join(dest, 'package.json'))) {
    console.error(`[bootstrap-modules] no package.json in ${dest} after clone`);
    process.exit(1);
  }
}

for (const mod of manifest.modules) {
  const { id, packagePath, git: gitInfo } = mod;
  if (!id || !packagePath || !gitInfo?.url || !gitInfo?.ref) {
    console.error('[bootstrap-modules] invalid module entry:', mod);
    process.exit(1);
  }

  const dest = join(root, packagePath);
  const hasPackage = existsSync(join(dest, 'package.json'));

  if (mode === 'auto' && !effectiveForce && hasPackage) {
    console.log(`[bootstrap-modules] auto: keep existing ${id} at ${packagePath}`);
    continue;
  }

  if (existsSync(dest)) {
    console.log(`[bootstrap-modules] removing ${dest}`);
    rmSync(dest, { recursive: true, force: true });
  }

  console.log(`[bootstrap-modules] cloning ${id} @ ${gitInfo.ref} -> ${packagePath}`);
  gitCloneWithRef(gitInfo.url, gitInfo.ref, dest);
}

console.log('[bootstrap-modules] done.');
