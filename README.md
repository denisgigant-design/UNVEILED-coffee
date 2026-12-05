# Unveiled Coffee

Static website, ready for a GitHub Pages or other static host. All media needed by the site is local. No API credentials, Higgsfield credits or installation of npm dependencies are required.

## Run locally

From this directory, run `npm run dev`, then open `http://localhost:5173` in a browser. Alternatively, run `python3 -m http.server 5173` in this directory. Do not double-click index.html: the video is loaded using fetch and ES modules over HTTP.

## Deploy

Run `npm run build`. Upload the contents of `dist/` (not the enclosing folder) to a static host. The separately supplied deployment ZIP already has index.html at the root and can be uploaded directly. All site paths are relative. No live deployment is included.

## Media and interaction

The three uploaded Seedance Mini clips were inspected at start, middle and end and joined in the order entrance (29704), machine (29702), shelf (29703). 1280x720, 24 fps, 18.125 s, no audio. The all-keyframe H.264 file is 16.6 MB, fetched as a Blob on desktop for gated scroll seeking. On touch/phone screens and reduced-motion devices, the film is replaced by five still frames extracted from the footage. The amber atmosphere uses a small Canvas 2D layer, not WebGL. The interactive carousel uses real packshot cutouts with CSS perspective and drag/swipe, not GLB models or true 360-degree rotation. Keyboard arrows, dots and named blend tabs are available. The shelf footage shows a black Dawn pouch; the carousel uses its correct kraft packshot. No paid regeneration was requested.

## Outstanding information

Location, hours, email, social links, actual product range, prices, sourcing and roasting information have not been confirmed. No fictional address or transactional claims are used. The save-blend button stores the selected blend locally on that device only; there is no shopping cart, checkout, email delivery or order placed. Brand copy and blend names are provisional.

## Verification

Build and JavaScript syntax checks pass. Browser localhost navigation was blocked by the test environment policy, so the exact HTML/CSS and JavaScript were tested in an isolated inline Chromium document with local media embedded. Desktop video readiness 4 and correct seek timestamps at 5 beats; mobile no film loaded; carousel next/prev and save worked; no JS exceptions or horizontal overflow at 1440x900 and 393x852. Visual screenshots were inspected. Live hosting, real network fetch on the deployed host, and external Google Fonts have not been verified. The implementation uses dependency-free ES modules and a small build copy script instead of Vite/GSAP/Lenis; this preserves static portability while keeping the requested scroll behavior. 
