#!/bin/bash
# Open the built TidyFox app

APP_PATH="$(dirname "$0")/../src-tauri/target/release/bundle/macos/TidyFox.app"

if [ -d "$APP_PATH" ]; then
    echo "🦊 Opening TidyFox..."
    open "$APP_PATH"
else
    echo "❌ TidyFox.app not found!"
    echo "   Run npm run tauri build first"
    exit 1
fi

