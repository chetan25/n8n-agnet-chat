# PWA Icons

This directory contains SVG icons for the Multi-Purpose Chat App PWA.

## Icon Files

- **favicon.svg** - Browser favicon (32x32)
- **icon.svg** - General purpose icon (512x512)
- **icon-192x192.svg** - Standard PWA icon (192x192)
- **icon-512x512.svg** - High-resolution PWA icon (512x512)
- **apple-touch-icon.svg** - Apple touch icon for iOS (180x180)

## Design

The icons feature:
- **Chat bubble** - Represents the chat functionality
- **Message lines** - Indicates conversation/communication
- **Plus badge** - Represents the multi-purpose nature of the app
- **Indigo gradient** - Matches the app's color scheme (#6366F1 to #4F46E5)

## Converting to PNG (Optional)

If you need PNG versions for better compatibility, you can convert the SVG files using:

```bash
# Using ImageMagick
convert -background none -size 192x192 icon-192x192.svg icon-192x192.png
convert -background none -size 512x512 icon-512x512.svg icon-512x512.png

# Or using online tools like:
# - https://cloudconvert.com/svg-to-png
# - https://convertio.co/svg-png/
```

Modern browsers support SVG icons natively, so PNG conversion is optional.

