# PatchHub — bilingual Decky edition

A Chinese and English interface for the [PatchHub Steam game patch manager](https://github.com/Mabinogi-Cichol/patchhub). PatchHub scans your installed Steam library, finds patches in your configured sources, and downloads and installs the supported formats. Other results can be opened on their source websites.

This fork is based on upstream **v0.7.4**, commit **`e9a09f450e3dcb643509ffb7a5f1b82ac3cb5ad2`**. The bilingual release is **`v0.7.4-i18n.1`**. The package and native runtime retain the numeric version **`0.7.4`**; **Settings → About** identifies **Bilingual edition 1**.

## Interface language

At startup, the plugin reads the Steam interface language. Chinese locales, including Simplified and Traditional Chinese, use the preserved Chinese interface; all other or unknown Steam locales use English. It checks SteamClient first, then Steam LocalizationManager. Browser and OS preferences cannot override an unknown console locale. The first business screen waits until the Python host receives the same language, and a failed handshake offers a localized retry.

The choice is made at plugin startup, with no language-setting or data migration required. Existing game names, patch titles, saved source names and user content keep their original text.

## Install on Steam Deck

1. Install and enable [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader).
2. Download **`patchhub-decky.zip`** from [this fork's releases](https://github.com/Mikaru0Mystic/PatchHub-English/releases). Use the complete ZIP, not GitHub's source-code archive.
3. Open Decky settings and use its local ZIP/file installer. Some Decky versions require enabling Developer mode before this option appears.
4. Select the ZIP, then open **… → Decky → PatchHub**. The plugin remains named **PatchHub**.

The package is for **Linux x86-64**, including the Steam Deck. Its native runtime is bundled; a separate Rust, Wine or Python package installation is not required for normal use through Decky.

### Replace an existing PatchHub installation

Finish any active download, patch installation or recovery operation before replacing the plugin. Back up important game files and the existing PatchHub state if you need a migration backup. Install the complete bilingual ZIP through Decky over the existing **PatchHub** installation; do not create a second plugin folder or delete its data first.

This fork preserves the upstream plugin identity, the `patchhub` folder, protocol v5, source IDs and data paths. Existing settings and records stay under **`~/.local/share/patchhub`**, including **`sources/rust-v1`** and **`host-v3`**. Existing source display names and source-provided titles are preserved, so those can still contain Chinese.

### Updates

Open **Settings → About → Open fork releases** to find later bilingual ZIPs. Install them through Decky's local installer. Automatic *app* release checks are disabled in this edition so they cannot replace the interface with an upstream build without this localization. **Patch-source refreshes and their schedules still work normally.** Recovery of an unfinished older app update remains available.

The upstream terminal installer requires an exact match between release tags and package versions. Because this edition uses an fork release tag and the original numeric runtime version, **manual ZIP installation is the supported route**. This fork's `install.sh` only prints that route and performs no download or installation. The Python recovery implementation and its security checks remain in the source.

If another plugin manager tracks the original PatchHub repository, exclude PatchHub from that manager's upstream app updates and use the fork release page.

## Translation coverage

The Decky game list, patch details, source settings, script editor controls, cache controls, progress and recovery screens, dialogs, notifications, accessibility labels, shared status descriptions and Python-host/installer error messages support both Chinese and English.

Game names, patch titles and descriptions, saved source names, imported Lua code and content returned by external patch sources are not translated. Language facts such as “Simplified Chinese” still describe the actual patch language; this fork does not translate the patches themselves. Protocol keys, source IDs, paths, parser rules, patch-source URLs and installation behavior are unchanged.

The optional standalone LAN browser interface and Windows application retain the upstream language. Remote access remains off until explicitly enabled. This release targets the **Decky interface**.

## Installation behavior

The underlying v0.7.4 installer is unchanged. Supported ZIP/EXE patches use overwrite installation: a canceled or failed extraction can leave files that were already written. PatchHub does not promise automatic rollback of every patch. Close the game and pause Steam updates before applying patches; keep any backups needed to restore your game or saves.

EXE patch support is the upstream static extraction workflow in its worker sandbox. It does not run arbitrary Windows installers. Historical operations and recovery records retain the upstream handling.

## Native runtime provenance

The localized frontend and Python host are built from this fork. **The Rust binaries are reused byte-for-byte from the official upstream v0.7.4 Decky release; they were not rebuilt for this translation.** The dependency versions, lockfiles, protocol schema, source scripts and existing dependency SBOM are unchanged.

Upstream archive: [v0.7.4/patchhub-decky.zip](https://github.com/Mabinogi-Cichol/patchhub/releases/download/v0.7.4/patchhub-decky.zip)

| File | SHA-256 |
| --- | --- |
| Upstream ZIP | `af340ebd6331e9514a0452ba8faa96583fcf17795490768ec507df301c53196a` |
| `bin/patchhub-core` | `db2654652850fdd9abc061c200e19759d9105a92500dd883849fd1858f89a82d` |
| `bin/patchhub-worker` | `045eab42926c672b7fa09f929361fd431dd4d81b3be6c56bdcdca2c41074dd9d` |

The package includes the upstream MIT license, dependency license files, SBOM, runtime hash manifest and [native provenance record](docs/english-native-provenance.json). Matching published bytes is not an independent reproduction of the Rust build.

## Development and validation

Use the locked dependency graph:

```sh
npm ci --ignore-scripts
python3 scripts/project_version.py --check
npm run typecheck
npm run test -w apps/decky
node scripts/test-ui-contract.mjs
npm run build:decky
python3 -m unittest discover -s scripts -p 'test_install_decky.py'
python3 -m unittest discover -s scripts -p 'test_decky_bootstrap.py'
```

The targeted host checks run from `apps/decky/backend`:

```sh
python3 -m unittest test_i18n test_app_update test_app_update_process test_source_service test_source_tasks
```

For a complete package, place the verified native binaries under `target/linux/release/`, run `npm run package:plugin -w apps/decky`, then run `python3 scripts/package-artifacts.py --platform decky` with the matching dependency SBOM at `.artifacts/dependencies.cdx.json`. To rebuild the native runtime instead, use the upstream Rust 1.94 toolchain and build instructions, regenerate the SBOM and update the provenance accordingly.

The fork's bilingual validation workflow has read-only permissions. The inherited upstream publishing workflow is gated to the original upstream repository; pushing a fork tag does not automatically publish a release. Fork releases are packaged and published deliberately.

Unit, presentation, type and package checks are recorded in the bilingual release notes. This translation has not yet been tested on a physical Steam Deck, so it does not claim hardware or real-game patch-installation verification.

## Attribution

PatchHub is copyright © 2026 PatchHub contributors and distributed under the [MIT license](LICENSE). This fork preserves that license and upstream attribution. Original design, client and source-development documents remain available in this repository and in the [upstream v0.7.4 README](https://github.com/Mabinogi-Cichol/patchhub/blob/v0.7.4/README.md).
