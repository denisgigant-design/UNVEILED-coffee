# Unveiled Coffee

Static GitHub Pages website. Serve the repository root with an HTTP server. No build or API keys are required.

## Scroll film

The three uploaded clips (entrance, espresso machine, shelf) form one silent, all-keyframe H.264 video, 435 frames at 24 fps, 1280 × 720. The ten public/film.partNN files are consecutive byte ranges of that MP4. src/samples.js contains the AVC configuration and byte offsets. Regenerate those offsets if replacing the film.

The player prioritizes parts near the scroll position and decodes requested frames with WebCodecs. An inline video fallback seeks in the reassembled file. Touch and desktop use the same player. Reduced motion starts with stills and offers an opt-in. Source cuts remain intact.

## Collection

Four standalone glTF 2.0 binaries under public/models include geometry and base color and metallic/roughness textures. The small WebGL viewer targets these models. Drag the centre pouch, tap or swipe either side, use the arrow controls or choose a blend by name. In larger view, drag in either direction or use the rotate and front view controls. The original image carousel remains available without WebGL.

Front designs follow the supplied images. Reverse printing and depth are interpretations. Dawn uses matte black with a golden sunrise throughout. Saving a blend only records a preference on the device. The site is a concept and accepts no orders.

Open tests/portrait.html to check narrow layout and scroll behavior on a desktop browser.

## Interactive scenes

Link directly to #craft for the exploded espresso machine or #shelf for the individual coffee previews. The four detail labels are concept copy. Their anchors and the shelf hit areas are measured in the original frame coordinates. Focus images 1 and 2 are exact film samples 231 and 434 for reduced motion. The film plays on touch devices. At rest the four pouches stay in the exact last frame. Only a selected pouch dissolves to its fitted GLB. Tap it again or use Show all to clear the selection. Select a pouch with a tap, arrows, dots or a swipe beside the lit pouch. Each oval name button toggles the pouch above it. Drag the selected pouch in any direction to rotate it, even during the opening turn. Twist with two fingers or Shift-drag horizontally for roll. Shift with the arrow keys rotates by steps. Front restores the resting orientation. Each selection plays the Unveil clip once unless reduced motion is enabled. Static renders provide a fallback without WebGL. The lower carousel keeps its own independent selection and viewer. Prices and tasting profiles are placeholders. The inline demo basket uses session storage and collects no payment.
