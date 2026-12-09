# Privacy Policy — Video Browser

**Last updated:** December 2026

Video Browser is a local-only Chrome extension for inspecting and saving non-DRM HTML5 / MediaSource (MSE) media streams directly from the user's browser playback pipeline.

## Data Collection & Transmission

- **No personal data collected:** Video Browser does not collect, store, sell, or transmit any personally identifiable information, browsing history, media URLs, or usage telemetry to any external server.
- **100% local processing:** All media stream buffering, fMP4 remuxing, and file export happen strictly locally inside your browser.
- **Local preferences only:** User preferences (such as floating panel visibility, auto-save preference, memory budget, and panel position) are stored solely in `chrome.storage.local` on your device.

## Permissions Used

- `downloads`: Saves user-selected non-DRM media files to your local Downloads folder.
- `storage`: Persists your local extension preferences on-device.
- `tabs`: Coordinates detected media sessions across frames within the active tab and updates the extension badge.
- `<all_urls>` (content scripts): Allows the extension to detect standard HTML5 `<video>` and non-DRM `MediaSource` playback on any webpage you visit. DRM-protected streams (EME / `mediaKeys`) are automatically detected and excluded.

## Contact

For questions or issues, please open an issue at:
https://github.com/exposir/video-browser/issues
