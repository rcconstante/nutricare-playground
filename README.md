# NutriCare screen flows

Open NutriCare.html in a browser to review the gallery offline. It embeds all screenshots, icons and fonts. The website opens at / with the Android test build. The full gallery remains available at /playground. Run npm ci and npm run dev for development, or npm run build and npm start for production.

Choose Account, Donor or Staff, then select a flow. Each flow has multiple rows. Solid arrows indicate the main route, and dashed arrows mark alternate actions. Use Wiring to toggle the arrows. Drag or scroll to pan, pinch or Ctrl/Cmd + scroll to zoom, and use Fit to see the full board. All screens searches every role.

Open a phone to inspect its screenshot. Arrow keys move between screens and through the parts of a long page. Swipe on a phone or use the visible controls. Follow destinations to switch flows and roles. Show flow centers the selected phone. The share icon copies a direct link online and a screen reference offline. Escape closes the viewer. The screens use fictional preview data. Login shortcuts are specific to the local demo and the connected APK requires a real test account.

## Android test build

The APK on the landing page is a signed test build for ARM Android phones. It connects to Supabase. Use only test accounts, fictional records and sample receipts. A staff role requires approval from the database administrator.

Keep signing material and environment files outside this repository. For each update, use a new version and version code, sign with the same key, verify the APK, and update the versioned file in public/downloads and the version, filename, file size and SHA-256 digest in app/release.json. Run npm run build and npm run test:landing to check the download, guide, gallery links and role previews. The tests use the same CHROME_PATH setting as npm run check.

## Refresh captures

Keep the NutriCare Expo project in ../nutricare. Use Node 24, npm ci, then install a local Playwright Chromium shell with npx playwright-core install chromium --only-shell or set CHROME_PATH to its executable. Run npm run capture, npm run offline and npm run check. Then rebuild Next.js. npm run capture reads the adjacent project without writing to it. The delivered gallery works without that project.

capture/render.cjs bundles the current mobile screens with React Native Web. capture/native.jsx supplies a phone-sized navigation shell and local service adapters. capture/flows.cjs opens each screen and its relevant forms, records scroll positions and writes app/screens.json and public/screens. The capture pass normalizes broken apostrophes and separators in displayed copy. Receipt, profile, wallet, conversation and health data are fictional. UI rendered by the operating system, including the keyboard, image picker and crop tool, is outside this gallery. Native alerts and the navigation shell are approximations. No API, Supabase credentials, or payment integration are required.

## Updating the Privacy Policy and Terms and Conditions

Edit [public/privacy.json](public/privacy.json) to update /privacy and the app from 1.0.4. The summary array supplies the onboarding paragraphs. Keep the updated date, contact email and sections with heading and body. Preserve the /privacy.json address. Check the retry flow if the device loses connectivity during onboarding.

Edit [public/terms.json](public/terms.json), including the revision date. Keep plain text fields for updated, contact and the list of sections with heading and body. The website at /terms and the app from 1.0.3 use the same source. Preserve the /terms.json URL on the production domain. Deploying the website updates the next time someone opens the popup. No APK build is needed for text edits.

Run npm run build and npm run test:landing before publishing. Captured screens and the offline gallery are snapshots. Refresh them via the capture procedure above if the wording changes. Include access to the site and domain in project handover.

## Database diagram

Open /database from the homepage or playground. Select a table to see its columns and follow relationships. Solid arrows point from a foreign key to its referenced table. Dashed arrows indicate application logic such as private object paths and wallet lookups. Auth and Storage show only the relevant service fields. Download SVG exports the entire diagram regardless of the current zoom.

The site uses a checked-in schema snapshot, with no live database connection. To refresh it, install the adjacent NutriCare mobile project's development dependencies and run npm run schema here. The generator applies the local migrations to a temporary in-memory PostgreSQL instance and exports only column metadata for the nc schema. Check app/database/model.ts for changes to field positions, connectors, descriptions and application links. Run npm run build and npm run test:landing before deployment.
