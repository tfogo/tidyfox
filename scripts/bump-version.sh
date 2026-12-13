#!/bin/bash
# bump-version.sh - Update version numbers across the project
#
# Usage: ./scripts/bump-version.sh <version>
# Example: ./scripts/bump-version.sh 1.0.1
#
# Updates package.json, package-lock.json, src-tauri/tauri.conf.json, src-tauri/Cargo.toml
# and src-tauri/Cargo.lock. Works on macOS and Linux. See RELEASING.md for the release flow.

set -euo pipefail

VERSION="${1:-}"

if [ -z "$VERSION" ]; then
  echo "Usage: $0 <version>"
  echo "Example: $0 1.0.1"
  exit 1
fi

# Validate version format (semver without v prefix)
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Error: Version must be in format X.Y.Z (e.g., 1.0.1)"
  exit 1
fi

cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo "Updating version to $VERSION..."

# Update package.json and package-lock.json
echo "  - package.json, package-lock.json"
npm version "$VERSION" --no-git-tag-version --allow-same-version >/dev/null

# Update src-tauri/tauri.conf.json
echo "  - src-tauri/tauri.conf.json"
sed -i.bak "s/\"version\": \"[^\"]*\"/\"version\": \"$VERSION\"/" src-tauri/tauri.conf.json \
  && rm -f src-tauri/tauri.conf.json.bak

# Update src-tauri/Cargo.toml
echo "  - src-tauri/Cargo.toml"
sed -i.bak "s/^version = \"[^\"]*\"/version = \"$VERSION\"/" src-tauri/Cargo.toml \
  && rm -f src-tauri/Cargo.toml.bak

# Refresh src-tauri/Cargo.lock (records the app's own version)
echo "  - src-tauri/Cargo.lock"
(cd src-tauri && cargo metadata --format-version 1 >/dev/null)

echo ""
echo "✅ Version updated to $VERSION in all files"
echo ""
echo "Verify the changes:"
echo "  git diff -- package.json package-lock.json src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock"
echo ""
echo "Next steps (see RELEASING.md):"
echo "  1. Add a \"## [$VERSION] - YYYY-MM-DD\" entry to CHANGELOG.md (it becomes the GitHub Release notes)"
echo "  2. Commit (\"Release $VERSION\") to main"
echo "  3. git tag -a v$VERSION -m \"TidyFox $VERSION\""
echo "  4. git push origin v$VERSION, then approve the release deployment"
