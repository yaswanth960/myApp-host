# Multi-repo host (integration at build time)

The host app (`apps/main-app` + `android/`, `ios/`, `metro`, root `package.json`) is the **only** deliverable. Feature packages are listed in `config/module-manifest.json` and may be **cloned** into `packages/*` at `git.ref` (tag, branch, or commit) by `scripts/bootstrap-modules.mjs` before `npm ci`.

| Env | Behavior |
|-----|----------|
| `BOOTSTRAP_MODULES=off` | No cloning |
| `BOOTSTRAP_MODULES=auto` (default) | Clone only if `packages/<name>` has no `package.json` |
| `BOOTSTRAP_MODULES=force` | Remove each `packagePath` and clone |
| `GH_PAT` | Optional; for private GitHub repos with `contents:read` |
| `CI` + `options.ciForce: true` in manifest | Treated like `force` (for pipelines where the host no longer vendors modules) |

## What you have to do manually (checklist)

### One-time: GitHub / org

1. **Create** one repo per module (e.g. `mutual-funds`, `credit-cards`, `insurance`, `shared-ui`, `shared-utils`) and keep the **host** repo (this app) separate.
2. **Set branch protection** on `main` (required reviews, no force-push).
3. **Add** `CODEOWNERS` in each repo so the right team owns reviews.
4. In the **host** repo, add a **secret** `GH_PAT` (Actions) if module repos are **private** — a fine-scoped PAT with `contents: read` to those repos only.

### Per module: split code from this monoreopy

5. For each `packages/<id>/`, **copy** (or `git filter-repo`) that tree into the new module repo, preserving `package.json` `name` (e.g. `@myorg/mutual-funds`).
6. In the module repo, add **its own** `.github/workflows/ci.yml` (lint, `tsc --noEmit`, tests).
7. **Tag** releases the host can pin, e.g. `git tag v1.0.0 && git push origin v1.0.0` (same string as in `config/module-manifest.json` `git.ref`).

### Host repo: wire the manifest

8. Edit **`config/module-manifest.json`**: set each `git.url` to the real `https://github.com/<org>/<repo>.git` and `ref` to the **tag** (or commit SHA) you want to ship.
9. If the host will **not** keep package sources in git anymore: delete the corresponding folders under `packages/`, add them to **`.gitignore`**, and set in `module-manifest.json` `options.ciForce: true` so CI re-clones every run (or use `BOOTSTRAP_MODULES=force` in the workflow).
10. After the first full clone + install, run **`npm install`** at the host root, commit the updated **`package-lock.json`**, and verify **`npm run build`** and a device build.

### Local development

11. **Option A — modules still in the host:** do nothing; `auto` keeps existing `packages/*`.
12. **Option B — work against a feature branch in a module repo:** run  
    `rm -rf packages/mutual-funds && git clone -b <branch> <url> packages/mutual-funds`  
    (or set `BOOTSTRAP_MODULES=force` once) then `npm install` from the host root.
13. **Option C — change only a tag in the host:** open a host PR that bumps `git.ref` in the manifest; CI bootstraps and builds the integrated app.

### Native / platform rules

14. If a module adds **new native** dependencies (CocoaPods, Gradle), the **host** `ios/` and `android/` and `Podfile` / Gradle must be updated in a **host** PR; document this in the module’s README so teams don’t break integration.

This flow matches “independent release lines + clear ownership + integration only at host build” — the **glue** is the manifest, `bootstrap-modules.mjs`, and CI ordering (bootstrap **before** `npm ci`).

<!-- hello -->
