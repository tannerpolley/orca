# Fork workflow

This fork carries a few small commits on top of [stablyai/orca](https://github.com/stablyai/orca): TeX after a spaced number in chat (`$4.3 \times 10^{-8}$`), one-line sidebar cards (Settings › Card style › Minimal), and this file.

## Setup

Use Node 24, as `package.json` requires. `pnpm` runs whichever `node` is first on `PATH`:

```bash
export PATH="$HOME/.local/share/vite-plus/js_runtime/node/24.22.1/bin:$PATH"
git remote add upstream https://github.com/stablyai/orca.git   # once
```

Packaging also needs Docker (it builds the Wayland clipboard helper) and the separate `mobile/` install below.

## Move to a new upstream release

Fetch one tag. This clone is shallow, so `git fetch upstream --tags` downloads upstream's whole history (over 2.5 GB).

```bash
NEW=v1.4.288                # release to move to
BASE=3b8a087f               # upstream commit or tag the fork commits sit on now
git fetch --depth 1 --no-tags upstream tag "$NEW"
git switch -c "fork/$NEW"   # new branch, so the old one stays as a fallback
git rebase --onto "$NEW" "$BASE"
```

Next time, `BASE` is the tag you just used. `--onto` needs no shared history, so it works in a shallow clone.

Conflicts are most likely in `src/renderer/src/components/sidebar/workspace-card/template/default-workspace-card.json`. Keep upstream's new parts in the title row and leave `hasMetaRow` false for `vars.v2`; the test beside it fails if a part goes missing.

## Build and install on Linux

```bash
pnpm install --frozen-lockfile
pnpm -C mobile install --frozen-lockfile
pnpm run build:desktop
pnpm run ensure:electron-runtime
pnpm exec electron-builder --config config/electron-builder.config.cjs --linux deb --x64 --publish never
```

The package is `dist/orca-ide_<version>_amd64.deb`, with the unpacked app in `dist/linux-unpacked/`. Replace `--linux deb` with `--linux dir` for the unpacked app only. `pnpm run build:linux` also builds the AppImage and rpm, and the rpm needs `rpmbuild`.

Quit Orca, then install over the release:

```bash
sudo dpkg -i dist/orca-ide_*_amd64.deb
```

- **Version:** release tags carry the right version, but `main` carries an old one (1.4.214) that would install as a downgrade. When building from `main`, prefix the `electron-builder` command with `ORCA_LOCAL_BUILD_VERSION=<release>`.
- **Updates:** an in-app update installs the official release over the fork. Dismiss it, rebase and rebuild instead.
- **SSH hosts:** local builds leave out `orcad-template`, the server Orca installs on SSH hosts, because it needs prebuilt modules from upstream's CI. Use the official release if you need to set up SSH hosts.
- **Go back:** install the official `.deb` from [upstream's releases](https://github.com/stablyai/orca/releases) the same way.

## Low-RAM build and checks

`pnpm check:changed` and the build start many processes at once. Under a 12 GB limit, the default gate stalled for over 10 minutes; limited to 8 cores, it finished in about 2.

```bash
export GOMAXPROCS=4 NODE_OPTIONS=--max-old-space-size=4096

# Check only the project you touched
pnpm tc:web                 # renderer
pnpm tc:node                # main process and src/shared

# Or check everything with fewer threads
pnpm typecheck --checkers=2
pnpm typecheck --compiler=bun --bun-concurrency=1 --bun-threads=2

# Full gate, three steps at a time
taskset -c 0-7 pnpm check:changed --maxWorkers=1
```

Once those pass, use `pnpm run build:desktop:assets` in place of `build:desktop`. It is the same build without repeating the full typecheck.
