# Releasing TidyFox

Releases are built, signed, notarized and published by [`.github/workflows/release.yml`](.github/workflows/release.yml) when a version tag (`v*`) is pushed. Each release is a GitHub Release with `TidyFox.dmg` and `SHA256SUMS.txt`. The DMG has the same name in every release, so this link always downloads the latest one:

```
https://github.com/tfogo/tidyfox/releases/latest/download/TidyFox.dmg
```

TidyFox has no updater: nothing else needs uploading, and installed copies never contact a server.

## Release flow

1. Update the version everywhere:

   ```bash
   ./scripts/bump-version.sh X.Y.Z
   ```

   This updates `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`.

2. Add the entry to [`CHANGELOG.md`](CHANGELOG.md): `## [X.Y.Z] - YYYY-MM-DD`. It becomes the GitHub Release notes (`scripts/release-notes.js` extracts it; the workflow fails before building if the entry is missing or empty).
3. Commit to `main` and wait for CI to pass.
4. Tag the commit and push the tag:

   ```bash
   git tag -a vX.Y.Z -m "TidyFox X.Y.Z"
   git push origin vX.Y.Z
   ```

5. The workflow waits for approval of the `release` environment. Approve it in the Actions tab.

A tag that contains `-` (for example `v1.0.1-rc.1`) is a dry run: the whole build, signing and notarization runs, the DMG is kept as the `TidyFox-macOS` workflow artifact, and no GitHub Release is created. The version check compares the part before the `-` with the files.

## Secrets

All six are **`release` environment secrets** (Settings → Environments → `release`), so only a tag build you approved can read them.

| Secret | What it is |
|---|---|
| `APPLE_CERTIFICATE` | Developer ID Application certificate and private key, exported as `.p12` and base64-encoded (`base64 -i cert.p12 \| pbcopy`) |
| `APPLE_CERTIFICATE_PASSWORD` | Password of that `.p12` |
| `APPLE_SIGNING_IDENTITY` | Signing identity name, e.g. `Developer ID Application: Name (TEAMID)` (`security find-identity -v -p codesigning`) |
| `APPLE_ID` | Apple ID email used for notarization |
| `APPLE_PASSWORD` | App-specific password for that Apple ID (appleid.apple.com → Sign-In and Security → App-Specific Passwords) |
| `APPLE_TEAM_ID` | 10-character Apple Developer Team ID |

Environment settings: required reviewer (you), "Prevent self-review" off, deployment limited to tags matching `v*`.

## Code signing and notarization

Signing and notarizing need an Apple Developer membership, a **Developer ID Application** certificate and an app-specific password. Releases that are already published keep working if the membership or the certificate later lapses; only new releases need them.

Keep signing with the same team: macOS ties Full Disk Access to the app's signing identity, so a different team means users grant it again.

### Signed build on your Mac

```bash
npm ci

export APPLE_SIGNING_IDENTITY="Developer ID Application: Your Name (TEAMID)"
export APPLE_ID="you@example.com"
export APPLE_PASSWORD="xxxx-xxxx-xxxx-xxxx"   # app-specific password
export APPLE_TEAM_ID="TEAMID"

npm run tauri build   # signs the app, and notarizes it when APPLE_ID/APPLE_PASSWORD/APPLE_TEAM_ID are set
```

Without `APPLE_SIGNING_IDENTITY` the build is unsigned, which is fine for local use.

### Checking signatures

```bash
APP=src-tauri/target/release/bundle/macos/TidyFox.app
codesign --verify --deep --strict --verbose=2 "$APP"
spctl -a -t exec -vv "$APP"                # source=Notarized Developer ID
spctl -a -t open --context context:primary-signature -v TidyFox.dmg
```

If notarization is rejected, `xcrun notarytool history` and `xcrun notarytool log <submission-id>` (with `--apple-id`, `--password` and `--team-id`) show why. Common causes: hardened runtime missing, wrong entitlements, an expired certificate, or outdated Command Line Tools.

## Website (Cloudflare Pages)

The website in `website/` deploys from the repository through Cloudflare Pages' Git integration:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Root directory | *(empty: the repository root)* |
| Build command | `cd website && npm ci && npm run build` |
| Build output directory | `website/dist` |
| Node version | from `.node-version` (22) |
| Preview deployments | off |

Pages installs the root dependencies on its own (it finds `package-lock.json` at the root), which the website needs because it imports the app's components and the design system. Redirects and headers are in `website/public/_redirects` and `website/public/_headers`.

## Third-party licenses

After dependency changes, regenerate `THIRD_PARTY_LICENSES.md` with `./scripts/generate-third-party-licenses.sh` (its header lists the prerequisites) and commit it.
