# Groundpad - Project Notes

## Current state
- Electron app, clean typing pad only (recorder removed for now)
- Rich text: font type, size, Bold, Italic, Underline, Strikethrough
- Text color, highlight, alignment, bullet/numbered lists, clear format
- Right-click menu: Bold, Italic, Underline, Strikethrough, Cut, Copy, Paste, Select All
- Auto-saves text in localStorage, survives close/reopen
- Save button + Ctrl+S: Save As picker, saves .html to chosen location
- Files: index.html, style.css, app.js, main.js, preload.js, package.json

## Packaging discussed
- Windows installer: electron-builder, npm run dist -> dist/Groundpad Setup 1.0.0.exe
- Unsigned, SmartScreen warning expected
- Play Store: wrap web code with Capacitor, $25 Play Console, signed .aab
- App Store: $99/year + Mac/Xcode, later
- Microsoft Store: possible from Electron build

## Revenue idea
- Free pad, Pro: record voice while typing + tap word to hear moment,
  PDF/Word export, cloud backup, templates
- Price test: KES 199/month or KES 999/year
- Target user: TO DECIDE (students / teachers / creators / office)

## Tomorrow: next step
1. Confirm pad + formatting + save all working
2. Decide target user
3. Choose: build Windows installer, OR start Capacitor Android wrap,
   OR add back voice recording cleanly as Pro feature
