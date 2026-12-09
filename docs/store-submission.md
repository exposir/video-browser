# Chrome Web Store Submission Kit — Video Browser v1.0.0

## 1. Upload Package
- File: `dist/video-browser-v1.0.0.zip` (run `npm run build` to regenerate)

## 2. Store Listing
- **Name:** Video Browser
- **Summary (EN, <=132 chars):** Local-only HTML5 & MSE video buffer inspector and saver with an interactive floating panel. Single-source, zero extra requests.
- **Summary (ZH):** 单源零重复请求捕获非 DRM HTML5/MSE 视频流，提供可拖拽毛玻璃悬浮面板按需保存到本地。
- **Category:** Productivity / Developer Tools
- **Privacy Policy URL:** `https://github.com/exposir/video-browser/blob/main/PRIVACY.md`
- **Homepage / Support URL:** `https://github.com/exposir/video-browser`

## 3. Single Purpose Description (Required by CWS)
Video Browser has a single purpose: allowing users to inspect and save unencrypted, non-DRM HTML5 `<video>` and MediaSource (MSE) media streams that are already playing in their browser tab, using a single source without issuing duplicate network requests.

## 4. Permission Justifications (Required by CWS)
- **`downloads`**: Used exclusively when the user clicks Save (or enables optional auto-save) to save a direct-URL non-DRM `<video>` file to the user's local Downloads directory when CORS prevents in-page Blob export.
- **`storage`**: Used solely to persist user preferences locally via `chrome.storage.local` (floating panel toggle, manual/auto-save mode, fMP4 muxing toggle, memory limit, and dragged pill coordinates).
- **`tabs`**: Used to associate captured media session metadata with the active tab, aggregate sessions across embedded `<iframe>`s within that tab, route user-triggered Save commands to the matching frame, and update the toolbar badge.
- **Host permissions (`<all_urls>` via content scripts)**: Standard HTML5 `<video>` and `MediaSource` playback can occur on any website the user visits. The content script passively observes non-DRM media buffers locally without transmitting any page data externally, and automatically skips DRM-protected (`mediaKeys` / `encrypted`) streams.
- **Remote code**: None. All code (including Preact + Signals UI and pure-JS fMP4 muxer) is bundled locally inside the extension package.

## 5. CWS Review Risk Note
- Do **not** mention YouTube or copyrighted streaming platforms in the Chrome Web Store listing copy or screenshots (Chrome Web Store policy prohibits extensions marketed as YouTube downloaders).
- Keep all listing screenshots focused on standard HTML5/MSE demo streams.
