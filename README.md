# 10989 BLAST Robotics: 2026 Technical Binder

Static site (no build step for the host) documenting Phoenix, our 2026 REBUILT robot.

- `build.mjs` generates `index.html` and `print.html` from one content file: `node build.mjs`. Edit the content at the top of `build.mjs`.
- `styles.css`, `site.js`: design, the scroll-driven hero turntable and the drag-to-rotate subsystem viewers.
- `assets/render/`: transparent WebP turntable frames rendered from our Onshape CAD (hero: 36 frames; drive train, swerve module, intake, shooter: 12 each).
- `tools/aim-model.html`, `tools/controls.html`: pages copied from the robot repository ([2026-REBUILT-Phoenix](https://github.com/BLAST-Robotics/2026-REBUILT-Phoenix)).

Every number comes from the robot code (branch `viratScaffold`) or the CAD. Update them when the code changes.

The renders are made by `tools/render-phoenix.js` in the simulator-mod repo (https://github.com/vrobot-2/nix-10989-rebuilt-sim): it loads the subsystem-split CAD in a headless browser and saves one WebP per angle.

Live at https://2026.team10989.org (Vercel).
