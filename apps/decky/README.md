# PatchHub — bilingual Decky edition

Chinese and English Decky interface based on upstream **v0.7.4**, commit `e9a09f450e3dcb643509ffb7a5f1b82ac3cb5ad2`. Release tag: **`v0.7.4-i18n.1`**. Package/runtime version: **`0.7.4`**. The About panel identifies **Bilingual edition 1**.

## Interface language

At startup, the plugin reads the Steam interface language. Chinese locales, including Simplified and Traditional Chinese, use the preserved Chinese interface; all other or unknown Steam locales use English. It checks SteamClient first, then Steam LocalizationManager. Browser and OS preferences cannot override an unknown console locale. The first business screen waits until the Python host receives the same language, and a failed handshake offers a localized retry.

The choice is made at plugin startup, with no language-setting or data migration required. Existing game names, patch titles, saved source names and user content keep their original text.

## Installation and migration

Download the complete **`patchhub-decky.zip`** from [Fork releases](https://github.com/Mikaru0Mystic/PatchHub-English/releases), then install it through Decky's local ZIP/file installer. If that option is hidden, enable Developer mode in Decky settings. This package bundles the Linux x86-64 native runtime for Steam Deck.

If PatchHub is already installed, finish active tasks and any pending recovery first, then install the complete bilingual ZIP over the same plugin. Keep the plugin named **PatchHub**, with the existing **`patchhub`** folder. Do not create a duplicate or delete its state first. Existing data stays in **`~/.local/share/patchhub`**, including **`sources/rust-v1`** and **`host-v3`**. Keep a migration backup if needed.

Open **… → Decky → PatchHub**. Use **Settings → About → Open fork releases** for future fork updates. Automatic app checks are disabled; source refresh schedules remain active. Recovery of interrupted app-update transactions is preserved.

The upstream terminal installer expects matching release-tag and package versions. This bilingual edition uses a suffixed release tag and the original numeric runtime version, so **manual ZIP installation is the supported route**. `install.sh` only displays the fork release page and does not download or install anything. Do not use an external manager's original-upstream update to replace this fork if you want to keep this bilingual interface.

## What is translated

Decky controls, status/error messages, dialogs, notifications, progress, source settings, cache settings, script-editor controls and Python-host/installer messages retain Chinese and English versions. External game/patch titles, source content, saved source names and Lua scripts are preserved. The optional LAN browser interface and Windows app are outside this Decky translation; Remote is off until explicitly enabled.

Protocol IDs, paths, source URLs, schema v5 and installation behavior are unchanged. New supported ZIP/EXE installations overwrite their recipe targets and do not guarantee automatic rollback. If extraction is canceled or fails after writing files, those files can remain. Close the game and pause Steam updates before installation, and keep the game/save backups you need.

## Runtime and package provenance

The localized frontend and Python host are built from this fork. The Rust core and worker are unchanged binaries from the official upstream v0.7.4 release, not a new Rust build:

| File | SHA-256 |
| --- | --- |
| Upstream `patchhub-decky.zip` | `af340ebd6331e9514a0452ba8faa96583fcf17795490768ec507df301c53196a` |
| `bin/patchhub-core` | `db2654652850fdd9abc061c200e19759d9105a92500dd883849fd1858f89a82d` |
| `bin/patchhub-worker` | `045eab42926c672b7fa09f929361fd431dd4d81b3be6c56bdcdca2c41074dd9d` |

The package preserves the MIT license and dependency licenses, unchanged dependency SBOM, generated protocol and runtime hash manifest. The native provenance record is included as `english-native-provenance.json` in the installed package. Native source/build equivalence has not been independently reproduced.

The Python host supplies trusted platform identity, fixed runtime paths and RPC/event bridging. The Rust core owns source handling, downloads, extraction, installation and history. The frontend cannot choose executable paths or execute shell commands. Root Loader drops the CLI to the trusted Steam user. The existing source and installer validation remains intact.

No physical Steam Deck or real-game patch-installation test is claimed for this translation. See the repository's bilingual release notes for the completed type, unit and package checks. Upstream copyright © 2026 PatchHub contributors; MIT license retained.
