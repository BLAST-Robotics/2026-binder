// Generates index.html and print.html from one content file.   node build.mjs
// No dependencies. Every number comes from the robot code (branch viratScaffold) or the Onshape CAD.
import { writeFileSync } from 'node:fs';

const mech = [
  { id: 'drivetrain', num: '01', title: 'Drive train', views: [['Drive train', 'drive'], ['Swerve module', 'swerve']], items: [
    ['Four WCP Swerve X2i modules at the corners', ['2 in wheels', 'Drive 5.1545 : 1, steer 12.1 : 1', 'Drive supply limit 70 A, steer stator limit 60 A']],
    ['Aluminium belly pan under the frame', ['Bottom plate of the frame in the CAD']],
    ['Measured free speed about 5.99 m/s at 12 V', ['Field-centric, open-loop driving', 'Stick inputs slew-limited at 3.0 per second']],
  ] },
  { id: 'intake', num: '02', title: 'Intake', views: [['Intake', 'intake']], items: [
    ['A pivoting arm carries the roller bed over the bumper', ['Folds back inside the frame when stowed', 'Rollers are 1.125 in, closed loop at 38 rps']],
    ['Kraken pivot with a CANcoder on the output', ['1 : 1 to the arm', 'Stowed at −0.48 rot, deployed at +0.45 rot (0.925 rot of travel)']],
    ['Deploys or stows in about 0.75 s', ['Motion Magic: 1.5 rot/s cruise, 12 rot/s² acceleration, 60 rot/s³ jerk', 'Homes itself on boot to the nearer end, 15% duty until it stalls']],
    ['Hold X to outtake at −0.5 duty while deployed', ['B toggles stow and deploy', 'Rollers run whenever the arm is deployed and not outtaking']],
  ] },
  { id: 'hopper', num: '03', title: 'Hopper', views: [['Robot', 'hero']], items: [
    ['A sliding hopper that the intake arm pushes out', ['Polycarbonate side walls', 'Slides forward as the arm deploys']],
    ['Open top: about 50 fuel, then it overflows', ['The intake never has to stop collecting', 'An agitator keeps the pile moving toward the shooter']],
    ['Agitator and spindle', ['Agitator trickles at −10 rps in a match and runs up to 40 rps (30 A supply, 40 A stator)', 'Spindle idles at +10 rps and runs −30 rps when shooting', 'Kicks to full feed once the drum is at speed']],
  ] },
  { id: 'shooter', num: '04', title: 'Shooter and hood', views: [['Shooter', 'shooter']], items: [
    ['3 in drum, 1 : 1, on two Kraken motors', ['Up to 6000 rpm (80 A supply, 100 A stator)', 'Spin-up with Motion Magic at 150 rps/s', 'Overramp of +300 rpm that decays over 0.5 s']],
    ['Adjustable hood, 27.5° of travel', ['Moves through a winch with a 29.6 : 1 reduction', 'Motion Magic: 3 rps cruise, 18 acceleration, 75 jerk', 'Stowed at 0']],
    ['Distance sets the drum speed and the hood angle', ['Ready when the drum is within +300 / −100 rpm of target', 'Lookup tables in the Software section']],
  ] },
];

const rpm = [['0.5 m', 3100, '3.0°'], ['1.0 m', 3350, '3.4°'], ['1.5 m', 3500, '4.6°'], ['2.0 m', 3750, '5.8°'], ['2.5 m', 4000, '7.0°'], ['3.0 m', 4200, '7.8°'], ['3.5 m', 4500, '7.8°'], ['4.0 m', 4750, '8.0°']];

const soft = [
  ['Driving', ['Field-centric, open loop, 5.99 m/s at 12 V', 'Slew limits of 3.0 per second on x, y and rotation', 'While the shoot trigger is held, translation and rotation scale to 30% so the drivetrain does not starve the drum of voltage', 'Aimed shots are not slew limited, so shooting on the move answers instantly', 'Right bumper is a 0.3× slow mode']],
  ['Aiming', ['The back of the robot faces the hub', 'Heading P gain 8.0, tolerance 1°, rate cap of 100% of the maximum angular rate', 'The right stick nudges the heading at 0.2×, clamped to ±20°']],
  ['Intake logic', ['B: stowed to deploy with rollers on; deployed and running to stow; deployed and outtaking to resume intake', 'Rollers run whenever the arm is deployed and not outtaking', 'Boot homing at 15% duty until stall (25 A for 0.15 s, 3 s timeout) with a persistent home trim']],
  ['Shooting', ['Drum Motion Magic at 150 rps/s, +300 rpm overramp over 0.5 s', 'At-speed band of +300 / −100 rpm', 'Hopper kicks to full feed once the drum is at speed', 'Hood: stow 0, deploy span 27.5°']],
];

const tools = [
  ['Aim model', 'Interactive map of the valid shot region: launch angle against speed at each distance, with drag and backspin lift, the stationary lookup table and a shoot-on-the-move view. It exports the table to Java.', 'tools/aim-model', 'Open the aim model'],
  ['Controller map', 'The driver and operator controller map, synced with the robot’s bindings, with a match and test toggle. Print it for the pit poster.', 'tools/controls', 'Open the controller map'],
];

const contents = [
  ['Mechanical', mech.map(m => [m.num, m.title, m.id])],
  ['Software', [['05', 'Software', 'software']]],
  ['Tools', [['06', 'Aim model and controller map', 'tools']]],
  ['Simulator', [['07', 'Phoenix in the REBUILT simulator', 'sim']]],
];

const callouts = [
  { cls: 'l1', t: 'Drive', b: 'Four swerve modules, 5.15 : 1, field-centric.' },
  { cls: 'l2', t: 'Intake', b: 'Kraken pivot arm with a roller bed that reaches over the bumper.' },
  { cls: 'l3', t: 'Hopper', b: 'Slides out with the arm. Open top, about 50 fuel.' },
  { cls: 'r1', t: 'Shooter', b: '3 in drum on two Krakens, up to 6000 rpm.' },
  { cls: 'r2', t: 'Hood', b: '27.5° of travel on a 29.6 : 1 winch.' },
  { cls: 'r3', t: 'Software', b: 'Distance sets drum speed and hood angle. Aim on the move.' },
];

const li = (items) => '<ul>' + items.map(([t, sub]) => `<li>${t}${sub && sub.length ? '<ul>' + sub.map(s => `<li>${s}</li>`).join('') + '</ul>' : ''}</li>`).join('') + '</ul>';
const head = (title, extra = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="Team 10989 BLAST Robotics, 2026 REBUILT robot Phoenix: mechanical design, software, tools and simulator.">
<meta name="theme-color" content="#e8321f">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Roboto:ital,wght@1,300;1,700;1,900&display=swap">
<link rel="icon" href="assets/logo.png"><link rel="stylesheet" href="styles.css">${extra}</head>`;
const nav = `<nav class="top"><a class="brand" href="#hero-stage"><img src="assets/logo.png" alt="10989 BLAST"><span class="b1">BLAST</span><span class="b2">2026 BINDER</span></a>
<div class="links"><a href="#drivetrain">Mechanical</a><a href="#software">Software</a><a href="#tools">Tools</a><a href="#sim">Simulator</a><a href="print">Print Version</a></div></nav>`;
const footer = `<footer><img src="assets/blast-robotics.png" alt="BLAST Robotics"><div>BLAST Robotics &middot; Team 10989 &middot; Berwyn, PA<br><a href="https://github.com/BLAST-Robotics/2026-REBUILT-Phoenix">Robot code</a> &middot; <a href="https://team10989.org">team10989.org</a></div></footer>`;

const mechSection = (m, print) => `<section id="${m.id}" class="mech ${m.num === '02' || m.num === '04' ? 'alt' : ''}"><div class="wrap">
<div class="sechead"><span class="num">${m.num}</span><h2>${m.title}</h2></div>
<div class="split reveal"><div class="viewer-col">${print ? `<img class="still" src="assets/render/${m.views[0][1]}-04.webp" alt="${m.title}">` : `<div class="viewer" data-views='${JSON.stringify(m.views)}'><canvas></canvas><div class="hint">drag to rotate</div></div>${m.views.length > 1 ? `<div class="tabs">${m.views.map((v, i) => `<button class="tab${i === 0 ? ' on' : ''}" data-i="${i}">${v[0]}</button>`).join('')}</div>` : ''}`}</div>
<div class="feat"><h4>Features</h4>${li(m.items)}</div></div></div></section>`;

const softSection = `<section id="software" class="soft"><div class="wrap"><div class="sechead"><span class="num">05</span><h2>Software</h2></div>
<p class="lead reveal">Java and command-based, with CTRE Phoenix 6 on every motor. Numbers are read from the robot code (branch <code>viratScaffold</code>).</p>
<div class="cards reveal">${soft.map(([t, items]) => `<div class="card"><h3>${t}</h3>${li(items.map(i => [i, []]))}</div>`).join('')}</div>
<div class="card wide reveal"><h3>Shot tables</h3><table><tr><th>Distance</th><th>Drum rpm</th><th>Hood</th></tr>${rpm.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div></div></section>`;

const toolsSection = `<section id="tools" class="alt"><div class="wrap"><div class="sechead"><span class="num">06</span><h2>Tools</h2></div><p class="lead reveal">Two pages from the robot repository, hosted here.</p>
<div class="cards reveal">${tools.map(t => `<div class="card"><h3>${t[0]}</h3><p>${t[1]}</p><a class="btn" href="${t[2]}">${t[3]}</a></div>`).join('')}</div></div></section>`;

const simSection = `<section id="sim"><div class="wrap"><div class="sechead"><span class="num">07</span><h2>Phoenix in the simulator</h2></div>
<p class="lead reveal">We built Phoenix into the community REBUILT simulator to practice drive feel and shot cycles. It is an unofficial browser extension that carries only edits and downloads the game files from the site, so none of the game’s code is copied.</p>
<div class="shots reveal"><figure><img src="assets/sim-picker.png" alt="" loading="lazy"><figcaption>Phoenix in the robot picker.</figcaption></figure><figure><img src="assets/sim-shooting.png" alt="" loading="lazy"><figcaption>Shooting from the CAD-accurate model.</figcaption></figure><figure><img src="assets/sim-intake.png" alt="" loading="lazy"><figcaption>The open-top hopper keeps taking fuel past 50.</figcaption></figure></div>
<div class="callout reveal">The extension blocks sending any result while a mod robot is selected. Please do not submit scores with modded robots.</div>
<a class="btn" href="https://github.com/vrobot-2/nix-10989-rebuilt-sim/releases/latest">Download the extension</a><a class="btn alt" href="https://github.com/vrobot-2/nix-10989-rebuilt-sim">Source and install steps</a></div></section>`;

const index = head('10989 BLAST Robotics: 2026 Technical Binder') + `<body>${nav}
<header id="hero-stage" class="stage"><div class="sticky">
  <div class="eyebrow">TEAM 10989 &nbsp;|&nbsp; BLAST ROBOTICS</div><h1>PHOENIX</h1>
  <div class="canvaswrap"><canvas id="hero"></canvas>${callouts.map(c => `<div class="callout-l ${c.cls}"><b>${c.t}</b><span>${c.b}</span></div>`).join('')}</div>
  <div class="scrollcue">scroll to turn the robot &darr;</div></div></header>
<main>
<section id="contents" class="cream"><div class="wrap"><div class="sechead"><h2>Contents</h2><span class="idx">INDEX</span></div>
${contents.map(([g, rows]) => `<div class="cgroup">${g}</div>` + rows.map(r => `<a class="crow" href="#${r[2]}"><span>${r[0]}</span>${r[1]}</a>`).join('')).join('')}</div></section>
${mech.map(m => mechSection(m, false)).join('\n')}
${softSection}
${toolsSection}
${simSection}
</main>${footer}<script src="site.js"></script></body></html>`;

const print = head('10989 BLAST Robotics: 2026 Technical Binder (print)') + `<body class="print"><header class="phead"><img src="assets/logo.png" alt=""><div><div class="eyebrow">TEAM 10989 &nbsp;|&nbsp; BLAST ROBOTICS &nbsp;|&nbsp; REBUILT 2026</div><h1>PHOENIX</h1><p>2026 Technical Binder &middot; <a href="./">interactive version</a></p></div><a class="btn noprint" href="#" onclick="window.print();return false">Print</a></header>
<img class="hero-still" src="assets/render/hero-05.webp" alt="Phoenix">
${mech.map(m => mechSection(m, true)).join('\n')}${softSection}${toolsSection.replace('class="alt"', '')}${simSection}${footer}</body></html>`;

writeFileSync('index.html', index);
writeFileSync('print.html', print);
console.log('wrote index.html and print.html');
