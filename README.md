# TidyFox

A free, open-source Mac app that shows you what's using your disk and helps you clean it up. It finds junk files, duplicates and large files, and lets you review everything before anything is deleted.

**[Download for Mac](https://github.com/tfogo/tidyfox/releases/latest/download/TidyFox.dmg)** · [Website](https://tidyfox.app) · [All releases](https://github.com/tfogo/tidyfox/releases)

![TidyFox Disk Explorer](website/public/demo-disk-explorer.png)

## Features

- **Smart Scan**: one scan that finds junk, duplicates and large files, then walks you through each section to review it.
- **Disk Explorer**: an interactive treemap of your disk. Drill into folders, mark items and delete them.
- **Junk Cleaner**: caches, logs, crash reports, old installers, Xcode and other developer data, and the Trash, grouped by category.
- **Duplicate Finder**: finds files with identical contents and helps you choose which copy to keep.
- **Large File Finder**: the biggest files on your disk, sorted by size.

## Install

1. [Download TidyFox.dmg](https://github.com/tfogo/tidyfox/releases/latest/download/TidyFox.dmg), open it and drag TidyFox to Applications. It needs an Apple Silicon Mac with macOS 12 or later. Releases are signed and notarized.
2. On first launch, TidyFox asks for **Full Disk Access** (System Settings → Privacy & Security → Full Disk Access) so it can see caches and other files macOS protects. Once you grant it, TidyFox runs a first Smart Scan. Scanning never deletes anything.

TidyFox doesn't update itself. To update, download the latest release and replace the app.

## Before you clean

**Clean and Delete remove files permanently. They don't go to the Trash, so keep a backup.**

- Nothing is deleted until you select items and click **Clean** (Smart Scan) or **Delete** (Disk Explorer). Disk Explorer asks you to confirm first; Smart Scan's Clean deletes the selected items straight away.
- TidyFox refuses to delete top-level system folders such as `/System`, `/Library`, `/Applications` and `/usr`, or a home folder itself. These checks match those exact paths only: files and folders inside them can still be selected, so review what you select.

## Privacy

TidyFox makes no network requests: no analytics, no account, no update checks. Logs stay on your Mac in `~/Library/Logs/TidyFox`; debug logging (Settings → Advanced) includes full file paths.

## Status

TidyFox is a side project and isn't actively maintained. There's no support, and issues and pull requests may go unanswered. You're welcome to fork it.

## Build from source

You need macOS with Xcode Command Line Tools (`xcode-select --install`), [Rust](https://rustup.rs/) and Node.js 22.

```bash
git clone https://github.com/tfogo/tidyfox.git
cd tidyfox
npm ci
npm run tauri dev      # run the app with hot reload
npm run tauri build    # build TidyFox.app and a DMG in src-tauri/target/release/bundle/
```

Local builds are unsigned unless `APPLE_SIGNING_IDENTITY` is set. [DEVELOPMENT.md](DEVELOPMENT.md) covers tests, the website, the repository layout and the deletion-safety rules. [RELEASING.md](RELEASING.md) covers signed releases.

If you publish your own build, give it a different name, logo and bundle identifier (`identifier` in `src-tauri/tauri.conf.json`).

## Credits

Thanks to [Syeef Karim](https://github.com/syeef) for design work on the TidyFox website.

TidyFox is built with [Tauri](https://tauri.app/) and [React](https://react.dev/). Third-party licenses are in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

## License

[MIT](LICENSE) © 2026 Tim Fogarty. The TidyFox name and logo are not covered by the license.
