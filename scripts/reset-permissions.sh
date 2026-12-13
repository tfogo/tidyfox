#!/bin/bash
# Reset all macOS permissions for TidyFox

echo "🔐 Resetting TidyFox permissions..."
tccutil reset All com.tidyfox.tidyfox

if [ $? -eq 0 ]; then
    echo "✅ All permissions reset for TidyFox!"
    echo "   Next launch will be like a fresh install."
else
    echo "❌ Failed to reset permissions"
    exit 1
fi

