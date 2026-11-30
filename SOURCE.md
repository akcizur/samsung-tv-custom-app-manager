# Versioned source reconstruction

## Baseline + v0.2.1 update

The repository keeps the original complete source baseline in:

releases/samsung-tv-custom-app-manager-v0.2.0.tar.gz

The v0.2.1 update is applied by the Node.js helper:

scripts/apply-v0.2.1.mjs

The smoke-test source is stored in:

releases/patches/smoke-test-v0.2.1.mjs

The helper updates the version, applies strict IP/hostname validation, updates the dashboard version label and documentation, and copies the smoke-test file into the extracted source tree.

## Reconstruct locally

From the repository root, using Node.js 20 or newer:

~~~bash
mkdir -p .build
tar -xzf releases/samsung-tv-custom-app-manager-v0.2.0.tar.gz -C .build
node scripts/apply-v0.2.1.mjs .build/samsung-tv-custom-app-manager releases/patches/smoke-test-v0.2.1.mjs
cd .build/samsung-tv-custom-app-manager
npm run check
npm test
~~~

The generated .build/ folder is local output and should not be committed. For a turnkey Windows setup, use the complete v0.2.1 ZIP.

GitHub Pages publishes the public site/ only. It does not publish the local Node.js API, WGT library, signing credentials or TV configuration.
