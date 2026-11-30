# Versioned source reconstruction

## Baseline + v0.2.1 patches

The repository keeps the original complete source baseline in:

releases/samsung-tv-custom-app-manager-v0.2.0.tar.gz

The v0.2.1 changes are stored as two reviewable unified-diff patch files:

- releases/patches/samsung-tv-custom-app-manager-v0.2.1-part-01.patch
- releases/patches/samsung-tv-custom-app-manager-v0.2.1-part-02.patch

The workflow reconstructs the release in a temporary directory, applies both patches with patch -p1, runs npm run check and npm test, and publishes only site/ to GitHub Pages.

## Reconstruct locally (Git Bash)

From the repository root:

~~~bash
mkdir -p .build
tar -xzf releases/samsung-tv-custom-app-manager-v0.2.0.tar.gz -C .build
cd .build/samsung-tv-custom-app-manager
patch --no-backup-if-mismatch --forward -p1 -i ../../releases/patches/samsung-tv-custom-app-manager-v0.2.1-part-01.patch
patch --no-backup-if-mismatch --forward -p1 -i ../../releases/patches/samsung-tv-custom-app-manager-v0.2.1-part-02.patch
npm run check
npm test
~~~

The generated .build/ folder is local output and should not be committed. For a turnkey Windows setup, use the complete v0.2.1 ZIP.

GitHub Pages publishes the public site/ only. It does not publish the local Node.js API, WGT library, signing credentials or TV configuration.
