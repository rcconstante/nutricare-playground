# NutriCare screen flows

Open NutriCare.html in a browser to review the gallery offline. It embeds all screenshots, icons and fonts. The website opens at / with the Android test build. The full gallery remains available at /playground. Run npm ci and npm run dev for development, or npm run build and npm start for production.

Use the role shortcuts, sidebar or search to move between flows. Drag to pan, scroll to move and pinch or Ctrl/Cmd + scroll to zoom. Click a screenshot to inspect it. In the viewer, use left/right for screens and up/down for longer pages. Escape closes the viewer. The arrows between frames show review order, including alternative states. This is a view-only gallery.

## Android test build

The APK on the landing page is a signed test build for ARM Android phones. It connects to Supabase. Use only test accounts, fictional records and sample receipts. A staff role requires approval from the database administrator.

Keep signing material and environment files outside this repository. For each update, use a new version and version code, sign with the same key, verify the APK, and update the versioned file in public/downloads and the version, filename, file size and SHA-256 digest in app/release.json. Run npm run build and npm run test:landing to check the download, guide, gallery links and role previews. The tests use the same CHROME_PATH setting as npm run check.

## Refresh captures

Keep the NutriCare Expo project in ../nutricare. Use Node 24, npm ci, then install a local Playwright Chromium shell with npx playwright-core install chromium --only-shell or set CHROME_PATH to its executable. Run npm run capture, npm run offline and npm run check. Then rebuild Next.js. npm run capture reads the adjacent project without writing to it. The delivered gallery works without that project.

capture/render.cjs bundles the current mobile screens with React Native Web. capture/native.jsx supplies a phone-sized navigation shell and local service adapters. capture/flows.cjs opens each screen and its relevant forms, records scroll positions and writes app/screens.json and public/screens. The capture pass normalizes broken apostrophes and separators in displayed copy. Receipt, profile, wallet, conversation and health data are fictional. UI rendered by the operating system, including the keyboard, image picker and crop tool, is outside this gallery. Native alerts and the navigation shell are approximations. No API, Supabase credentials, or payment integration are required.
