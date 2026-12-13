#!/usr/bin/env python3
"""
Generate macOS/Windows app icons from a source PNG.
Applies Apple's macOS icon guidelines: ~80.5% content ratio with transparent margins.

Usage:
    python3 scripts/generate-icon.py <source.png>
    (or: uv run --with pillow python scripts/generate-icon.py <source.png>)

<source.png> is a square 1024x1024 artwork export (Display P3 or sRGB). Writes the icon
files to src-tauri/icons/ (plus icon-preview.png, which is gitignored). Needs Pillow, and
macOS's iconutil for icon.icns.
"""

from PIL import Image, ImageCms
import io
import os
import sys

# Paths
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
ICONS_DIR = os.path.join(PROJECT_ROOT, "src-tauri", "icons")


def convert_p3_to_srgb(img):
    """Convert a Display P3 image to sRGB so colors render correctly everywhere."""
    p3_profile = img.info.get("icc_profile")
    if p3_profile:
        srgb_profile = ImageCms.createProfile("sRGB")
        p3_cms = ImageCms.ImageCmsProfile(io.BytesIO(p3_profile))
        srgb_cms = ImageCms.ImageCmsProfile(srgb_profile)
        img = ImageCms.profileToProfile(img, p3_cms, srgb_cms, outputMode="RGBA")
    return img


def generate_icon(source_icon, size=1024):
    """Generate the main app icon following Apple's macOS icon guidelines.

    Apple specifies that the icon artwork should be ~824x824 within a 1024x1024 canvas,
    which is about 80.5% of the canvas size, with ~100px margin on each side.
    """
    print(f"Generating {size}x{size} icon...")

    # Load source icon and convert from Display P3 to sRGB
    source = Image.open(source_icon).convert('RGBA')
    source = convert_p3_to_srgb(source)

    # Apple's guidelines: icon content should be ~80% of canvas (824/1024 ≈ 0.805)
    # This leaves proper margins so the icon matches other macOS icons
    icon_content_ratio = 0.805
    content_size = int(size * icon_content_ratio)
    margin = (size - content_size) // 2

    # Resize source icon to content size
    resized = source.resize((content_size, content_size), Image.Resampling.LANCZOS)

    # Create final canvas with transparent margins
    final = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    final.paste(resized, (margin, margin), resized)

    return final


def save_icons(master_icon):
    """Save all required icon sizes for Tauri/macOS."""
    # macOS icon sizes needed
    sizes = {
        'icon.png': 512,           # Main icon
        '32x32.png': 32,
        '128x128.png': 128,
        '128x128@2x.png': 256,
    }
    
    for filename, size in sizes.items():
        resized = master_icon.resize((size, size), Image.Resampling.LANCZOS)
        output_path = os.path.join(ICONS_DIR, filename)
        resized.save(output_path, 'PNG')
        print(f"  Saved {filename} ({size}x{size})")
    
    # Generate .icns file for macOS
    generate_icns(master_icon)
    
    # Generate .ico file for Windows
    generate_ico(master_icon)


def generate_icns(master_icon):
    """Generate macOS .icns file."""
    icns_path = os.path.join(ICONS_DIR, 'icon.icns')
    
    # Create temporary iconset directory
    iconset_dir = os.path.join(ICONS_DIR, 'icon.iconset')
    os.makedirs(iconset_dir, exist_ok=True)
    
    # Required sizes for iconset
    iconset_sizes = [
        ('icon_16x16.png', 16),
        ('icon_16x16@2x.png', 32),
        ('icon_32x32.png', 32),
        ('icon_32x32@2x.png', 64),
        ('icon_128x128.png', 128),
        ('icon_128x128@2x.png', 256),
        ('icon_256x256.png', 256),
        ('icon_256x256@2x.png', 512),
        ('icon_512x512.png', 512),
        ('icon_512x512@2x.png', 1024),
    ]
    
    for filename, size in iconset_sizes:
        resized = master_icon.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(os.path.join(iconset_dir, filename), 'PNG')
    
    # Use iconutil to create .icns
    os.system(f'iconutil -c icns "{iconset_dir}" -o "{icns_path}"')
    
    # Clean up iconset directory
    import shutil
    shutil.rmtree(iconset_dir)
    
    print(f"  Saved icon.icns")


def generate_ico(master_icon):
    """Generate Windows .ico file."""
    ico_path = os.path.join(ICONS_DIR, 'icon.ico')
    
    # ICO file can contain multiple sizes (max 256x256 for ICO format)
    ico_sizes = [256, 128, 64, 48, 32, 24, 16]
    
    images = []
    for size in ico_sizes:
        resized = master_icon.resize((size, size), Image.Resampling.LANCZOS)
        # Convert to RGBA if not already
        if resized.mode != 'RGBA':
            resized = resized.convert('RGBA')
        images.append(resized)
    
    # Save as ICO - Pillow handles multi-size ICO when saving the largest first
    images[0].save(
        ico_path,
        format='ICO',
        append_images=images[1:],
        sizes=[(s, s) for s in ico_sizes]
    )
    
    print(f"  Saved icon.ico (with {len(ico_sizes)} sizes)")


def main():
    if len(sys.argv) != 2 or sys.argv[1] in ("-h", "--help"):
        print("Usage: python3 scripts/generate-icon.py <source.png>")
        print("  <source.png>: square 1024x1024 icon artwork; icons are written to src-tauri/icons/")
        sys.exit(0 if len(sys.argv) == 2 else 1)
    source_icon = sys.argv[1]
    if not os.path.isfile(source_icon):
        print(f"Error: {source_icon} not found")
        sys.exit(1)

    print("🦊 TidyFox Icon Generator")
    print("=" * 40)
    
    # Generate master icon at 1024x1024
    master = generate_icon(source_icon, 1024)
    
    # Save preview
    preview_path = os.path.join(ICONS_DIR, 'icon-preview.png')
    master.save(preview_path, 'PNG')
    print(f"\n📸 Preview saved to: {preview_path}")
    
    # Save all required sizes
    print("\n📦 Generating icon sizes...")
    save_icons(master)
    
    print("\n✅ Done! Icons generated successfully.")


if __name__ == '__main__':
    main()
