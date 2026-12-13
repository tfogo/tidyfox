#!/bin/bash
# Reset TidyFox to a fresh state (like a new user experience)
# This removes all stored data including the first-run state (the Permission screen and the
# automatic first Smart Scan), preferences, and caches

echo "🦊 Resetting TidyFox to fresh state..."
echo ""

# Remove WebView data (localStorage: settings, scan cache, first-run state)
if [ -d ~/Library/WebKit/com.tidyfox.tidyfox ]; then
    rm -rf ~/Library/WebKit/com.tidyfox.tidyfox
    echo "✓ Removed WebView data (com.tidyfox.tidyfox)"
fi
if [ -d ~/Library/WebKit/tidyfox ]; then
    rm -rf ~/Library/WebKit/tidyfox
    echo "✓ Removed WebView data (tidyfox)"
fi

# Remove preferences
if [ -f ~/Library/Preferences/com.tidyfox.tidyfox.plist ]; then
    rm -f ~/Library/Preferences/com.tidyfox.tidyfox.plist
    echo "✓ Removed preferences (com.tidyfox.tidyfox.plist)"
fi
if [ -f ~/Library/Preferences/tidyfox.plist ]; then
    rm -f ~/Library/Preferences/tidyfox.plist
    echo "✓ Removed preferences (tidyfox.plist)"
fi

# Remove caches
if [ -d ~/Library/Caches/com.tidyfox.tidyfox ]; then
    rm -rf ~/Library/Caches/com.tidyfox.tidyfox
    echo "✓ Removed caches (com.tidyfox.tidyfox)"
fi
if [ -d ~/Library/Caches/tidyfox ]; then
    rm -rf ~/Library/Caches/tidyfox
    echo "✓ Removed caches (tidyfox)"
fi

echo ""
echo "✅ TidyFox has been reset to a fresh state!"
echo "   Next launch will start from the first-run state (the Permission screen and the automatic first Smart Scan)."
