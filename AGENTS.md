# PARADOX production guidance

Work in PARADOX/ for the active game. The 3D prototype and Unity engineering notes are historical. The active renderer is Canvas 2D with React UI. Preserve the world coordinates, character identities, gameplay rules and compatibility with existing saves. Keep unapproved story changes marked as proposals.

Follow PARADOX/PIXEL_ART.md for the illustrated three-quarter art standard. Preserve originals in the outer public/assets/characters and reference directories. Regenerate optimized actor clips with npm run art from PARADOX/. Review animation crops, foot contact, facing and readability in the game. Fallback drawings are temporary. Keep game controls live and avoid baking UI text into backgrounds.

From PARADOX/ run npm ci, npm test, npm run build and npm run typecheck. Serve the entire dist directory from a web root. Check the title, Continue, new game, map, dungeon entry/exit, combat, saves and missing resources. Keep current screenshots separate from historical QA. Report which checks ran and which remain unverified.

Target stable 30 FPS at 1280x720 on software-rendered Canvas. Measure real hardware before claiming 4 GB support.
