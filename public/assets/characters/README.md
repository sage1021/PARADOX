# Character source artwork

These folders contain original sheets for named characters and ordinary townspeople. The active game reads selected files through [clips.json](../../../PARADOX/scripts/clips.json). Keep filenames and capitalization consistent with the manifest.

Each frame stores the source rectangle (left, top, width, height) followed by the anchor coordinates within that rectangle. Check transparency, foot alignment and facing before adding a clip.

Run `npm run art` from the inner PARADOX folder. Generated WebP files go to `PARADOX/public/illustrated/`. The build regenerates them automatically. Verify the actor in gameplay before marking a sheet complete.
