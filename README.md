# 10989 BLAST Robotics: 2026 Technical Binder

Static site (no build step for the host) documenting Phoenix, our 2026 REBUILT robot.

- `build.mjs` generates `index.html` and `print.html` from one content file: `node build.mjs`. Edit the content at the top of `build.mjs`.
- `styles.css`, `site.js`: design, the scroll-driven hero turntable and the drag-to-rotate subsystem viewers.
- `assets/model/phoenix.bin.gz` + `phoenix.json`: the CAD packed for the web (16-bit positions, gzip, 15.6 MB). `site.js` loads it with three.js (`assets/vendor/three.min.js`) and draws the hero and the subsystem viewers live; phones and slow devices keep the image frames.
- `assets/render/`: transparent WebP turntable frames rendered from our Onshape CAD (hero: 36 frames; drive train, swerve module, intake, shooter: 12 each).
- `tools/aim-model.html`, `tools/controls.html`: pages copied from the robot repository ([2026-REBUILT-Phoenix](https://github.com/BLAST-Robotics/2026-REBUILT-Phoenix)).

Every number comes from the robot code (branch `viratScaffold`) or the CAD. Update them when the code changes.

The model is packed by `tools/pack-web-model.js` (from `RENDERSPLIT=1 node tools/robot-build.js`, the same full-detail decimation as the simulator model; the LITE=1 variant is smaller but loses thin parts) and the frames are made by `tools/render-phoenix.js` in the simulator-mod repo (https://github.com/vrobot-2/nix-10989-rebuilt-sim): it loads the subsystem-split CAD in a headless browser and saves one WebP per angle.

Live at https://2026.team10989.org (Vercel).
