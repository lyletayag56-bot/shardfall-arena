/* ============================================================
   UI: menus, HUD, input (touch + keyboard/mouse), audio, main loop
   ============================================================ */
const $ = id => document.getElementById(id);
const F = 'fill="currentColor" stroke="none"';
const ICONS = {
  note: `<path d="M9 18V5.5l10.5-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/>`,       // music
  noteoff: `<path d="M9 18v-7M9 7.3V5.5l10.5-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/><path d="M3.5 3.5l17 17"/>`,
  dash: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/>',
  pressure: `<path d="M4.6 17a8.4 8.4 0 1 1 14.8 0"/><path d="M12 13.5l4.2-5.2"/><circle ${F} cx="12" cy="13.5" r="1.7"/><path d="M7.5 20.5h9M4.3 9.6l1.6.8M12 5v1.8M19.7 9.6l-1.6.8"/>`,       // Vance: a dial, its needle well over
  siegeblast: `<path ${F} d="M2 6.5h5.5v4.2H2zM2 13.3h5.5v4.2H2z"/><path ${F} d="M9.5 9.2L22 12 9.5 14.8z"/><path d="M11 5.5l8 2.2M11 18.5l8-2.2"/>`,       // the two mouths, and the blast out of them
  canister: `<rect x="7.5" y="7" width="9" height="14" rx="2"/><path d="M10 7V3.8h4V7M7.5 11.5h9"/><path ${F} d="M12 13.4c1.7 1.6 2.3 2.6 2.3 3.7a2.3 2.3 0 0 1-4.6 0c0-1.1.6-2.1 2.3-3.7z"/>`,
  recoilvent: `<path d="M9.5 12H2.500M2.500 12l3.200-3.200M2.500 12l3.200 3.200"/><path ${F} d="M11.5 12l10-6.2v12.4z"/>`,       // thrown back one way, the blast the other
  siegebarrage: `<path d="M3 21h10"/><path stroke-width="4.4" d="M6.4 17.6l5-6.800"/><path d="M8 21l1.500-3.500"/><path stroke-dasharray="0.1 3.4" d="M14.4 6.6c3-2.4 6.2-.7 6.900 3.700"/><path ${F} d="M21.3 13.200l-1.300 2.300 2.300 1.300-2.600.4.3 2.600-1.900-1.900-1.900 1.900.3-2.600-2.600-.4 2.300-1.300-1.300-2.300 2.400 1.100.8-2.500.8 2.500z"/>`,       // a mortar, the shell's way, where it lands
  marionette: `<path d="M4 4h16M12 1.500v5M5.500 4v6M18.500 4v6M12 6.500v2.500"/><circle ${F} cx="12" cy="11" r="2"/><path d="M5.500 10l6.500 4 6.500-4M12 13v4.500M12 17.500l-3.500 5M12 17.500l3.500 5"/>`,       // Ravel: a puppet on its cross
  swing: `<path d="M4 3c9 0 15 5 15.500 13"/><path ${F} d="M23 14l-3.800 6.500L15 14.800z"/><circle ${F} cx="5" cy="9" r="2"/><path d="M5 11v5M5 16l-2.500 4.500M5 16l2.500 4.500M2 13h6"/>`,
  frayingbolt: `<path ${F} d="M13 1.500L5 13h5l-2 9.500L18.500 9.500H13z"/><path d="M19 3l-2 3M22 7l-3 1.500M4 18l-2 2.500M20 15l2 2"/>`,
  spelltheft: `<path d="M5 3.500c4.500-1.500 9.500-1.500 14 0 .5 7-1.500 13.500-7 18-5.500-4.500-7.500-11-7-18z"/><path ${F} d="M7.500 9.500c1.500-1 3-.8 3.800.6-1.300.9-2.700.8-3.800-.6zM16.500 9.500c-1.500-1-3-.8-3.800.6 1.300.9 2.700.8 3.800-.6z"/><path d="M13.500 3l-1 3.500 1.500 2.500M14.500 12l-1.500 3 1.500 2.500"/>`,       // the mask, and the crack in it
  loosethreads: `<path d="M2.500 7c5-5 8 4 13 0 2.500-2 4.500-1.500 6 0M2.500 13c5-5 8 4 13 0 2.500-2 4.500-1.500 6 0M2.500 19c5-5 8 4 13 0 2.500-2 4.500-1.500 6 0"/>`,
  aetherlock: `<circle cx="12" cy="12" r="8.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/><path ${F} d="M12 16.2L6.4 9.4l3.9 1.4L12 7.6l1.7 3.2 3.9-1.4z"/>`,       // Sable: a sight, and a hawk coming down through it
  razorvolley: `<path ${F} d="M21.5 2.5c-6 .6-10 3-12.500 7.500l3 2.200c4.500-1.700 8-4.700 9.500-9.700z"/><path d="M9.500 10L3 18.500M14.500 14.500L8 20.500M4.500 9.500L2 13"/><path ${F} d="M20.500 11.500c-3 .5-5 1.600-6.300 3.600l1.800 1.400c2.200-.900 3.800-2.500 4.500-5z"/>`,       // feathers, loosed
  skypatrol: `<path ${F} d="M12 11.500L3.500 4.500l5.700 2.200L12 3l2.800 3.700 5.700-2.200z"/><ellipse cx="12" cy="17" rx="9.500" ry="4.500"/><path d="M12 13.500v2"/>`,       // a hawk over a place
  recallflock: `<path ${F} d="M8 9.500L1.500 4l4.400 1.700L8 3l2.100 2.700L14.500 4z"/><path d="M20 4.500c1.500 6-1.500 10.500-8 11.500M15 12.500l-3.500 3.500 4 3"/><path ${F} d="M3 17h6v4H3z"/>`,       // home to the hand
  aegiswing: `<path ${F} d="M12 21C8 17.500 4 13 2.500 4.500c4.500 1 7.500 3 9.500 6 2-3 5-5 9.500-6C20 13 16 17.500 12 21z"/><path stroke="#0d1b21" stroke-width="1.500" d="M12 11v8M8 10.500l3 4M16 10.500l-3 4"/>`,       // two wings, crossed
  reckoning: `<path ${F} d="M4 8l3.800 3L12 4.500l4.200 6.500L20 8l-1.500 8h-13z"/><path d="M5.500 19.500c4 1.800 9 1.800 13 0"/>`,       // a crown
  convergence: `<path ${F} d="M12 12L9.500 2.500l2.500 2 2.500-2zM12 12l9.500-2.500-2 2.500 2 2.500zM12 12l2.500 9.500-2.500-2-2.500 2zM12 12l-9.500 2.500 2-2.500-2-2.500z"/>`,       // all of them, to one point
  nettle: `<path ${F} d="M12 3.500c4.700 0 7.500 3 7.500 6.700H4.500C4.500 6.500 7.300 3.500 12 3.500z"/><path d="M7 12.500c-1.500 2.200 1.300 3.400 0 6M10.400 12.500c-1.500 2.800 1.300 5 0 8M13.700 12.500c1.500 2.800-1.300 5 0 8M17 12.500c1.500 2.200-1.300 3.400 0 6"/>`,       // Nerith: a bell, and the threads under it that sting
  ebbflow: `<path ${F} d="M2.500 12.500C4.500 6 9 3.500 13 5c3 1.200 3.500 4.500 1.500 6-1.200-2-3.200-1.700-3.700.200-.400 1.300.200 1.300.200 1.300z"/><path d="M21.500 15.500H6M9.500 12.500L6 15.500l3.500 3.500M14.500 20h6"/>`,       // a wave out, and home again
  driftbubble: `<circle cx="12" cy="10.500" r="7.500"/><path d="M7.500 9.500a4.800 4.800 0 0 1 3.200-3.800"/><circle ${F} cx="12" cy="9.200" r="1.600"/><path ${F} d="M9 15.200c0-2.200 1.200-3.500 3-3.500s3 1.300 3 3.500z"/><circle cx="19.500" cy="19.500" r="1.800"/><circle cx="5.500" cy="20.500" r="1.200"/>`,       // somebody in a bubble
  drownedhour: `<path ${F} d="M12 2c4.400 0 6.800 2.700 6.800 6H5.200C5.200 4.700 7.600 2 12 2z"/><path d="M8.500 10c-.8 1.600.8 2.600 0 4.200M12 10v4.800M15.500 10c.8 1.600-.8 2.600 0 4.200"/><path d="M2.500 17.500c1.600-1.400 3.200-1.400 4.800 0s3.200 1.400 4.700 0 3.200-1.400 4.800 0 3.200 1.400 4.700 0M5 21.300c1.400-1.200 2.800-1.200 4.200 0s2.800 1.200 4.200 0 2.800-1.200 4.200 0"/>`,       // the great bell over the water
  gildward: `<path d="M2.500 12c3-4.600 6-6.800 9.500-6.800s6.500 2.200 9.500 6.800c-3 4.600-6 6.800-9.500 6.800S5.500 16.600 2.500 12z"/><path ${F} d="M12 7.800l2.800 4.200-2.800 4.200L9.200 12z"/>`,
  ioniccircuit: `<circle cx="5" cy="6" r="2.4"/><circle cx="19" cy="7.5" r="2.4"/><circle cx="11" cy="19" r="2.4"/><path d="M7.4 6.4l2.3 1.4-1.2 1.6 2.6.8M17 9.4l-1.6 2.2 1.2.9-3.5 4.2M9.2 17.2L7.8 14l1.5-.2-2.6-5.4"/>`,       // Zarek: three charged, the circuit run between them
  arcdischarge: `<path ${F} d="M13.5 2L5 13.2h5.6L8.6 22l9.4-12h-5.7z"/><path d="M19 3.5l2.5 2.5M2.5 18.5l2.5 2.5"/>`,       // a bolt loosed
  gspire: `<path ${F} d="M12 1.5l2.6 5.5L12 12 9.4 7z"/><path d="M12 12v8M9.6 13.5h4.8M9.6 15.7h4.8M9.6 17.9h4.8M7 21.5l5-1.5 5 1.5"/><path d="M5 8.5L3 11.5h2L3.5 14M19 8.5l2 3h-2l1.500 2.500"/>`,       // a spire of glass stood in the ground, lightning off it
  voltether: `<path d="M4.5 4.5v15M19.5 4.5v15M2.5 21h4M17.5 21h4"/><circle ${F} cx="4.5" cy="4" r="1.6"/><circle ${F} cx="19.5" cy="4" r="1.6"/><path d="M4.5 8l3.5 1.2 2.5-1.4 3 1.4 2.5-1.3 3.5 1.1M4.5 12.5l3.5 1.2 2.5-1.4 3 1.4 2.5-1.3 3.5 1.1M4.5 17l3.5 1.2 2.5-1.4 3 1.4 2.5-1.3 3.5 1.1"/>`,       // two rods, three beams between them
  cataclysm: `<path ${F} d="M13 1.5L8.5 9.3h3.5l-2 7.200 5.800-8.800h-3.600z"/><path d="M12 16.5l-1.500 2.600M12 16.5l2.400 2.200M12 16.5l-4.600.6M12 16.5l4.800-.2"/><path d="M3 15.5l9 6.200 9-6.200-9-6.200z" stroke-dasharray="2 1.6"/>`,       // the bolt down onto the middle of the diamond, the ground breaking under it
  decomposition: `<path d="M4 12.5a8 6 0 0 1 16 0z"/><path d="M10 12.5v6.3a2 2 0 0 0 4 0v-6.3"/><circle ${F} cx="9.2" cy="9.7" r="1"/><circle ${F} cx="14.6" cy="10" r=".9"/><circle ${F} cx="7" cy="4" r="1"/><circle ${F} cx="12" cy="2.6" r="1.1"/><circle ${F} cx="17" cy="4.2" r=".9"/>`,       // Golgoth: one of his caps, its spores going up off it
  overgrowth: `<path d="M2.5 20.5h19"/><path d="M4.5 20.5c0-2.4.9-3.9 2.5-5"/><path d="M9.5 20.5c0-3.6 1.3-6 3.5-7.8"/><path d="M15 20.5c0-5 1.6-8.8 4.8-11.3"/><path d="M11.3 16.6l-2-1M17 14l-2.3-.5"/>`,       // roots up out of the ground, each further on the taller
  sporeburst: `<circle cx="12" cy="12" r="3.2"/><circle ${F} cx="12" cy="3.6" r="1.3"/><circle ${F} cx="12" cy="20.4" r="1.3"/><circle ${F} cx="3.6" cy="12" r="1.3"/><circle ${F} cx="20.4" cy="12" r="1.3"/><circle ${F} cx="6" cy="6" r="1.1"/><circle ${F} cx="18" cy="6" r="1.1"/><circle ${F} cx="6" cy="18" r="1.1"/><circle ${F} cx="18" cy="18" r="1.1"/>`,       // a pod burst, its spores thrown out all round
  mycelial: `<path d="M2 20.5h20"/><path ${F} d="M6 20.5l1.6-6.2 2.1 2.6 2.3-8.4 2.3 8.4 2.1-2.6 1.6 6.2z"/><path d="M8.5 6.5L12 3l3.5 3.5"/><circle ${F} cx="5" cy="9.5" r="1.1"/><circle ${F} cx="19" cy="9.5" r="1.1"/>`,       // the ground erupting, and whoever stood on it thrown up
  standdown: `<path d="M4 21h16M7.5 21l4.500-7.500 4.500 7.500"/><path d="M12 10V3M9.200 5.800L12 3l2.800 2.800"/>`,       // the braces lifted
  bee: `<ellipse ${F} cx="12" cy="14.5" rx="4" ry="5.5"/><path stroke="#0d1b21" stroke-width="1.7" d="M8.4 13h7.2M8.6 16.2h6.8"/><circle ${F} cx="12" cy="6.7" r="2"/><path d="M12 20v2M10.6 5l-1.300-2M13.4 5l1.300-2"/><path d="M8.5 11C5 11.500 2.500 10 2.500 8s3-2.500 6 .5M15.500 11c3.500.5 6-1 6-3s-3-2.500-6 .5"/>`,
  sting: `<path ${F} d="M21.500 2.500l-4.300 10.700-6.400-6.400z"/><circle ${F} cx="9.6" cy="14.4" r="1.900"/><circle ${F} cx="5.800" cy="18.200" r="1.500"/><circle ${F} cx="13" cy="19" r="1.300"/><circle ${F} cx="4" cy="12.500" r="1.100"/>`,
  comb: `<path ${F} d="M12 4.300l3.800 2.200v4.400L12 13.100l-3.800-2.200V6.500z"/><path d="M8.200 10.900l3.800 2.200v4.400l-3.800 2.200-3.800-2.200v-4.400zM15.800 10.900l3.800 2.200v4.400l-3.800 2.200-3.800-2.200v-4.400z"/>`,
  shield: `<path ${F} d="M12 2.5l8 3v6c0 5.2-3.4 8.6-8 10-4.6-1.4-8-4.8-8-10v-6z"/>`,
  quake: `<path ${F} d="M12 2l2.4 6.2L21 6l-4 5.6 5 3.9-6.4.6L14 22l-2-5.8L10 22l-1.6-5.9L2 15.5l5-3.9L3 6l6.6 2.2z"/>`,
  slash: `<path ${F} d="M3 19c7 0 15-6 16-15 2.5 9-4.5 18-16 15z"/>`,
  rage: `<path ${F} d="M12 2c1 4 6 6.500 6 12a6 6 0 0 1-12 0c0-3 2-4.200 2-7 2 1 3 2.200 3 4 1-3 1-6 1-9z"/>`,
  dart: `<path ${F} d="M21 3l-3.500 10-5 4-2.500-2.500 4-5z"/><path d="M9 15l-5 5"/>`,
  target: '<circle cx="12" cy="12" r="7.500"/><circle cx="12" cy="12" r="2.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  vial: `<path d="M9.500 3h5M10.500 3v5.500L6 18a2.500 2.500 0 0 0 2.300 3.500h7.400A2.500 2.500 0 0 0 18 18l-4.500-9.500V3"/><path ${F} d="M8.200 15h7.600l1.400 3.200a1.500 1.500 0 0 1-1.400 2.300H8.200a1.500 1.500 0 0 1-1.400-2.300z"/>`,
  hourglass: `<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/><path ${F} d="M9.500 18.500l2.500-3 2.500 3z"/>`,
  hourturn: `<path d="M9 7.500h6M9 16.500h6M9.700 7.500c0 2.600 2.300 3 2.300 4.500s-2.300 1.900-2.300 4.500M14.300 7.500c0 2.600-2.300 3-2.300 4.500s2.300 1.900 2.300 4.500"/><path d="M3.800 9.500A8.600 8.600 0 0 1 12 3.400M20.200 14.500A8.600 8.600 0 0 1 12 20.600"/><path ${F} d="M12 1.900l2.100 1.500-2.100 1.500zM12 22.100l-2.100-1.500 2.100-1.500zM10.900 15.700l1.100-1.300 1.100 1.300z"/>`,
  ward: `<path ${F} d="M8 3h8v12l-4 3-4-3z"/><path d="M12 18v3.500M10 7h4M10 10.500h4"/>`,
  longshot: `<path d="M3 21L18 6"/><path ${F} d="M21 3l-1.500 7-5.500-5.500z"/><path d="M3 21l1-4M3 21l4-1M8 16l1.500 1.500M11 13l1.500 1.500"/>`,
  mask: `<path d="M5 5c4-2 10-2 14 0 .5 7-2 13-7 15.500C7 18 4.500 12 5 5z"/><path ${F} d="M7.500 9.500c1.500-.8 2.700-.5 3.500.500-1.200.800-2.400.800-3.500-.500zM16.500 9.500c-1.500-.8-2.700-.5-3.500.500 1.200.800 2.400.800 3.500-.500z"/><path d="M10 15.500h4"/>`,
  claws: '<path d="M5 3c1 6 3 11 7 17M11 2.500c.5 6 2 11 5.500 16.500M17 3.500c0 4.500 1 8.500 3 12.500"/>',
  pounce: `<path d="M4 18c2-8 7-12 14-12"/><path ${F} d="M20.500 5.500l-6-.500 3.500 4.500z"/><path d="M4 21h6M13 21h3"/>`,
  blink: `<path ${F} d="M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200z"/>`,
  skull: `<path ${F} fill-rule="evenodd" d="M12 3a8 8 0 0 0-5 14.200V20h10v-2.800A8 8 0 0 0 12 3zM9 9.500a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zm6 0a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400z"/>`,
  orb: `<circle ${F} cx="12" cy="12" r="5.500"/><circle cx="12" cy="12" r="9.500"/>`,
  frost: '<path d="M12 2v20M3.300 7l17.400 10M3.300 17L20.700 7M9 4l3 2.500L15 4M9 20l3-2.500 3 2.500"/>',
  star: `<path ${F} d="M12 2l3 6.600 7.200.800-5.400 4.900 1.500 7.100L12 17.800 5.700 21.400l1.500-7.100L1.800 9.400 9 8.600z"/>`,
  wind: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  vortex: '<path d="M12 12a1.500 1.500 0 0 1 3 0 4 4 0 0 1-7.500 1.500A7 7 0 0 1 18 7.500 9.500 9.500 0 0 1 21 15"/><path d="M3 9.500a9.500 9.500 0 0 0 9 12"/>',
  beam: '<path stroke-width="5" d="M4 12h17"/><path d="M3 5l4 3M3 19l4-3"/>',
  arrow: '<path d="M4 20L20 4M20 4h-7M20 4v7"/>',
  arrows: '<path d="M12 21V4M12 4l-3 3M12 4l3 3M5 20L7.500 8M7.500 8l-3 2M7.500 8l2 3M19 20L16.500 8M16.500 8l3 2M16.500 8l-2 3"/>',
  trap: `<path ${F} d="M3 15a9 9 0 0 1 18 0l-2.200-3-2.300 3-2.200-3-2.300 3-2.300-3-2.200 3-2.300-3z"/><path d="M3 19h18"/>`,
  eye: `<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle ${F} cx="12" cy="12" r="3"/>`,
  heal: `<path ${F} d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>`,
  chain: '<rect x="2.500" y="7" width="11" height="6" rx="3"/><rect x="10.500" y="11" width="11" height="6" rx="3"/>',
  halo: '<ellipse cx="12" cy="7" rx="8" ry="3"/><path d="M12 13v8M7 14l-2 6M17 14l2 6"/>',
  hook: '<path stroke-width="2.500" d="M14 2v12a5 5 0 0 1-10 0v-1l-2 2M14 2h4"/>',
  cry: `<path ${F} d="M3 9v6h3l7 5V4L6 9z"/><path d="M16.500 8.500a5 5 0 0 1 0 7M19.500 5.500a9 9 0 0 1 0 13"/>`,
  spin: '<path d="M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300M18 3v4h-4M6 21v-4h4"/>',
  turn: '<path d="M12 3.500v9"/><path d="M7.800 9.300C4.900 10 3 11.300 3 12.800c0 2.400 4 4.300 9 4.300 2.400 0 4.600-.400 6.200-1.200"/><path d="M16.200 9.300c2.900.700 4.800 2 4.800 3.500 0 .500-.200 1-.600 1.400"/><path d="M15.600 13.900l2.800 2-2.200 2.600"/>',
  expand: '<path d="M4 9.500V4h5.500M14.500 4H20v5.500M20 14.500V20h-5.500M9.500 20H4v-5.500"/>',
  lock: '<path d="M5.500 11h13v9h-13z"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  dice: '<path d="M4.500 4.500h15v15h-15z"/><path d="M8.500 8.500h.010M15.500 8.500h.010M12 12h.010M8.500 15.500h.010M15.500 15.500h.010"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  cine: '<path d="M3.500 8h10.500v8.500H3.500z"/><path d="M14 11l6.500-3.200v9.400L14 14"/><path d="M6.500 5.500h4.500"/>',
  boot: `<path ${F} d="M7 3h6v9l7 3.500V20H5v-5l2-2z"/>`,
  stone: `<path ${F} fill-rule="evenodd" d="M8.500 3h7l5.500 6.500-2.500 11h-12L3 12zM9.500 6.500L7 11.500l5 1.500 1-6z"/>`,
  smite: `<path ${F} d="M13.500 2L4 14h6l-1.500 8L19 10h-6z"/>`,
  sword: `<path ${F} d="M20.500 3.500l-1 5.500-9 9-4-4 9-9z"/><path d="M4 20l3-3M5 14l5 5"/>`,
  bow: '<path d="M6 3c9 2 14 8 15 18M6 3l15 18M3 21L16 8M16 8h-4M16 8v4"/>',
  fang: `<path ${F} d="M6 3h12l-2 8-4 10-4-10z"/>`,
  axe: `<path ${F} d="M13 3c4 0 7 3 7 7-3-1-5-1-7 1z"/><path stroke-width="2.500" d="M13 4L5 21"/>`,
  spear: `<path ${F} d="M21 3l-2 7-5-5z"/><path stroke-width="2.500" d="M16 8L3 21"/>`,
  dagger: `<path ${F} d="M19 3l-2 9-5 2-2-2 2-5z"/><path d="M8 13l3 3M6 18l3-3M4 20l2-2"/>`,
  staff: `<circle ${F} cx="17" cy="6" r="3.500"/><path stroke-width="2.500" d="M14.500 8.500L4 20"/>`,
  gem: `<path ${F} d="M12 2l8 7-8 13L4 9z"/>`,
  book: `<path ${F} d="M3 4h7a2.500 2.500 0 0 1 2 1.500A2.500 2.500 0 0 1 14 4h7v15h-7l-2 1.500-2-1.500H3z"/>`,
  crown: `<path ${F} d="M3 19l-1-12 6 5 4-8 4 8 6-5-1 12z"/>`,
  armor: `<path ${F} d="M6 3l6 2.500L18 3l3 5-3 3v10H6V11L3 8z"/>`,
  cloak: `<path ${F} d="M12 3c3 0 5 2 5 4l3 14H4L7 7c0-2 2-4 5-4z"/>`,
  heart: `<path ${F} d="M12 21S3 14.500 3 8.500A4.800 4.800 0 0 1 12 6a4.800 4.800 0 0 1 9 2.500C21 14.500 12 21 12 21z"/>`,
  pawn: `<circle ${F} cx="12" cy="7" r="3.800"/><path ${F} d="M5.500 21c0-5.500 3-9 6.500-9s6.500 3.500 6.500 9z"/>`,
  tower: `<path ${F} d="M6 21V10L5 9V4h3v2h2.500V4h3v2H16V4h3v5l-1 1v11z"/>`,
  home: '<path d="M3 11.500l9-8 9 8M6 10v10h12V10"/>',
  pause: `<path ${F} d="M6 4h4v16H6zM14 4h4v16h-4z"/>`,
  play: `<path ${F} d="M7 4l13 8-13 8z"/>`,
  list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  flag: `<path d="M5 21V3.500"/><path ${F} d="M5 4h13l-3 4 3 4H5z"/>`,
  x: '<path d="M5 5l14 14M19 5L5 19"/>',
  coin: `<circle ${F} cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.500" stroke="#7a5a10"/>`,
  vs: '<path d="M4 5l7 14 2-6M20 5h-5v5h5v5h-6"/>',
  ringblade: '<circle cx="12" cy="12" r="6.200"/><circle cx="12" cy="12" r="2.200"/><path d="M12 5.800V2.500M6.600 15.100l-2.900 1.700M17.400 15.100l2.900 1.700"/>',
  scatter: '<path d="M12 21.500L5.500 11M12 21.500L8.700 8M12 21.500V7M12 21.500l3.300-13.500M12 21.500L18.500 11"/><circle cx="4.500" cy="9" r="1.700"/><circle cx="8.200" cy="5.800" r="1.700"/><circle cx="12" cy="4.600" r="1.700"/><circle cx="15.800" cy="5.800" r="1.700"/><circle cx="19.500" cy="9" r="1.700"/>',
  stride: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3v5h-5"/><path d="M8 8.500l3.500 3.500L8 15.500M12.500 8.500L16 12l-3.500 3.500"/>',
  recall: '<path d="M3 4l6 6M9 5v5H4M21 4l-6 6M15 5v5h5M12 22v-8M9 17l3-3 3 3"/>',
  totem: `<path ${F} d="M9 2.5h6l2.6 15H6.4z"/><path d="M3.5 20.5h17"/><path stroke="#0d1b21" stroke-width="1.7" d="M12 6v8.5M9.6 8.4h4.8M10.2 11.6h3.6"/>`,
  ricochet: `<path d="M2.5 18l5.5-9.5 5 7 2.6-5.2"/><path ${F} d="M21.4 2.6c-4.2.2-6.5 2.4-6.6 6.4 4.1-.1 6.4-2.3 6.6-6.4z"/><circle ${F} cx="8" cy="8.5" r="1.6"/><circle ${F} cx="13" cy="15.5" r="1.6"/>`,       // a thrown leaf, skipping
  poise: `<path d="M12 2.8l7.5 2.8v5.6c0 4.9-3.2 8.1-7.5 9.5-4.3-1.4-7.5-4.6-7.5-9.5V5.6z"/><path ${F} d="M12 6.8l3.9 5.1h-2.4v4.3h-3v-4.3H8.1z"/>`,
  cripple: `<path d="M3.5 20.5L15 9"/><path ${F} d="M21.4 2.6c-4.8.1-7.6 2.8-7.7 7.6 4.8-.1 7.5-2.9 7.7-7.6z"/><circle cx="8.6" cy="15.4" r="3.7"/><path d="M5.2 12l-2.2-2.2M12 18.8l2.2 2.2"/>`,
  cut1: `<path ${F} d="M3 19c7 0 15-6 16-15 2.5 9-4.5 18-16 15z"/>`,
  cut2: `<path ${F} opacity=".4" d="M3 19c7 0 15-6 16-15 2.5 9-4.5 18-16 15z"/><path ${F} d="M21 19c-7 0-15-6-16-15-2.5 9 4.5 18 16 15z"/>`,
  cut3: `<path ${F} d="M11.5 19.2l-5.600-7.400h3.500c.4-4.600 3-8 8.600-10.100-3.200 3.100-4.400 6.200-4.300 10.100h3.400z"/><path d="M2.500 21.500h19M4.500 17.500l-2-2M19.500 17.500l2-2"/>`,
  heave: `<path ${F} d="M12 2.4l7 7.2h-4.4V15H9.4V9.6H5z"/><path d="M4.2 17.4c2.6 2.4 5.2 3.4 7.8 3.4s5.200-1 7.8-3.4"/>`,
  inspire: `<path ${F} d="M12 2.2c1 3.600 4.400 5.400 4.400 10.200a4.400 4.400 0 0 1-8.800 0c0-1.600.6-2.800 1.500-3.800.3 1.500 1 2.300 1.900 2.600C10.400 8.200 10.800 5 12 2.200z"/><path d="M5.4 17.800l2.200-1.300M18.600 17.800l-2.200-1.300M12 19.400v2.600"/>`,
  fade: `<path stroke-dasharray="2.6 2.4" d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle ${F} cx="12" cy="12" r="2.600"/><path d="M4.500 19.500l15-15"/>`,
  charge: `<circle ${F} cx="10" cy="14.500" r="6"/><path d="M14.200 10.300l2.600-2.600M18.500 2.500v3M21.500 5.500h-3M20.800 3.200l-1.800 1.800"/>`,
  rounds: `<path ${F} d="M2.500 21V11.500c0-2.300.800-4.300 1.750-5.700.950 1.400 1.750 3.400 1.750 5.700V21zM7.830 21V11.500c0-2.300.800-4.300 1.750-5.700.950 1.400 1.750 3.400 1.750 5.700V21zM13.170 21V11.500c0-2.300.800-4.300 1.750-5.700.950 1.400 1.750 3.400 1.750 5.700V21zM18.500 21V11.500c0-2.300.800-4.300 1.750-5.700.950 1.400 1.750 3.400 1.750 5.700V21z"/>`,
  gyre: `<circle ${F} cx="12" cy="12" r="3.2"/><path d="M12 3.5a8.5 8.5 0 0 1 7.4 4.3M19.4 16.2A8.5 8.5 0 0 1 12 20.5M4.6 16.2a8.5 8.5 0 0 1 0-8.4"/><path d="M19.4 7.8l.3-3.1M12 20.5l-2.8 1.3M4.6 7.8L2.3 5.7"/>`,       // Halvar: a fist in a turning ring
  stardisc: `<circle ${F} cx="12" cy="12" r="4.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>`,
  palm: `<path ${F} d="M7.2 13.5V6.3a1.3 1.3 0 0 1 2.6 0V11h.4V4.6a1.3 1.3 0 0 1 2.6 0V11h.4V5.6a1.3 1.3 0 0 1 2.6 0v5.9h.4V8.3a1.1 1.1 0 0 1 2.2 0v6.9c0 3.4-2.5 5.8-5.9 5.8-2.5 0-4.2-1.1-5.5-3.3l-2.7-3.8a1.25 1.25 0 0 1 2.1-1.3z"/>`,
  incense: `<path d="M8 21h8M12 21v-4"/><path d="M12 17c-3.2-2.2 3.2-4.3 0-6.5S15.2 6.2 12 3"/><path d="M17.5 14c-1.5-1.2 1.5-2.3 0-3.5M6.5 14c-1.5-1.2 1.5-2.3 0-3.5"/>`,
  vault: `<path d="M5 17C6.5 8 15 5 19.5 12.5"/><path ${F} d="M21.2 16.2l-4.9-.6 3.9-4z"/><path d="M2.5 21h6M3 17.5l1.2 1.2M8.5 17.5l-1.2 1.2"/>`,
  sovereign: `<path ${F} d="M12 2.5c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.6 2.2-4.8.2 1.8 1 2.8 2 3.3-.5-3.5 0-6.800 1.300-9.500z"/><path d="M4.5 9.5c-.8 2.2-.4 4 .8 5.500M19.5 9.5c.8 2.2.4 4-.8 5.500M5 21.500h14"/>`,
  collapse: `<circle ${F} cx="5.5" cy="12" r="3.2"/><path ${F} d="M10 10h11.5v4H10z"/><path d="M11 6.5h9M11 17.500h9"/>`,
  wick: `<path d="M9.5 3.5h5M12 3.5v2.5"/><path d="M8.5 7.500h7l2 3v6l-2 3h-7l-2-3v-6z"/><path ${F} d="M12 10c.7 1.300 2 2.100 2 3.800a2 2 0 0 1-4 0c0-.9.5-1.500 1-2 .1.600.4.900.7 1.100-.2-1.100-.1-2 .3-2.900z"/>`,
  echo: `<circle ${F} cx="12" cy="7.5" r="3"/><path ${F} d="M6.5 20.5c0-4 2.4-6.5 5.5-6.5s5.5 2.5 5.5 6.5z"/><circle cx="4.5" cy="9.5" r="2.1"/><circle cx="19.5" cy="9.5" r="2.1"/><path d="M1.8 19c0-2.4.9-4.1 2.4-4.8M22.2 19c0-2.4-.9-4.1-2.4-4.8"/>`,
  fist: `<path ${F} d="M5.5 10h11a2.5 2.5 0 0 1 2.5 2.5V15a5 5 0 0 1-5 5H10a4.5 4.5 0 0 1-4.5-4.5z"/><path d="M8 10V6.5M11.4 10V5.5M14.8 10V6.5"/><path d="M19.5 3l-1.6 2.4h2.2L18.500 8"/>`,
  ram: `<path ${F} d="M9 9.5h6l-1.200 9.500h-3.600z"/><path d="M9.5 9C7.5 4.500 2.500 6 3 10.500c.4 3.4 4.200 3.800 4.800 1.300.3-1.300-1-2.100-1.900-1.300M14.500 9c2-4.500 7-3 6.500 1.500-.4 3.400-4.200 3.800-4.800 1.300-.3-1.300 1-2.100 1.900-1.300"/>`,
  ramcharge: `<path d="M2.5 8.500h5M1.500 12h6.500M2.500 15.500h5"/><path ${F} d="M11 5l10 7-10 7 3-7z"/>`,
  bellow: `<path ${F} d="M3 10v4h4.500l5 4V6l-5 4z"/><path d="M16 9c1.600 1.700 1.600 4.300 0 6M18.800 6.200c3.200 3.200 3.200 8.400 0 11.600"/>`,
  skyfall: `<path ${F} d="M12 16.500l-5.200-8h3.300V3h3.800v5.500h3.300z"/><path d="M3.500 20.500c2.600-2.200 5.300-3.200 8.500-3.200s5.900 1 8.500 3.200"/>`,
  fan: `<path ${F} d="M12 20.500L3.200 9.800a11.400 11.400 0 0 1 17.600 0z"/><path stroke="#0d1b21" stroke-width="1.3" d="M12 20V6.200M12 20L7.300 8M12 20l4.700-12"/>`,
  comet: `<path ${F} d="M13.500 3.500l7 .1.100 7-9.300 9.300-4.700 1.500 1.500-4.700z"/><path d="M3 8.500l3.500-3.500M2.500 13.500l2.500-2.500"/>`,
  ruin: `<path ${F} d="M4.500 19.500L15.800 3l4.700 4.700L9 19.500z"/><path d="M3.500 20.500l3-3M5.800 15.200l3 3"/><path stroke="#0d1b21" stroke-width="1.2" d="M14 8l-1.500 3 2 .5-1.800 3"/>`,
  bulwark: `<path ${F} d="M12 2.500l8 3v6c0 5.200-3.400 8.600-8 10-4.600-1.400-8-4.800-8-10v-6z"/><path stroke="#0d1b21" stroke-width="1.5" d="M12 15.800l-3.300-3.200a2.100 2.100 0 0 1 3.300-2.500 2.100 2.100 0 0 1 3.300 2.500z"/><path stroke="#0d1b21" stroke-width="1.2" d="M12 10.300l-.900 1.700 1.500.800-.600 1.600"/>`,
  glaive: `<path d="M3.500 20.500l9-9"/><path d="M5.200 16.200l2.600 2.600"/><path ${F} d="M12 12l2.800-7.600 6.700-1.900-1.900 2.700 1.400.900-2.300 1.500 1.200 1.400-2.600.900.700 1.700z"/>`,
  brand: `<path d="M3.500 20.500l7.300-7.300"/><path d="M5.400 16.400l2.200 2.200"/><circle ${F} cx="14.500" cy="9.500" r="5"/><path stroke="#0d1b21" stroke-width="1.4" d="M14.500 12.300c-1.500-.700-1.800-2.200-.600-3.400.200.900.700 1.200 1.100 1 .500-.500.200-1.600-.300-2.600 1.900.900 2.800 2.600 1.900 4-.400.700-1.200 1.100-2.100 1z"/><path d="M20.500 2.500v1.800M22 5.500h-1.800M19 1.800l.500.500"/>`,
  hauberk: `<path ${F} d="M8.500 3l3.500 2 3.500-2 5.500 3.200-2 4.300-2.500-1V20.500h-9V9.500L5 10.500 3 6.200z"/><path stroke="#0d1b21" stroke-width="1.2" d="M9.500 12.500h5M9.500 15.200h5M9.500 17.900h5"/>`,
  charm: `<circle cx="12" cy="12.500" r="8.500"/><path ${F} d="M12 6.500c2.600 3.100 4.100 5.100 4.100 7.100a4.100 4.100 0 0 1-8.200 0c0-2 1.500-4 4.100-7.100z"/><path d="M12 2v2"/>`,
  needles: `<path d="M4.5 19.5L16.5 4M10 20.5L20.5 7.5M3.5 13L11 3"/><circle ${F} cx="4.3" cy="19.8" r="1.3"/><circle ${F} cx="9.8" cy="20.8" r="1.3"/><circle ${F} cx="3.3" cy="13.3" r="1.3"/>`,
  tether: `<circle cx="11" cy="13" r="8.6" stroke-dasharray="2.6 2.8"/><path d="M11 2.5v10"/><circle ${F} cx="11" cy="13" r="1.7"/><path d="M11 13c2.8 3.2 4.6.2 6.4 2.6"/><circle ${F} cx="18.4" cy="16.6" r="2.1"/>`,
  snuff: `<path d="M9 21.5h6M10 21.5v-8.5h4v8.5"/><path d="M12 13v-2"/><path d="M12 8.6c-2.4-1.6 2.2-3 .2-4.6-1-.8-.2-1.800.6-2.200"/><path d="M4 10.5l2.600 1M20 10.5l-2.600 1M5.500 5.500l2 1.800M18.500 5.500l-2 1.800"/>`,
  moth: `<path ${F} d="M12 9.200C10 5.600 5.400 4.300 2.500 6c-.2 4 1.800 6.300 5 6.800-2 1.200-2.900 3.200-2.300 5.400 3 .4 5.600-1.200 6.800-4.300 1.200 3.100 3.800 4.700 6.800 4.300.6-2.200-.3-4.200-2.300-5.400 3.200-.5 5.200-2.800 5-6.800-2.900-1.700-7.500-.4-9.500 3.200z"/><path d="M10.800 6L9 3M13.200 6L15 3"/>`,
  skydash: `<path ${F} d="M21.5 3.5c-7 .3-12 3-14.6 7.6l3.4.5-5.6 3.6 3.9.4-3.1 4.4c8-.9 13.6-5.9 16-16.5z"/><path d="M2.5 21.5l4.2-4.2"/>`,
  galeburst: `<path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5M12 20.5A8.5 8.5 0 0 1 3.5 12"/><path d="M17.6 11.4l2.9 1.1 1.1-2.9M6.4 12.6l-2.9-1.1-1.1 2.9"/><path d="M12 7.8a4.2 4.2 0 0 1 4.2 4.2M12 16.2A4.2 4.2 0 0 1 7.8 12"/><circle ${F} cx="12" cy="12" r="1.6"/>`,
  cyclone: `<path d="M3 4.5h16.5M5 8.3h12.5M7.5 12.1h8M9.5 15.9h5M11 19.7h2.2"/><path ${F} d="M20.2 10.5l-3.4 5h2.3l-1.5 4.6 4.6-6.2h-2.5z"/>`,
  aero: `<path d="M12 12Q16.6 8.1 12 3.5M12 12Q13 17.9 19.4 16.3M12 12Q6.4 9.9 4.6 16.3"/><circle ${F} cx="12" cy="12" r="1.7"/>`,
  papermark: `<path d="M12 2.500l6.500 6.500-6.500 6.500-6.500-6.500z"/><path d="M12 2.500v13M5.500 9h13"/><circle ${F} cx="7" cy="20" r="1.200"/><circle ${F} cx="12" cy="20" r="1.200"/><circle ${F} cx="17" cy="20" r="1.200"/>`,
  cranedart: `<path d="M21.500 6.500l-6.500 2.800-3.500-6v7.200l-7.500 1.500 7.500 2.300 1.500 5.700 2.500-6.500z"/><path d="M11.500 10.500l3.500-1.200"/><path d="M2 6.500h4M2 18h3.500"/>`,
  foldstep: `<path d="M8 12h13M16 7l5 5-5 5"/><path d="M3 6l4.500 6-4.500 6"/>`,
  paperstorm: `<path d="M12 12.500a2.500 2.500 0 1 1 2.500 2.500 5.500 5.500 0 1 1-5.500-5.500 8.500 8.500 0 0 1 8.500 8.500"/><path ${F} d="M3.500 3.500l3.200 0.800-0.800 3.200-3.200-0.800zM17 2.500l3.500 1.500-1.500 3.500-3.500-1.500z"/>`,
  thousandfold: `<path d="M4 4l16 16M20 4L4 20"/><path ${F} d="M12 8.200l3.800 3.800-3.800 3.800-3.800-3.800z"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3"/>`,
  timeanchor: `<circle cx="12" cy="12" r="5.4"/><path d="M17 14.1L19.7 15.2M14.1 17L15.2 19.7M9.9 17L8.8 19.7M7 14.1L4.3 15.2M7 9.9L4.3 8.8M9.9 7L8.8 4.3M14.1 7L15.2 4.3M17 9.9L19.7 8.8"/><path ${F} d="M12 8.8l2.2 3.2-2.2 3.2-2.2-3.2z"/>`,
  chronoshards: `<circle cx="8.5" cy="15.5" r="3.3"/><path d="M11.7 16.2L13.7 16.6M10.3 18.3L11.4 19.9M7.8 18.7L7.4 20.7M5.7 17.3L4.1 18.4M5.3 14.8L3.3 14.4M6.7 12.7L5.6 11.1M9.2 12.3L9.6 10.3M11.3 13.7L12.9 12.6"/><circle cx="17.5" cy="6.5" r="2.1"/><path d="M19.3 7.5L20.7 8.2M17.5 8.6L17.6 10.1M15.7 7.6L14.4 8.4M15.7 5.5L14.3 4.8M17.5 4.4L17.4 2.9M19.3 5.4L20.6 4.6"/><circle ${F} cx="8.5" cy="15.5" r="1"/><path d="M13.2 11.200l1.800-1.800M17.500 16.500l3-3"/>`,
  recallrift: `<path d="M4.6 13.500a7.500 7.500 0 1 0 2.100-6.800"/><path d="M3.500 3.800v4.200h4.200"/><path d="M12 8v4.200l2.800 1.800"/>`,
  stasis: `<path d="M2.500 19.500a9.500 9.500 0 0 1 19 0z"/><path d="M9.300 10h5.400M9.300 17.200h5.400M10 10c0 2.200 2 2.300 2 3.600s-2 1.400-2 3.600M14 10c0 2.200-2 2.300-2 3.600s2 1.400 2 3.600"/><path d="M12 2.500v2.300M5 5.800l1.500 1.700M19 5.800l-1.500 1.700"/>`,
  mirrormark: `<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><path d="M12 12l8.2-4.75M12 12v9.5M12 12L3.8 7.25"/>`,
  prismspike: `<path ${F} d="M4 20L15.5 3.5l-1.8 9.2zM4 20l16.5-8.8-8 7.1zM4 20l4.7-12.3 1.4 6.9z"/>`,
  mirrors: `<path d="M4.5 20.5v-9a3.5 3.5 0 0 1 7 0v9zM13.5 20.5v-9a3.5 3.5 0 0 1 7 0v9z"/><path d="M8 8.2v12.3M4.5 15h7M17 8.2v12.3M13.5 15h7"/>`,
  crystalstorm: `<path d="M12.8 11.6L13.1 12L13.3 12.5L13.2 13.1L12.8 13.7L12.2 14.1L11.3 14.3L10.4 14.1L9.5 13.4L8.9 12.5L8.7 11.2L9 9.9L9.9 8.8L11.1 8L12.7 7.7L14.4 8.1L15.9 9.1L16.9 10.6L17.3 12.5L17 14.6L15.8 16.4L14 17.7L11.7 18.3L9.300 18L7.100 16.8L5.500 14.8L4.700 12.2L4.900 9.400L6.200 6.800L8.400 4.800L11.3 3.700"/><path ${F} d="M18.2 2.600l1.700 3.100-1.700 3.100-1.700-3.100zM20.6 15.2l1.300 2.500-1.300 2.500-1.300-2.500zM4.200 17.600l1.200 2.200-1.200 2.200L3 19.8z"/>`,
  facets: `<path d="M12 2.5l7 6.5-7 12.5L5 9z"/><path d="M5 9h14M9.5 9L12 21.5M14.5 9L12 21.5M9.5 9L12 2.5l2.5 6.5"/>`,
  kneel: `<path ${F} d="M11 2.5h2v11l-1 2.6-1-2.6z"/><path d="M8.2 5.2h7.6"/><path d="M5.5 21c1.4-3.2 3.500-4.800 6.500-4.800s5.100 1.600 6.500 4.800"/><path d="M3.6 14.2c.5-1.700 1.300-3 2.400-3.900M20.4 14.2c-.5-1.700-1.300-3-2.400-3.900"/>`,
  rise: `<path ${F} d="M12 3l5.2 6.6h-3.400V16h-3.600V9.600H6.800z"/><path d="M6 20.500h12"/>`,
  back: `<path d="M9.500 13.500L5 9l4.500-4.500"/><path d="M5 9h8.500a5.500 5.500 0 0 1 0 11H9.500"/>`,
  quick: `<path ${F} d="M13 3.5l6.500 8.500-6.500 8.500-2.100-1.900 4.700-6.600-4.700-6.600z"/><path d="M3 8.500h5.500M2 12h7M3 15.500h5.500"/>`,
  twin: `<path ${F} d="M7.500 3l1.800 2-.500 11.600-1.300 2.400-1.300-2.400L5.700 5z"/><path d="M16.500 3l1.800 2-.500 11.600-1.300 2.400-1.300-2.400L14.700 5z"/><path d="M12 2.500v19" stroke-dasharray="2 2.4"/><path d="M5 21h5M14 21h5"/>`,
  gate: `<path d="M5.500 21V10.500a6.500 6.500 0 0 1 13 0V21"/><path ${F} d="M12 8.200l3.700 4.800h-2.400v5.200h-2.600V13H8.300z"/>`,
  scope: `<circle cx="12" cy="12" r="7.500"/><path d="M12 2v5.500M12 16.500V22M2 12h5.500M16.500 12H22"/><circle ${F} cx="12" cy="12" r="1.700"/>`,
  gong: `<path d="M3 3h18M7.5 3l1.6 3.4M16.5 3l-1.6 3.4"/><circle ${F} cx="12" cy="13.6" r="7.9"/><circle cx="12" cy="13.6" r="3.5" stroke="#0d1b21" stroke-width="1.7"/>`,
  linked: `<path d="M2.6 16.5a9.4 9.4 0 0 1 18.8 0"/><circle ${F} cx="12" cy="13.6" r="2.7"/><circle ${F} cx="6.3" cy="17.3" r="2.1"/><circle ${F} cx="17.7" cy="17.3" r="2.1"/><path d="M2.6 21.4h18.8"/>`,
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.6 4.2 5.6 4.2 9s-1.4 6.4-4.2 9c-2.8-2.6-4.2-5.6-4.2-9s1.4-6.4 4.2-9z"/>',
  swords: '<path d="M4 4l11.5 11.5M4 4v3.6M4 4h3.6M12.6 17.4l4.8-4.8M16 16l4 4"/><path d="M20 4L8.5 15.5M20 4v3.6M20 4h-3.6M11.4 17.4l-4.8-4.8M8 16l-4 4"/>',
  lnExp: `<path ${F} d="M12 2.6l7.4 7.6h-4.6v4.6H9.2v-4.6H4.6z"/><path d="M7 18.2h10M9.2 21.6h5.6"/>`,
  lnJungle: `<path ${F} d="M12 2.4l5.6 6.8h-2.8l4.8 6.2H4.4l4.8-6.2H6.4z"/><path d="M12 15.4v6.2"/>`,
  lnMid: `<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="2.6"/><path d="M6.4 17.6L17.6 6.4"/><circle ${F} cx="12" cy="12" r="2.7"/>`,
  lnGold: `<circle ${F} cx="12" cy="12" r="9.2"/><path d="M12 6.4l3.9 5.6-3.9 5.6-3.9-5.6z" stroke="#0d1b21" stroke-width="1.7"/>`,
  lnRoam: `<circle cx="12" cy="12" r="9.2"/><path ${F} d="M16.4 7.6l-2.6 6.2-6.2 2.6 2.6-6.2z"/>`,
  bramble: `<circle ${F} cx="12" cy="12" r="3.1"/><path d="M12 2.6c2.1 2.3 2.1 4.3 0 6.3M12 21.4c-2.1-2.3-2.1-4.3 0-6.3M2.6 12c2.3-2.1 4.3-2.1 6.3 0M21.4 12c-2.3 2.1-4.3 2.1-6.3 0"/><path d="M5.4 5.4l3.2 3.2M18.6 5.4l-3.2 3.2M5.4 18.6l3.2-3.2M18.6 18.6l-3.2-3.2"/>`,
};
function icon(name, color) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${color ? ` style="color:${color}"` : ''}>${(ICONS[name] || ICONS.orb).replace(/(\d)\.(\d)00/g, '$1.$2')}</svg>`; }
/* The painted signs (art/icons.webp, made by art/icons.py): one to a skill, a battle spell, an item, a lane. sign(q) is the picture of q, one of those
   as the kits and lists have it; or the drawn sign (icon) while there is no sheet, and for what has none. An empty svg, so that whatever is said of a
   button's sign on the page holds for both. */
const PICS = { at: null, c: 12, r: 1, of: new Map(), nm: new Map() };       // of: whose each picture is; nm: the same by name, for what is only told by name (the account of a death, a recording of an older kit)
function picsGet() {
  const put = (q, id) => { PICS.of.set(q, id); if (q.name && !PICS.nm.has(q.name)) PICS.nm.set(q.name, id); };
  const walk = (q, id) => { if (!q || PICS.of.has(q)) return; put(q, id); walk(q.two, id + '.2'); walk(q.three, id + '.3'); walk(q.alt, id + '.a'); };
  for (const k in HEROES) { const d = HEROES[k], p = d.passive; if (p) { put(p, k + '.p'); (p.moods || []).forEach((m, i) => PICS.of.set(m, k + '.m' + i)); } d.skills.forEach((q, i) => walk(q, k + '.' + i)); }
  for (const k in SPELLS) put(SPELLS[k], 'spell.' + k); for (const k in ITEMS) put(ITEMS[k], 'item.' + k); for (const k in LANES) PICS.of.set(LANES[k], 'lane.' + k);
  return Promise.race([Promise.all([fetch(artUrl('icons.json')).then(r => { if (!r.ok) throw r.status; return r.json(); }), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = artUrl('icons.webp'); PICS.im = i; })]).then(([j]) => { const S = document.documentElement.style; S.setProperty('--pics', `url("${PICS.im.src}")`); S.setProperty('--picw', j.c * 100 + '%'); PICS.c = j.c; PICS.r = j.r; PICS.at = j.at; }).catch(() => {}), new Promise(ok => setTimeout(ok, 5000))]);
}
function sign(q, color, cls) {
  let n = null; if (PICS.at && q) { const id = PICS.of.get(q) || PICS.nm.get(q.n || q.name); if (id) for (const k of [id, id.replace('.a.2', '.2'), id.replace(/\.2$/, '')]) if (n == null && PICS.at[k] != null) n = PICS.at[k]; }
  if (n == null) { const g = icon(q.ic, color); return cls ? g.replace('<svg', `<svg class="${cls}"`) : g; }
  return `<svg class="pic${cls ? ' ' + cls : ''}" aria-hidden="true" style="background-position:${(n % PICS.c) / (PICS.c - 1) * 100}% ${PICS.r > 1 ? (n / PICS.c | 0) / (PICS.r - 1) * 100 : 0}%"></svg>`;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const UI = { state: 'menu', mview: 'play', hfil: 'All', hfind: '', paused: false, ended: false, hero: 'kaela', spell: 'execute', diff: 0, skins: {}, roles: {}, lanes: {}, nav: null, mute: false, touch: false,       // roles: which of its roles each hero that has more than one is played in
  keys: {}, mouse: { x: 0, y: 0 }, aimKey: -1, joy: { id: null, x: 0, y: 0, cx: 0, cy: 0 }, sk: null, atkPtr: 0, mouseAtk: false,
  banners: [], bannerT: 0, last: {}, hints: {}, hintT: 0, lastT: 0, demoT: 0, demoFocus: null, shopCat: 'For you', boardHold: false, endT: 0, refreshT: 0,
  pan: null, panK: 3, aimCam: true };       // panK: how far the view goes for a finger's travel when the battlefield is dragged · aimCam: the camera leans after a long aim
const PAN_MIN = 0.5, PAN_MAX = 6, PAN_STEP = 0.25;
function prefs(save) {
  try {
    if (save) localStorage.setItem('shardfall', JSON.stringify({ hero: UI.hero, spell: UI.spell, diff: UI.diff, mute: UI.mute, music: UI.music === false ? false : undefined, mvol: UI.mvol == null ? undefined : +UI.mvol.toFixed(2), zoom: V.zoomK, cz: CINE.zk !== 1 ? +CINE.zk.toFixed(3) : undefined, skins: UI.skins, roles: UI.roles, lanes: UI.lanes, nick: UI.nick || undefined, direct: UI.direct === false ? false : undefined, flip: LAND.flip, pan: UI.panK, aimCam: UI.aimCam, wd: UI.wd || undefined, turned: UI.turned || undefined, gfx: UI.gfx == null ? undefined : UI.gfx, aq3: UI.aq || undefined, glow: POST.glow === 1 ? undefined : POST.glow }));
    else { const p = JSON.parse(localStorage.getItem('shardfall') || '{}'); if (HEROES[p.hero]) UI.hero = p.hero; if (SPELLS[p.spell]) UI.spell = p.spell; if (DIFFS[p.diff]) UI.diff = p.diff; UI.mute = !!p.mute; if (p.music === false) UI.music = false; if (p.mvol >= 0 && p.mvol <= 1) UI.mvol = +p.mvol; LAND.flip = !!p.flip; if (p.zoom > 0.7 && p.zoom < 1.35) V.zoomK = p.zoom; if (p.cz >= CINE_Z[0] && p.cz <= CINE_Z[1]) CINE.zk = CINE.z = +p.cz; if (p.pan >= PAN_MIN && p.pan <= PAN_MAX) UI.panK = +p.pan; if (p.aimCam === false) UI.aimCam = false; if (p.turned) UI.turned = true; if (p.gfx === 0 || p.gfx === 1 || p.gfx === 2) UI.gfx = p.gfx; if (Array.isArray(p.aq3) && Date.now() - p.aq3[3] < 7 * 864e5 && [0, 1, 2].includes(p.aq3[0]) && RES[p.aq3[2]] && [0, 1, 2, 3].includes(p.aq3[1])) UI.aq = p.aq3; else if (Array.isArray(p.aq2) && Date.now() - p.aq2[2] < 7 * 864e5 && [0, 1, 2].includes(p.aq2[0])) UI.aq = [p.aq2[0], 1, 1, p.aq2[2]]; if (p.glow === 0 || p.glow === 2) POST.glow = p.glow; if (p.direct === false) UI.direct = false; if (typeof p.nick === 'string') UI.nick = p.nick.replace(/[^\p{L}\p{N} _.\-]/gu, '').slice(0, 14); if (Array.isArray(p.wd) && DIFFS[p.wd[0]] && DIFFS[p.wd[1]]) UI.wd = [p.wd[0] | 0, p.wd[1] | 0]; if (p.skins && typeof p.skins === 'object') for (const k of HERO_KEYS) { const n = p.skins[k] | 0; if (n > 0 && n < SKINS[k].length) UI.skins[k] = n; }
      if (p.roles && typeof p.roles === 'object') for (const k of HERO_KEYS) { const n = p.roles[k] | 0, rs = HEROES[k].roles; if (rs && n > 0 && n < rs.length) UI.roles[k] = n; }
      if (p.lanes && typeof p.lanes === 'object') for (const k of HERO_KEYS) if (POS_KEYS.includes(p.lanes[k])) UI.lanes[k] = p.lanes[k]; }
  } catch (e) { /* storage unavailable: defaults are fine */ }
}

/* ---------------- audio ---------------- */
const AU = { ctx: null, master: null, last: {} };
function auInit() { if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; } try { const C = window.AudioContext || window.webkitAudioContext; AU.ctx = new C(); AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.32; AU.master.connect(AU.ctx.destination); const n = AU.ctx.sampleRate, b = AU.ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; AU.noise = b; } catch (e) { AU.ctx = null; } }
function tone(f0, f1, dur, type, vol, delay) {
  const c = AU.ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq, q, delay) {
  const c = AU.ctx, t = c.currentTime + (delay || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t, Math.random() * 0.5, dur + 0.02);
}
const SND = {
  hit: v => { noise(0.07, 0.5 * v, 1700, 1.2); tone(190, 80, 0.07, 'triangle', 0.3 * v); },
  tick: v => noise(0.03, 0.12 * v, 2400, 2),
  shoot: v => tone(760, 320, 0.09, 'triangle', 0.16 * v),
  zap: v => { tone(300, 980, 0.13, 'sawtooth', 0.12 * v); noise(0.1, 0.15 * v, 3000, 3); },
  skill: v => { noise(0.2, 0.3 * v, 900, 0.8); tone(420, 700, 0.18, 'sine', 0.22 * v); },
  ult: v => { tone(180, 760, 0.45, 'sawtooth', 0.16 * v); noise(0.5, 0.35 * v, 600, 0.6); tone(90, 60, 0.5, 'sine', 0.4 * v); },
  boom: v => { tone(130, 38, 0.35, 'sine', 0.6 * v); noise(0.3, 0.45 * v, 300, 0.7); },
  thud: v => { tone(110, 45, 0.22, 'sine', 0.45 * v); noise(0.15, 0.25 * v, 500, 0.8); },
  crash: v => { noise(0.9, 0.7 * v, 220, 0.5); tone(90, 28, 0.8, 'sine', 0.6 * v); noise(0.4, 0.3 * v, 2600, 1, 0.05); },
  death: v => { tone(420, 70, 0.55, 'triangle', 0.3 * v); noise(0.3, 0.2 * v, 700, 1); },
  level: v => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.22 * v, i * 0.07)); },
  gold: v => { tone(1320, 1320, 0.07, 'square', 0.07 * v); tone(1760, 1760, 0.1, 'square', 0.07 * v, 0.06); },
  coin: v => { tone(1568, 1568, 0.05, 'triangle', 0.12 * v); tone(2093, 2093, 0.1, 'triangle', 0.1 * v, 0.045); },
  plate: v => { tone(1180, 620, 0.2, 'square', 0.07 * v); tone(1760, 1760, 0.26, 'triangle', 0.14 * v, 0.015); tone(2640, 2640, 0.3, 'sine', 0.07 * v, 0.03); noise(0.14, 0.34 * v, 3600, 2.4); noise(0.3, 0.2 * v, 700, 0.8, 0.04); },
  horn: v => { tone(110, 104, 1.1, 'sawtooth', 0.22 * v); tone(165, 156, 1.1, 'sawtooth', 0.16 * v); },
  ui: v => tone(880, 1100, 0.05, 'sine', 0.14 * v),
  deny: v => tone(180, 140, 0.09, 'square', 0.08 * v),
  kill: v => { tone(660, 660, 0.1, 'triangle', 0.25 * v); tone(990, 990, 0.2, 'triangle', 0.25 * v, 0.09); },
  whoosh: v => { noise(0.2, 0.32 * v, 1300, 0.6); tone(520, 170, 0.18, 'sine', 0.1 * v); },
  slash: v => { noise(0.1, 0.42 * v, 3200, 1.4); tone(1300, 420, 0.09, 'triangle', 0.12 * v); },
  slam: v => { tone(150, 42, 0.3, 'sine', 0.55 * v); noise(0.22, 0.4 * v, 380, 0.7); },
  roar: v => { tone(150, 92, 0.5, 'sawtooth', 0.2 * v); tone(226, 140, 0.45, 'sawtooth', 0.1 * v); noise(0.45, 0.3 * v, 420, 0.6); },
  guard: v => { tone(520, 680, 0.2, 'triangle', 0.2 * v); tone(780, 1020, 0.24, 'sine', 0.12 * v, 0.04); noise(0.12, 0.2 * v, 1900, 2); },
  chain: v => { for (let i = 0; i < 4; i++) tone(1500 + i * 130, 1100, 0.045, 'square', 0.05 * v, i * 0.035); noise(0.16, 0.25 * v, 2600, 2.2); },
  dark: v => { tone(260, 88, 0.24, 'sawtooth', 0.14 * v); noise(0.2, 0.26 * v, 520, 1); },
  bolt: v => { tone(480, 1500, 0.13, 'sawtooth', 0.1 * v); tone(960, 1900, 0.1, 'sine', 0.1 * v, 0.02); noise(0.1, 0.15 * v, 3200, 3); },
  ice: v => { tone(1900, 2700, 0.16, 'sine', 0.13 * v); tone(2400, 3300, 0.14, 'triangle', 0.08 * v, 0.05); noise(0.16, 0.2 * v, 4200, 3); },
  wind: v => { noise(0.45, 0.3 * v, 760, 0.5); noise(0.3, 0.16 * v, 2200, 0.8, 0.06); },
  thunder: v => { noise(0.6, 0.5 * v, 170, 0.6); tone(74, 40, 0.55, 'sine', 0.4 * v); tone(300, 1200, 0.5, 'sawtooth', 0.06 * v); },
  holy: v => { [784, 1175, 1568].forEach((f, i) => tone(f, f, 0.3, 'sine', 0.15 * v, i * 0.06)); },
  buzz: v => { tone(196, 262, 0.3, 'sawtooth', 0.075 * v); tone(211, 281, 0.3, 'sawtooth', 0.065 * v); tone(392, 524, 0.22, 'square', 0.02 * v, 0.02); noise(0.22, 0.1 * v, 2600, 2.5); },       // two notes a little apart: the beat between them is the buzz
  arrow: v => { tone(920, 300, 0.13, 'triangle', 0.2 * v); noise(0.09, 0.26 * v, 2800, 2); },
  rifle: v => { noise(0.07, 0.42 * v, 1500, 0.9); tone(240, 70, 0.09, 'triangle', 0.3 * v); },       // the long gun: a flat crack
  shot: v => { noise(0.05, 0.6 * v, 2600, 1.2); noise(0.28, 0.3 * v, 500, 0.6, 0.02); tone(170, 46, 0.16, 'sine', 0.5 * v); tone(1500, 420, 0.06, 'triangle', 0.1 * v); },       // a Long Shot, or one of the four rounds: the crack, and the roll of it after
  cannon: v => { noise(0.07, 0.5 * v, 1000, 0.8); tone(150, 46, 0.17, 'sine', 0.55 * v); noise(0.22, 0.2 * v, 320, 0.6, 0.02); tone(900, 300, 0.05, 'triangle', 0.08 * v); },       // Vance's siege gun: a thump with a crack on it
  mortar: v => { tone(230, 62, 0.24, 'sine', 0.55 * v); noise(0.12, 0.42 * v, 420, 0.8); noise(0.3, 0.12 * v, 1700, 0.7, 0.04); tone(820, 1500, 0.34, 'sine', 0.035 * v, 0.1); },       // a shell out of it: hollow, and the whistle of it going up
  hiss: v => { noise(0.5, 0.34 * v, 5200, 0.7); noise(0.32, 0.3 * v, 2300, 0.8); tone(150, 48, 0.22, 'sine', 0.45 * v); },       // the boiler let go all at once
  roots: v => { noise(0.35, 0.4 * v, 260, 0.7); tone(95, 62, 0.3, 'sawtooth', 0.12 * v); noise(0.1, 0.3 * v, 1100, 1.6, 0.05); noise(0.09, 0.25 * v, 1500, 2, 0.16); tone(140, 110, 0.12, 'square', 0.05 * v, 0.1); },       // Golgoth's roots tearing up through the ground: a rumble, and wood cracking in it
  spore: v => { noise(0.3, 0.38 * v, 700, 0.5); noise(0.18, 0.2 * v, 2400, 1.2, 0.03); tone(300, 120, 0.2, 'sine', 0.18 * v); },       // his pods bursting: a soft, wet puff
  erupt: v => { tone(70, 32, 0.7, 'sine', 0.6 * v); noise(0.6, 0.55 * v, 200, 0.6); noise(0.3, 0.3 * v, 900, 0.9, 0.05); tone(130, 60, 0.4, 'sawtooth', 0.12 * v, 0.02); },       // the rot sent down into the earth, and the earth heaving
  cock: v => { noise(0.03, 0.3 * v, 3400, 3); noise(0.035, 0.34 * v, 2200, 3, 0.09); tone(620, 480, 0.03, 'square', 0.05 * v, 0.09); },       // a round put up: two clicks
  eclipse: v => { tone(74, 44, 0.6, 'sine', 0.4 * v); tone(880, 1480, 0.32, 'triangle', 0.07 * v, 0.04); tone(1320, 660, 0.4, 'sine', 0.05 * v, 0.1); noise(0.45, 0.16 * v, 5200, 4, 0.02); },
  gong: v => { tone(98, 92, 1.1, 'sine', 0.5 * v); tone(147, 141, 0.9, 'sine', 0.22 * v); tone(261, 247, 0.7, 'triangle', 0.12 * v); tone(392, 370, 0.5, 'sine', 0.06 * v, 0.01); noise(0.09, 0.3 * v, 900, 0.8); noise(0.5, 0.08 * v, 3200, 3); },       // a low note that hangs, its overtones a little flat, and the knock of the beater
  zbolt: v => { noise(0.05, 0.5 * v, 4200, 2.4); tone(1400, 380, 0.12, 'sawtooth', 0.12 * v); tone(2600, 900, 0.08, 'square', 0.04 * v, 0.01); noise(0.16, 0.18 * v, 1800, 1.4, 0.03); },       // Zarek's Arcing Discharge: a crack, and the snap of it going away
  ztether: v => { tone(110, 112, 0.5, 'sawtooth', 0.09 * v); tone(220, 226, 0.45, 'square', 0.035 * v, 0.02); noise(0.08, 0.3 * v, 900, 1, 0); noise(0.35, 0.12 * v, 3600, 2.5, 0.05); tone(60, 40, 0.15, 'sine', 0.35 * v); },       // the rods driven in, and the hum of the beams between them
  zcata: v => { tone(55, 110, 0.85, 'sawtooth', 0.1 * v); tone(330, 1320, 0.8, 'sine', 0.05 * v); noise(0.8, 0.14 * v, 2600, 2, 0.05); },       // the Cataclysm gathering (its thunderbolt: thunder)
  tide: v => { noise(0.7, 0.42 * v, 520, 0.8); noise(0.5, 0.2 * v, 1700, 0.9, 0.08); tone(150, 320, 0.45, 'sine', 0.13 * v); },       // Nerith's wave: a rush of water going away
  bubble: v => { tone(240, 620, 0.22, 'sine', 0.2 * v); tone(420, 1150, 0.16, 'sine', 0.13 * v, 0.1); tone(700, 1500, 0.09, 'sine', 0.08 * v, 0.22); noise(0.12, 0.08 * v, 900, 1.5); },       // her bubble, blown
  flood: v => { [196, 294, 392, 587].forEach((f, i) => tone(f, f * 0.997, 1.6, 'sine', (0.17 - i * 0.03) * v, i * 0.012)); noise(1.2, 0.3 * v, 340, 0.7, 0.15); noise(0.8, 0.12 * v, 1300, 0.9, 0.3); },       // the bell under the sea, and the water coming up
  strings: v => { for (const [f, d] of [[392, 0], [587, 0.04], [784, 0.08], [1175, 0.13]]) tone(f, f * 1.5, 0.34, 'triangle', 0.075 * v, d); noise(0.3, 0.1 * v, 2600, 2, 0.02); },       // Ravel's threads, plucked and drawn tight
  fray: v => { noise(0.09, 0.3 * v, 3200, 1.4); tone(1500, 380, 0.16, 'sawtooth', 0.06 * v); tone(2300, 900, 0.12, 'square', 0.03 * v, 0.05); noise(0.16, 0.14 * v, 5200, 3, 0.06); },
  theft: v => { tone(1250, 310, 0.26, 'sine', 0.16 * v); tone(420, 1680, 0.3, 'triangle', 0.1 * v, 0.22); noise(0.26, 0.12 * v, 1700, 1.4); for (const [f, d] of [[1318, 0.42], [1760, 0.48]]) tone(f, f, 0.2, 'triangle', 0.05 * v, d); },       // something drawn out of them, and caught
  flare: v => { noise(0.06, 0.5 * v, 1300, 0.9); tone(210, 60, 0.14, 'sine', 0.4 * v); tone(900, 2100, 0.3, 'triangle', 0.07 * v, 0.02); noise(0.35, 0.16 * v, 3600, 1.6, 0.04); },       // Sable's flare: a thump, and the fizz of it going away
  hawk: v => { noise(0.05, 0.16 * v, 900, 1.2); noise(0.05, 0.14 * v, 1100, 1.2, 0.06); tone(2500, 1500, 0.09, 'triangle', 0.045 * v, 0.02); tone(3100, 3000, 0.02, 'square', 0.02 * v, 0.1); },       // a hawk of hers goes: two beats of its wings, brass on brass
  hawkcry: v => { tone(2300, 3000, 0.09, 'sawtooth', 0.04 * v); tone(3000, 1550, 0.42, 'sawtooth', 0.045 * v, 0.09); tone(3020, 1580, 0.42, 'triangle', 0.09 * v, 0.09); noise(0.4, 0.07 * v, 4200, 3, 0.08); },       // and its cry
  feather: v => { for (let i = 0; i < 4; i++) noise(0.04, 0.16 * v, 4600 + i * 300, 3, i * 0.035); tone(1900, 1200, 0.1, 'triangle', 0.03 * v); },       // the spiral's feathers coming down
  ward: v => { [659, 988, 1319].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.09 * v, i * 0.08)); noise(0.1, 0.12 * v, 3200, 2); },       // a Gilded Ward opens its eye
  zspire: v => { noise(0.18, 0.3 * v, 1500, 1.2); tone(900, 300, 0.2, 'triangle', 0.1 * v); noise(0.05, 0.3 * v, 4400, 2.4, 0.12); },       // the spire thrown, ringing as it goes
  win: v => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.4, 'triangle', 0.25 * v, i * 0.13)); },
  lose: v => { [392, 349, 311, 262].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.25 * v, i * 0.2)); },
};
const SND_GAP = { strings: 0.12, fray: 0.07, theft: 0.2, flare: 0.08, hawk: 0.07, hawkcry: 0.3, feather: 0.1, tide: 0.08, bubble: 0.06, flood: 0.2, ward: 0.1, zbolt: 0.05, ztether: 0.08, zcata: 0.2, zspire: 0.06, coin: 0.07, plate: 0.1, eclipse: 0.08, hit: 0.05, tick: 0.09, shoot: 0.06, zap: 0.1, skill: 0.05, boom: 0.08, thud: 0.08, whoosh: 0.05, slash: 0.05, slam: 0.06, arrow: 0.05, wind: 0.08, chain: 0.06, dark: 0.05, bolt: 0.05, ice: 0.06, holy: 0.06, buzz: 0.08, gong: 0.12, rifle: 0.05, shot: 0.07, cannon: 0.06, mortar: 0.08, hiss: 0.1, roots: 0.08, spore: 0.08, erupt: 0.1 };
function snd(n, v) {
  if (UI.mute || !AU.ctx || AU.ctx.state !== 'running' || !SND[n]) return;
  const now = AU.ctx.currentTime; if (now - (AU.last[n] || -9) < (SND_GAP[n] || 0.02)) return; AU.last[n] = now;
  try { SND[n](v == null ? 1 : v); } catch (e) { /* ignore audio hiccups */ }
}
function playWorldSfx() {
  if (RP.on) { for (const s of RP.sfx) { const d = hyp(s.x - V.cam.x, s.y - V.cam.y); if (d < 1300) snd(s.n, (1 - d / 1500) * 0.8); } RP.sfx.length = 0; G.sfx.length = 0; return; }
  for (const s of G.sfx) { const d = hyp(s.x - V.cam.x, s.y - V.cam.y); if (d > 1300 || (s.n !== 'horn' && fowDark(s.x, s.y)) || sfxHush(s)) continue; let v = 1 - d / 1500; if (s.n === 'level') v = 1; snd(s.n, v * (UI.state === 'menu' || (UI.state === 'watch' && UI.w.speed >= 4) ? 0 : 1)); }
  G.sfx.length = 0;
}

/* ---------------- menu ---------------- */
const GFX_NAMES = ['Low', 'Medium', 'High'], CAM_STEPS = [[0.84, 'Near'], [1, 'Standard'], [1.2, 'Far']];
const camName = () => (CAM_STEPS.find(c => Math.abs(c[0] - V.zoomK) < 0.05) || [0, 'Custom'])[1];
const SK_KEYS = ['Q', 'E', 'R', 'F', 'W'];       // (by slot: 3 is the battle spell's, 4 a fourth skill's)
/* The order a hero's skills are shown in, by their place in its list: a fourth skill (Zarek's, on W) comes second, as the keys run
   (Q W E R); and what each is called there. slotOf: the slot of the skill at that place in the list. */
const skOrd = d => d.skills.length > 3 ? [0, 3, 1, 2] : [0, 1, 2], skLab = (d, i) => i === 2 ? 'Ultimate' : 'Skill ' + (skOrd(d).indexOf(i) + 1), slotOf = i => i === 3 ? SK_W : i;
function skillParts(def, s, i) {       // what one button holds, in the order it is read: the skill, its second press where that is a technique of its own (card), and what the skill is in his other form
  const L = skLab(def, i), out = [[s, L + (s.alt ? ' · ' + def.forms.names[0] : ''), 0]];
  if (s.two && s.two.card) out.push([s.two, L + ' · second press', 1, 1]);
  if (s.alt) { out.push([s.alt, L + ' · ' + def.forms.names[1], 1]); if (s.alt.two && s.alt.two.card && s.alt.two !== s.two) out.push([s.alt.two, L + ' · ' + def.forms.names[1] + ', second press', 1, 1]); }
  return out;
}
function skillsHtml(def, lvFn) {
  const p = def.passive;
  return (p ? `<div class="sk" style="--c:${p.c}"><div class="ii">${sign(p, p.c)}</div><div><b>${esc(p.name)}<small>Passive</small></b><p>${esc(p.desc)}</p></div></div>` : '') + skOrd(def).map(i => skillParts(def, def.skills[i], i).map(([q, lab, f]) => `<div class="sk${f ? ' alt' : ''}" style="--c:${q.c}"><div class="ii">${sign(q, q.c)}</div><div><b>${esc(q.name)}<small>${lab}</small></b><p>${esc(q.desc(lvFn ? lvFn(i) : 1))}</p></div></div>`).join('')).join('');
}
/* The menu has three views (UI.mview; #menu[data-view] lays each out): 'play', the lobby; 'heroes', choosing a hero and what it
   takes into a match; 'help'. menuView puts one up. The roster in 'heroes' can be narrowed to a class (UI.hfil) and by a word in a
   hero's name or title (UI.hfind): heroShown says whether a hero is among those shown, and heroStep goes to the next or the
   previous of them (in the lobby: of all of them). */
const HERO_CLASSES = ['All', 'Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
/* What is new, latest first: NEWS. It is told on a sheet of its own (#news), which is up when the page is opened (not when it was
   opened by a table's link: that goes straight to the table) and comes back from News in the bar. The first of them is told in
   full, beside a picture of the hero it is about (heroPoster, in the view) where it is about one; the others are a list under it.
   Each leads to what it is about: hero, the hero in the Heroes view; go, a way of playing. line: what its row in the list says. */
const NEWS = [
  { hero: 'kaela', ms: 1, tag: 'New feature', title: 'Hero Mastery, what you do is remembered', btn: 'See your mastery', line: 'Ten levels for every hero, with badges, borders and your personal bests.', text: 'Every match you finish now counts for the hero you played. Win, play well or face harder bots and you learn faster. Badges go from bronze to silver, gold and the Master’s crown, and they show on the hero’s card, in the match and at a table of friends. From level 3 the hero’s own circle lights up under you with every kill. The Heroes page keeps your record with each hero: matches, wins, and your best kills, assists, damage and fastest win.' },
  { hero: 'ravel', tag: 'New hero', title: 'Ravel, the Spellthief', line: 'A masked conjurer with two skills of his own. The third is whatever you just did.', text: 'A mage who can go with the carry as a support. Marionette hangs an enemy in the air by threads of light, and a second press swings them down on their friends or into your turret. Fraying Bolt leaps from one of them to the next, weakens every hero it strikes and winds what it frays off round whoever of yours is hurt most. And Spell Theft takes the last skill an enemy hero cast: its sign hangs over their head, and for forty seconds it is his to throw back at them, ultimates too. The more skills he has cast, the stronger he is.' },
  { hero: 'sable', tag: 'New hero', title: 'Sable, the Clockwork Falconer', line: 'A marksman with a flock of brass hawks: one dives with every shot she fires.', text: 'A marksman with four skills and three Clockwork Hawks. Every shot she fires locks its target and sends a hawk down on it, and on anyone badly hurt the hawks always strike critically. Post a hawk behind them with Skyward Patrol, and the feathers of her Razor-Feather Volley come from both sides at once; call it home and it cuts through whoever is in its way. Aegis Wing throws her back and leaves two hawks to stop the hook or the shot meant for her. Sovereign\'s Reckoning marks the weakest hero in reach, and six hawks fall on them.' },
  { hero: 'halvar', tag: 'New look', title: 'Skills, repainted', line: 'Every skill of every hero in new, painted effects, each made of what its hero is made of.', text: 'Every skill has been given new effects, painted by hand: slashes that burn away from their edges, waves of torn light, real flames, whirlwinds and lightning. Each hero has a circle of their own under their great skills, and leaves something of their own in the air: Kaela fire, Nerith water, Odile petals, Zarek lightning, Lyra ice. So you can tell whose skill it was before you see who cast it.' },
  { hero: 'kaela', tag: 'New look', title: 'The arena, repainted', line: 'Every hero, skin, soldier, beast and tower made anew, on a painted map.', text: 'Everything you see has been made over. All twenty-six heroes have new bodies, faces, armor and weapons, in every one of their skins. The map is painted: soft grass and sunken slabs, mossy boulders, blossom, and carved stones that glow. Soldiers, beasts, turrets and crystals are new too, and every skill and item has a picture of its own. And a skill you drag now always goes the way you drag it, never off to an enemy; a tap still aims for you.' },
  { hero: 'nerith', tag: 'New hero', title: 'Nerith, the Tidebell', line: 'A witch of the deep with a living bell for a hat: she sends the tide out, and brings it home.', text: 'A Support who never touches the ground. Her attacks and skills leave nettles, and the fourth numbs its victim and mends the friend who needs it most. Ebb and Flow is a wave that strikes on the way out and drags enemies back as it comes home. Drift Bubble shields friends and carries off the first enemy hero it meets. Drowned Hour floods the ground under a great jellyfish of light, then pulls everyone in the water together and stuns them. Also new: Gildbacks, the golden beetles, come up in the two river pits of every five a side match, and each one slain leaves your side a ward that watches the river for two minutes.' },
  { go: 'defense', ic: 'tower', tag: 'New mode', title: 'Wave Defense goes dark', btn: 'Defend', line: 'Fallen heroes, new monsters, a jungle to farm, and an arena gone dark.', text: 'Harder waves, and worse things in them. Heroes that fell come back through the rifts, each with a great skill no living hero has. Crawlers creep out of the grass behind you, Blightpods burst where they die, and the Broodmother leads the eighth wave. The jungle is there to be farmed: its camps pay well, and a Gildback in a river pit is worth gold to all three of you. And the arena has gone dark, with eyes that open among the trees.' },
  { hero: 'zarek', tag: 'New hero', title: 'Zarek, the Fulgurite Conduit', line: 'A storm-mage of brass and lightning-glass: the first hero with four skills.', text: 'A midlane mage who wires the battlefield. His skills charge whoever they strike, and the charged are joined to him and to each other by his Ionic Circuit, which burns them while it holds and gives him back mana. Arcing Discharge is a fast bolt that ricochets off his spires and rods; Grounding Spire blasts and slows, then stands to feed his circuit; Voltage Tether plants two rods with lightning between them that roots whoever crosses it; and Fulgurite Cataclysm brings a thunderbolt down into a diamond of spires, stunning whoever is in his circuit. He is the first hero with four skills: the fourth is on W, and on its own button on a phone.' },
  { hero: 'kaela', tag: 'Buffed', title: 'Kaela, the Crimson Duelist', line: 'Lunging Strike shields her, Bloodrage stuns, and her rage cleaves.', text: 'Kaela hits harder and holds longer. Lunging Strike now raises a shield as she lands. Bloodrage stuns every enemy caught in its eruption, and for as long as she rages, each of her basic attacks cleaves: everyone else in a cone behind her target takes part of the blow.' },
  { hero: 'golgoth', tag: 'New hero', title: 'Golgoth, the Rot-Behemoth', line: 'A hulk of root and rot who grows spore pods about him and stands among them.', text: 'A tank of root and bark under a hump of moss, alight with fungus. Every few seconds a spore pod sprouts beside him, and while he stands among his pods he mends fast and is the harder to hurt. Overgrowth tears a line of roots through the ground and roots the first enemy it reaches; Spore Burst blinds the heroes round him and mends him by what it does; and Mycelial Onslaught sends the rot under the ground to erupt where he points, throwing everyone there into the air and leaving the rot in them, which burns and slows them.' },
  { go: 'play', ic: 'note', tag: 'New', title: 'The announcer', btn: 'Play a match', line: 'A voice over the match: first blood, streaks, turrets, the Shardlord, victory.', text: 'A match now has an announcer. She calls first blood and every kill, double kills up to a penta kill, killing sprees and shutdowns, a team wiped out, turrets falling, the Shardlord and Riverback waking and being slain, the walls weakening, and victory or defeat. She speaks from your side: what is “Enemy turret destroyed” to you is “Your turret has been destroyed” to them. Watched matches have her too: with bots she speaks from Blue’s side until you pick a hero to follow, and then from that hero’s.' },
  { hero: 'vance', tag: 'New', title: 'Vance speaks', line: 'The Cinder-Shot has a few words of his own.', text: 'Vance has found his voice: a word when he is chosen, as a match begins, now and then as he fires, when the braces go down for his Siege Barrage, over a kill, and when he falls. A hero is now heard only by the one who plays him: on your screen it is your own hero who speaks, and nobody else.' },
  { hero: 'odile', tag: 'New', title: 'Odile speaks', line: 'The Silverglass Duelist has a voice of her own. So has her reflection.', text: 'Odile has found her voice. She has something to say when she is chosen, as a match begins, at her skills and her blows, over a kill, when she falls, and to herself when the lane is quiet. When her reflection strikes with her, the two of them say it together. Like Halvar she is heard and not read: nothing is written on the screen in a match.' },
  { hero: 'halvar', tag: 'Reworked', title: 'Halvar, the Lantern-Heart', line: 'All of him made over: a wanderer with a spirit-beast shut in the lantern in his chest.', text: 'Halvar is made over from head to foot. A wanderer who fights with his hands, with a spirit-beast shut in the jade lantern in his chest. Its smoke stands up as Lantern Echoes that fight beside him, and when he opens it he wears its golden flame: his chest bare and cracked with light, his hair and his fists alight, and wings of fire behind him. His skills: Solar Gyre, Aether Palm, Incense Echoes, Spark Vault, Unchained Sovereign and Sovereign Collapse.' },
  { go: 'play', ic: 'note', tag: 'New', title: 'Music and a voice', line: 'A theme for the menu and one for the battle, which rises when you fight. Halvar speaks.', text: 'The game has music: the Lantern Road in the menu, and Shardfall in a match, where the drums come up when you are fighting another hero and go down again after. The note in the top row of the menu, or the pause menu, sets how loud it is or turns it off. And Halvar has found his voice: he has something to say when he is chosen, as a match begins, over his skills and his kills, and when he falls.' },
  { go: 'play', ic: 'star', tag: 'New look', title: 'A richer picture', line: 'Fuller colours, deeper shade, and a soft light round what is alight. Glow and Graphics in the pause menu set how much of it is drawn.', text: 'The battlefield is drawn with more to it: fuller colours, deeper shade, a warmer sun, and a soft light round whatever is alight. That light is gentler than it was, so that a fight stays easy to read, and Glow in the pause menu sets it: Soft, Full, or Off. Graphics, beside it, chooses how much your device draws: High, Medium, or Low for the plain picture, which is the lightest to draw. What you choose is kept.' },
  { hero: 'vance', tag: 'New hero', title: 'Vance, the Cinder-Shot', line: 'A marksman who lays siege from further off than anyone reaches.', text: 'A marksman who lays siege. His shots fill a pressure gauge, a full gauge fires a blast through everything in its way, his canister sets the ground alight, and anchored he shells from further off than anyone reaches.' },
  { go: 'play', ic: 'stone', tag: 'New', title: 'Petrify', line: 'A new battle spell turns the enemies around you to stone. Hana and Hesta are changed.', text: 'A new battle spell: Petrify turns the enemies around you to stone, stunned and then slowed. Hana’s Thousand Fold is cast on heroes only. Hesta’s gong rings when anything hurts her: minions, creeps and turrets as well as heroes.' },
];
/* Only the big things are told on the sheet: a new hero, a new way of playing, a new skin (NEWS_TAGS). Anything else in NEWS (a voice,
   music, a change to a hero or a spell) stays written here but is not shown. A new mode is { go, tag: 'New mode' }; a new skin is
   { hero, skin, tag: 'New skin' }. */
const NEWS_TAGS = ['New look', 'New hero', 'New mode', 'New skin', 'New feature'];
const newsMajor = () => NEWS.filter(n => NEWS_TAGS.includes(n.tag));
function newsShow() {
  const shown = newsMajor(), f = shown[0], rest = shown.slice(1), tt = f.title.split(', '), to = n => n.hero ? `data-h="${n.hero}"` : `data-go="${n.go}"`;
  $('nwTop').innerHTML = `<p class="eyebrow">${esc(f.tag)}</p><h2 id="nwH">${esc(tt[0])}${tt[1] ? `<span>${esc(tt[1])}</span>` : ''}</h2><p class="nwtext">${esc(f.text)}</p><div class="nwacts"><button class="btn go" ${to(f)}>${esc(f.hero && !f.btn ? 'See ' + HEROES[f.hero].name : f.btn || 'Play ' + f.title)}</button><button class="btn quiet" data-nx>Close</button></div>`;
  $('nwAlso').hidden = !rest.length;
  $('nwList').innerHTML = rest.map(n => `<button class="nwi" ${to(n)}>${n.hero ? `<img src="${portrait(n.hero, n.skin || 0)}" alt="">` : `<span class="ii">${icon(n.ic || 'star')}</span>`}<b>${esc(n.title.split(', ')[0])}<em>${esc(n.tag)}</em></b><small>${esc(n.line || n.text)}</small></button>`).join('');
}
function newsOpen(auto) {       // auto: put up by the page itself, as it opens (so nothing is waiting to have the keyboard back when it shuts)
  const el = $('news'), sh = el.querySelector('.nws'), art = $('nwArt'), f = newsMajor()[0]; newsShow(); UI.newsAuto = !!auto;
  el.querySelector('.x').innerHTML = icon('x'); sh.classList.remove('noart'); el.hidden = false;       // (up before its picture is made: that is drawn to the size of its place)
  const draw = () => { const cv = f.hero ? heroPoster(f.hero, f.skin || 0, art.clientWidth, art.clientHeight) : null; art.textContent = ''; if (cv) { art.appendChild(cv); art.style.setProperty('--nwbg', cv.dataset.bg); } else sh.classList.add('noart'); };
  if (f.hero) figWant(f.hero); if (f.hero && figWaits(f.hero)) { art.textContent = ''; figWant(f.hero).then(() => { if (!el.hidden) draw(); }); } else draw();
  el.querySelector('.nwmain').scrollTop = 0; sh.focus({ preventScroll: true });
}
function newsClose(on) { const el = $('news'); if (el.hidden) return; el.hidden = true; if (!on && !UI.newsAuto) $('btnNews').focus({ preventScroll: true }); }       // on: something else is opening in its place
function menuView(v) {
  UI.mview = v; const m = $('menu'); m.dataset.view = v; $('tabPlay').setAttribute('aria-pressed', String(v === 'play')); $('tabHeroes').setAttribute('aria-pressed', String(v === 'heroes'));
  $('how').hidden = v !== 'help'; $('btnHow').setAttribute('aria-expanded', String(v === 'help')); m.scrollTop = 0;
  if (v === 'help') heroesClose(); else heroesOpen();       // the lobby and the Heroes view stand in the glade of the showcase
}
function heroShown(k) {
  const d = HEROES[k], f = UI.hfil, q = UI.hfind;
  if (f && f !== 'All' && d.cls !== f && d.cls2 !== f && !(d.roles && d.roles.some(r => r.cls === f))) return false;
  return !q || d.name.toLowerCase().includes(q) || d.title.toLowerCase().includes(q);
}
function heroStep(dir) {
  const L = UI.mview === 'heroes' ? HERO_KEYS.filter(heroShown) : HERO_KEYS; if (!L.length) return;
  const i = L.indexOf(UI.hero); heroSet(L[i < 0 ? 0 : (i + dir + L.length) % L.length]); snd('ui'); syncMenu();
}
/* the hero on the pedestal turns under a drag (a mouse, a finger or a pen) or the arrow keys; a tap on it, or Enter, opens the Heroes view
   (the showcase, where a hero is chosen). A finger
   drawn up or down is left to the menu to scroll by (or, with the frame turned on a phone, scrolls it from here) */
function showcaseGrip(el) {
  const P = { x: 0, y: 0 }; let x0 = 0, y0 = 0, lx = 0, ly = 0, lt = 0, ax = 0;       // ax: 0 not known yet, 1 turning, 2 scrolling
  const open = () => { snd('ui'); menuView('heroes'); };
  const take = () => { if (!SHOW.man && SHOW.v) { SHOW.man = true; SHOW.yaw = SCV.on ? SCV.hr : SHOW.v.o.rotation.y; SHOW.kick = 0; } };       // (the hero in the glade behind the lobby, or the one on the pedestal where there is no glade)
  const end = e => { if (SHOW.grab !== e.pointerId) return; SHOW.grab = null; el.classList.remove('grab'); if (ax !== 1 || e.type === 'pointercancel' || performance.now() - lt > 80) SHOW.vel = 0; if (!ax && e.type === 'pointerup') open(); };       // a tap (a press let go where it was made, however long it took): the Heroes view
  el.addEventListener('pointerdown', e => {
    if (e.button > 0 || !SHOW.v || SHOW.grab != null) return;
    lpt(e.clientX, e.clientY, P); x0 = lx = P.x; y0 = ly = P.y; lt = performance.now(); ax = 0; SHOW.grab = e.pointerId; SHOW.vel = 0;
    try { el.setPointerCapture(e.pointerId); } catch (x) {}
    if (e.pointerType === 'mouse') { e.preventDefault(); el.classList.add('grab'); }
  });
  el.addEventListener('pointermove', e => {
    if (SHOW.grab !== e.pointerId) return; lpt(e.clientX, e.clientY, P);
    if (!ax) { const dx = Math.abs(P.x - x0), dy = Math.abs(P.y - y0); if (Math.max(dx, dy) < 6) return; ax = dx >= dy ? 1 : 2; if (ax === 1) { take(); el.classList.add('grab'); pedTurned(); } }
    const now = performance.now(), dt = Math.max(0.008, (now - lt) / 1000);
    if (ax === 1) { const d = (P.x - lx) / Math.max(120, el.clientWidth) * 5.5; SHOW.man = true; SHOW.yaw += d; SHOW.vel = clamp(SHOW.vel * 0.5 + d / dt * 0.5, -14, 14); }
    else if (e.pointerType !== 'mouse') $('menu').scrollTop -= P.y - ly;
    lx = P.x; ly = P.y; lt = now;
  });
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  el.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d && SHOW.v) { e.preventDefault(); take(); SHOW.vel = 0; SHOW.kick += d * Math.PI / 6; pedTurned(); }
    else if (e.key === 'Home' && SHOW.man) { e.preventDefault(); SHOW.man = false; SHOW.vel = SHOW.kick = 0; }
    else if (e.key === 'Enter') { e.preventDefault(); open(); }
  });
}
function pedTurned() { if (UI.turned) return; UI.turned = true; $('mTurn').classList.remove('on'); prefs(true); }       // the hint under the pedestal goes for good once a hero has been turned

/* ---------------- the Heroes view: the showcase is where a hero is chosen (Version 52) ----------------
   The glade of the showcase (SCV, in the view) is drawn on the whole screen behind the menu, with the hero picked standing in it. Over
   it, at the sides, the roster (left) and what the hero does and takes into a match (right: its passive and its three skills, read one
   at a time, the lane, the battle spell, Lock in); in the middle, who it is (top) and its looks over the moves it can be shown in
   (bottom: standing, running, its basic attacks and each skill's motion, with the turntable). A drag on the glade itself (#scGrab,
   behind all of it) goes round the hero and up and down, and let go it keeps going a little; the wheel, or two fingers drawn apart or
   together, come in and go out; a double click or a double tap puts the camera back where it began; the turntable takes the camera
   slowly round by itself until the picture is touched. Whatever is chosen (a hero, a look, a role) stands in the glade at once.
   UI.skSel: the skill read about (0 the passive, 1 to 3 the skills); UI.hTab: which part of the right column is shown ('sk' the
   skills, 'ln' the lane, 'sp' the battle spell: the tabs of the last two wear the icon of the one chosen). */
function heroesOpen() {       // the glade: behind the lobby, and the whole of the Heroes view
  if (UI.state !== 'menu' || UI.mview === 'help') return; const was = SCV.on, lob = UI.mview !== 'heroes';
  if (!was && !scvOpen(UI.hero, UI.skins[UI.hero] | 0)) return;
  scvStage(lob, !was); $('app').classList.add('hv');       // (hv: what the battlefield behind the menu last drew over itself is hidden)
  if (!lob) { $('scHint').classList.add('on'); UI.scKey = null; scaseSync(); }
}
function heroesClose() { $('app').classList.remove('hv'); if (SCV.on) scvOff(); }
function scaseSync() {       // the hero in the glade; its looks and its moves at the foot of the picture; its skills at the right
  const k = UI.hero, d = HEROES[k], sk = UI.skins[k] | 0, key = k + ':' + sk;
  if (SCV.on && (SCV.key !== k || SCV.skin !== sk)) scvSet(k, sk);
  if (UI.scKey !== key) {       // (drawn anew only for another hero or another look, so that a button just pressed keeps the keys)
    UI.scKey = key;
    $('scSkins').innerHTML = SKINS[k].map((q, i) => { const L = heroLook(k, i); return `<button class="chip${q.epic ? ' epic' : ''}" data-k="${i}" aria-pressed="false" aria-label="${esc(q.name)}${q.epic ? ' (epic)' : ''}" title="${esc(q.name)}"><span class="sw" style="background:linear-gradient(135deg,${L.body} 0 50%,${L.trim} 50% 100%)"></span><span class="nm">${esc(q.name)}</span>${q.epic ? '<em>Epic</em>' : ''}</button>`; }).join('');
    $('scMoves').innerHTML = [['idle', 'Stand'], ['run', 'Run'], ['atk', 'Attacks']].map(([m, n]) => `<button class="chip plain" data-m="${m}">${n}</button>`).join('')
      + skOrd(d).map(i => [d.skills[i], i]).map(([q, i]) => `<button class="chip mv" data-m="${i}" style="--c:${skinColor(k, sk, i)}" aria-label="${esc(q.name)}: show it, and read what it does" title="${esc(q.name)}"><span class="ii">${sign(q)}</span><span class="nm">${esc(q.name)}</span></button>`).join('');
    const P = d.passive, row = [P ? { q: P, c: P.c, t: 'Passive', n: 0 } : null].concat(skOrd(d).map(i => ({ q: d.skills[i], c: skinColor(k, sk, i), t: skLab(d, i), n: i + 1 })));
    $('skRow').classList.toggle('s5', row.length > 4);
    $('skRow').innerHTML = row.map(it => it ? `<button class="skb" data-sk="${it.n}" style="--c:${it.c}" aria-pressed="false" aria-label="${it.t}: ${esc(it.q.name)}" title="${esc(it.q.name)}"><span class="ii">${sign(it.q, it.c)}</span><small>${it.t === 'Ultimate' ? 'Ult' : it.t}</small></button>` : '').join('');
  }
  const sel = !d.passive && !UI.skSel ? 1 : UI.skSel | 0;
  document.querySelectorAll('#scSkins .chip').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.k === sk)));
  document.querySelectorAll('#skRow .skb').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.sk === sel)));
  const ck = key + ':' + sel; if (UI.skCard !== ck) { UI.skCard = ck; $('skCard').innerHTML = skillCard(k, sk, sel); $('skCard').scrollTop = 0; }
  msSync(); const tab = UI.hTab === 'ln' || UI.hTab === 'sp' || UI.hTab === 'ms' ? UI.hTab : 'sk'; $('minfo').dataset.tab = tab; document.querySelectorAll('#hTabs .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === tab)));
  scaseMoves();
}
const fmt1 = v => Math.round(v * 10) / 10;
function skillMeta(d, q, sec) {       // a skill's cooldown, cost and reach, from its first level to its last (sec: a second press, which has the first one's cooldown and costs nothing more: only its reach)
  const r = a => Array.isArray(a) ? (fmt1(a[0]) === fmt1(a[a.length - 1]) ? '' + fmt1(a[0]) : fmt1(a[0]) + '–' + fmt1(a[a.length - 1])) : '' + fmt1(a), out = [], c = q.cost;
  if (q.cd != null && !sec) out.push(`<li><b>${r(q.cd)}s</b> cooldown</li>`);
  if (!sec && c != null && (Array.isArray(c) ? c.some(v => v > 0) : c > 0)) out.push(`<li><b>${r(c)}</b> ${d.energy ? 'Focus' : 'mana'}</li>`);
  if (q.range > 0) out.push(`<li><b>${q.range}</b> range</li>`);
  return out.length ? `<ul class="skm">${out.join('')}</ul>` : '';
}
function skillCard(k, sk, i) {       // what one skill is, as the right column shows it: its name, its button, what it costs and what it does (a skill of two forms: both)
  const d = HEROES[k];
  if (!i) { const p = d.passive; return p ? `<div class="skh" style="--c:${p.c}"><span class="ii">${sign(p, p.c)}</span><div><b>${esc(p.name)}</b><small>Passive</small></div></div><p>${esc(p.desc)}</p>` : ''; }
  const s = d.skills[i - 1]; if (!s) return '';
  return skillParts(d, s, i - 1).map(([q, lab, f, sec]) => { const c = f ? q.c : skinColor(k, sk, i - 1); return `<div class="skh${f ? ' alt' : ''}" style="--c:${c}"><span class="ii">${sign(q, c)}</span><div><b>${esc(q.name)}</b><small>${lab}</small></div></div>${skillMeta(d, q, sec)}<p>${esc(typeof q.desc === 'function' ? q.desc(1) : q.desc)}</p>`; }).join('');
}
function scaseMoves() {       // which move is lit, and whether the turntable is on
  UI.scM = SCV.mode; const m = String(SCV.mode);
  document.querySelectorAll('#scMoves .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
  $('scSpin').setAttribute('aria-pressed', String(SCV.auto));
}
function scaseFrame() {       // each frame the glade is up: which move is lit, and where the hero is to stand (between the columns, under its name, over its looks and moves; in the lobby, where its pedestal stood)
  if (UI.mview !== 'heroes') { const a = lrect($('app')), s = lrect($('show')); SCV.reg = { x0: s.left - a.left, x1: s.right - a.left, y0: s.top - a.top, y1: s.bottom - a.top }; return; }
  if (UI.scM !== SCV.mode) scaseMoves();
  const a = lrect($('app')), s = lrect($('mscene')), b = lrect($('scBar')), h = lrect($('dhead'));
  SCV.reg = { x0: s.left - a.left, x1: s.right - a.left, y0: (s.right - s.left < 520 ? Math.max(s.top, (h.top + h.bottom) / 2) : s.top) - a.top, y1: b.top - a.top };       // (where there is room beside the name, the hero reaches up past it)
  const nw = s.right - s.left < 480; if (UI.scNarrow !== nw) { UI.scNarrow = nw; $('scBar').classList.toggle('narrow', nw); }       // (the looks and the moves made to fit a narrow glade)
}
function scaseKey(e) {       // Escape goes back to the lobby; the arrows go round the hero and up and down, + and - come in and go out, Home puts the camera back (not while a word is typed in the search)
  const k = e.key, B = SCV; if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
  if (k === 'Escape') { snd('ui'); menuView('play'); $('tabHeroes').focus({ preventScroll: true }); return; }
  let hit = true;
  if (k === 'ArrowLeft') B.gy -= 0.35; else if (k === 'ArrowRight') B.gy += 0.35; else if (k === 'ArrowUp') B.gp += 0.12; else if (k === 'ArrowDown') B.gp -= 0.12;
  else if (k === '+' || k === '=') { B.gd *= 0.85; B.home = false; } else if (k === '-' || k === '_') { B.gd /= 0.85; B.home = false; } else if (k === 'Home') scvHome(); else hit = false;
  if (hit) { e.preventDefault(); B.trT = 0; if (k !== 'Home') { B.auto = false; B.vy = 0; scaseMoves(); } $('scHint').classList.remove('on'); }
}
function scaseBind() {
  const g = $('scGrab'), pts = new Map(), P = { x: 0, y: 0 }; let pinch = 0, lt = 0, t0 = 0, x0 = 0, y0 = 0, tapT = 0, moved = false;
  const span = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const touched = () => { SCV.auto = false; SCV.vy = 0; SCV.trT = 0; scaseMoves(); $('scHint').classList.remove('on'); };
  g.addEventListener('pointerdown', e => {
    if (e.button > 0 || !SCV.on) return; e.preventDefault(); lpt(e.clientX, e.clientY, P); pts.set(e.pointerId, { x: P.x, y: P.y });
    try { g.setPointerCapture(e.pointerId); } catch (x) {}
    lt = performance.now(); t0 = e.timeStamp; if (pts.size === 1) { x0 = P.x; y0 = P.y; moved = false; } else { pinch = span(); moved = true; }
    g.classList.add('grab'); touched();
  });
  g.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; lpt(e.clientX, e.clientY, P); const dx = P.x - p.x, dy = P.y - p.y; p.x = P.x; p.y = P.y;
    if (Math.hypot(P.x - x0, P.y - y0) > 6) moved = true;
    if (pts.size >= 2) { const s = span(); if (pinch > 0 && s > 0) { SCV.gd = clamp(SCV.gd * pinch / s, SCV_D[0], SCV_D[1]); SCV.home = false; } pinch = s; return; }
    const H = Math.max(240, LAND.h || V.vh), now = performance.now(), dt = Math.max(0.008, (now - lt) / 1000), a = -dx / H * TAU * 0.7; lt = now;
    SCV.gy += a; SCV.gp = clamp(SCV.gp + dy / H * TAU * 0.35, SCV_P[0], SCV_P[1]); SCV.vy = clamp(SCV.vy * 0.5 + a / dt * 0.5, -8, 8);
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return; if (pts.size < 2) pinch = 0; if (pts.size) return;
    g.classList.remove('grab'); const now = performance.now(); if (e.type === 'pointercancel' || now - lt > 80) SCV.vy = 0;
    if (!moved && e.timeStamp - t0 < 320 && e.pointerType !== 'mouse') { if (e.timeStamp - tapT < 400) { scvHome(); tapT = 0; } else tapT = e.timeStamp; }       // (a double tap, as a mouse's double click: timed by when the fingers came and went, not by when the page got round to them)
  };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  g.addEventListener('dblclick', () => scvHome());
  g.addEventListener('wheel', e => { e.preventDefault(); SCV.gd = clamp(SCV.gd * Math.exp(clamp(e.deltaY, -120, 120) * 0.0012), SCV_D[0], SCV_D[1]); SCV.home = false; touched(); }, { passive: false });
  $('mTurn').insertAdjacentHTML('afterbegin', icon('turn')); $('scSpin').insertAdjacentHTML('afterbegin', icon('spin'));
  $('stShow').insertAdjacentHTML('afterbegin', icon('cine')); $('stShow').addEventListener('click', cineToggle);
  $('stZin').innerHTML = icon('plus'); $('stZout').innerHTML = icon('minus'); cineShow();
  for (const [id, f] of [['stZin', 1 / 1.25], ['stZout', 1.25]]) $(id).addEventListener('click', () => { if (!CINE.on) return; cineZoom(f); snd('ui'); });       // the showcase camera nearer, or further off
  $('scSpin').addEventListener('click', () => { SCV.auto = !SCV.auto; SCV.vy = 0; snd('ui'); scaseMoves(); });
  $('scMoves').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const m = b.dataset.m, n = /^\d$/.test(m); if (n) { UI.skSel = +m + 1; UI.hTab = 'sk'; } scvPlay(n ? +m : m); snd('ui'); scaseSync(); });       // a skill shown is a skill read about
  $('scSkins').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.skins[UI.hero] = +b.dataset.k; snd('ui'); const im = document.querySelector(`.hc[data-h="${UI.hero}"] img`); if (im) im.src = portrait(UI.hero, UI.skins[UI.hero]); syncMenu(); });
  $('skRow').addEventListener('click', e => { const b = e.target.closest('.skb'); if (!b) return; const i = +b.dataset.sk; UI.skSel = i; if (i > 0) scvPlay(i - 1); snd('ui'); scaseSync(); });       // a skill read about is a skill shown (the passive has no motion of its own)
  $('hTabs').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.hTab = b.dataset.t; snd('ui'); scaseSync(); });
}
/* ---------------- Brawl: the sheet a brawl is begun from ----------------
   UI.bw is the hand a player has been dealt: three heroes drawn at random, which of them is taken, and whether the one reroll (of
   all three) is still to be had. A hand is kept until a brawl has been begun with it, so shutting the sheet and opening it again
   deals nothing new. The same hand is what a player chooses from at a table with friends that is set to Brawl (the lobby). */
function brawlDraw(not) { const pool = HERO_KEYS.filter(k => !not.includes(k)), out = []; while (out.length < 3 && pool.length) out.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]); return out; }
function brawlHand() { const B = UI.bw; return B && B.offer.length === 3 && B.offer.every(k => HEROES[k]) ? B : (UI.bw = { offer: brawlDraw([]), rolls: 1, pick: 0 }); }
function brawlRoll() { const B = brawlHand(); if (B.rolls <= 0) return false; B.rolls--; B.offer = brawlDraw(B.offer); B.pick = 0; return true; }
function brawlOpen() { auInit(); snd('ui'); brawlRender(); $('brawl').hidden = false; document.querySelectorAll('#brawl .x').forEach(b => b.innerHTML = icon('x')); }
function brawlRender() {
  const B = brawlHand();
  $('bwCards').innerHTML = B.offer.map((k, i) => { const d = HEROES[k]; return `<button class="bwc" data-i="${i}" aria-pressed="${i === B.pick}"><img src="${portrait(k, UI.skins[k] | 0)}" alt=""><b>${esc(d.name)}</b><span>${esc(d.roles ? d.roles.map(r => r.as || r.cls).join(' / ') : d.cls)}</span></button>`; }).join('');
  const r = $('bwRoll'); r.disabled = B.rolls <= 0; r.innerHTML = icon('dice') + (B.rolls > 0 ? 'Reroll all three' : 'No reroll left');
  $('bwLv').innerHTML = DIFFS.map((q, i) => `<button class="chip plain" data-d="${i}" aria-pressed="${i === UI.diff}">${q.name}</button>`).join('');
}
function startBrawl() {
  const B = brawlHand(), k = B.offer[B.pick] || B.offer[0]; UI.bw = null; UI.mode = 'brawl';
  newGame({ seed: (Math.random() * 1e9) | 0, fx: true, diff: UI.diff, mode: 'brawl', rec: true, player: { hero: k, spell: UI.spell, skin: UI.skins[k] | 0, role: roleIx(k) } });
  enterPlay(); UI.hints.lv = 1;       // (the first line says it: the points to spend)
  loadShow('Brawl', 'One lane · five a side · ' + DIFFS[G.diff].name + ' bots', () => { banner('Brawl', 'One lane · everyone at level 4 · minions march in 10 seconds', '#f2c14e'); annSay('welcome', true); hint(BRAWL_HINT, 14); snd('horn'); });
}
const BRAWL_HINT = 'Buy now, and spend your four skill points (the gold +): the shop is open only inside this circle. Step out and the base shuts behind you. No recall. You shop again each time you fall.';
function brawlBind() {
  $('btnBrawl').addEventListener('click', brawlOpen);
  $('bwCards').addEventListener('click', e => { const b = e.target.closest('.bwc'); if (!b) return; brawlHand().pick = +b.dataset.i; snd('ui'); brawlRender(); });
  $('bwRoll').addEventListener('click', () => { if (brawlRoll()) { snd('ui'); brawlRender(); } else snd('deny'); });
  $('bwLv').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.diff = +b.dataset.d; snd('ui'); syncMenu(); brawlRender(); });
  $('bwGo').addEventListener('click', () => { auInit(); $('brawl').hidden = true; startBrawl(); });
  $('bwFriend').addEventListener('click', () => { $('brawl').hidden = true; netOpen(); });
}
/* ---------------- Wave Defense: the sheet it is begun from, and what a match of it shows ----------------
   The hero, its look and its battle spell are the ones chosen on the menu (Execute has no hero to strike there: Retribution is
   brought in its place). What the sheet chooses: the lane the player holds (UI.dfnLane: 'top', 'mid' or 'carry', the bottom one;
   until one is chosen, the one nearest the hero's own place), and how strong the waves are (UI.diff: the level is the waves' here,
   and the bots at the player's side are Normal whatever it is).
   A match of it has its own top row (#app.dfn): the two great figures are the wave and how many foes it has left; under the clock
   (#wave) the wave by name, and how many are left or how long until the next; where the enemy's portraits would be, the three
   lanes (.tl, UI.tls): how many of each one's walls stand, and how many foes are in it. */
const DFN_LANES = { top: { name: 'Top lane', ic: 'lnExp', c: '#8fd0ff' }, mid: { name: 'Mid lane', ic: 'lnMid', c: '#c9a4ff' }, carry: { name: 'Bottom lane', ic: 'lnGold', c: '#f2c14e' } };
const DFN_TIPS = ['A foe is worth most to whoever slays it, but everyone near has a share: nobody loses by helping.', 'Rams and Reedskitters go for the walls and nothing else. Slay them first.', 'Between waves you mend where you stand. Buy then: the shop is open wherever you are.', 'A wave that is not slain in time does not hold the next one up.', 'The lanes at the top of the screen show where the foes are. A lane with none can spare its hero for a moment.', 'The camps of the jungle pay half as much again here, and your allies are paid a share. Farm between waves.', 'A Gildback in a river pit is worth gold to all three of you. It shows ringed on the map.', 'A fallen hero names its great skill as it begins one. Step out of the marks on the ground.', 'A Blightpod bursts where it dies. Slay it from afar, or step back as it falls.', 'A Hexcaller mends the foes about it and calls up crawlers. Slay it first.', 'The Hollow Wraith strikes from a distance and chills whoever it strikes. Do not chase it into the others.', 'Crawlers come out of the tall grass beside the lanes as well as out of the rifts. Look behind you.'];
const dfnLane = () => (DFN_LANES[UI.dfnLane] ? UI.dfnLane : wdPlace(laneOf(UI.hero)));
const dfnSpell = () => (UI.spell === 'execute' ? 'retribution' : UI.spell);
function dfnOpen() { auInit(); snd('ui'); dfnRender(); $('dfn').hidden = false; document.querySelectorAll('#dfn .x').forEach(b => b.innerHTML = icon('x')); }
function dfnRender() {
  const d = HEROES[UI.hero], ln = dfnLane(), sp = dfnSpell();
  $('dfnYou').innerHTML = `<img src="${portrait(UI.hero, UI.skins[UI.hero] | 0)}" alt=""><div><b>${esc(d.name)}</b><span>${esc(d.roles ? d.roles[roleIx(UI.hero)].as || d.roles[roleIx(UI.hero)].cls : d.cls)} · ${esc(SPELLS[sp].name)}${sp !== UI.spell ? ' (nobody to Execute here)' : ''} · chosen on the menu</span></div>`;
  $('dfnLanes').innerHTML = WD.places.map(k => `<button class="chip" data-ln="${k}" aria-pressed="${k === ln}"><span class="ii">${sign(DFN_LANES[k], DFN_LANES[k].c)}</span><span class="nm">${DFN_LANES[k].name}</span></button>`).join('');
  $('dfnLv').innerHTML = DIFFS.map((q, i) => `<button class="chip plain" data-d="${i}" aria-pressed="${i === UI.diff}">${q.name}</button>`).join('');
}
function startDefense() {
  UI.mode = 'defense';
  newGame({ seed: (Math.random() * 1e9) | 0, fx: true, diff: UI.diff, mode: 'defense', rec: true, player: { hero: UI.hero, spell: dfnSpell(), skin: UI.skins[UI.hero] | 0, role: roleIx(UI.hero), pos: dfnLane() } });
  enterPlay(); const me = G.player, L = DFN_LANES[me.pos];
  loadShow('Wave Defense', `Three lanes · ${G.wd.of} waves · ${DIFFS[G.diff].name}`, () => {
    banner('Hold the line', `${L.name} · the first wave comes in ${Math.ceil(G.wd.t)} seconds`, '#f2c14e'); annSay('welcome', true);
    hint(`You hold the ${L.name.toLowerCase()}. Stand by your outer turret and slay what comes out of the rift; a bot holds each of the other two. Learn a skill with the gold +.`, 12);
    snd('horn');
  });
}
function dfnBind() {
  $('btnDefense').addEventListener('click', dfnOpen);
  $('dfnLanes').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.dfnLane = b.dataset.ln; snd('ui'); dfnRender(); });
  $('dfnLv').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.diff = +b.dataset.d; snd('ui'); syncMenu(); dfnRender(); });
  $('dfnGo').addEventListener('click', () => { auInit(); $('dfn').hidden = true; startDefense(); });
  $('dfnFriend').addEventListener('click', () => { $('dfn').hidden = true; netOpen(); });
}
function dfnTiles() { return WD.places.map((k, i) => `<div class="tl" data-l="${i}" title="${DFN_LANES[k].name}" role="img" aria-label="${DFN_LANES[k].name}">${sign(DFN_LANES[k], DFN_LANES[k].c)}<b></b><i><u></u><u></u><u></u></i></div>`).join(''); }       // the three lanes, where the enemy's portraits would be
function dfnLoad(L, i0) { return L.map((h, i) => `<div class="ldc ldfoe" data-i="${i0 + i}" style="--i:${i0 + i}"><span class="ldp"><img src="${portrait(h.key, h.skin)}" alt=""><span class="ldn"><b>${esc(HEROES[h.key].name)}</b><span class="ldw">Fallen</span></span></span><span class="ldsp"><span class="ii">${icon('skull', '#d9a0ff')}</span><em>${esc(WD_FALLEN[h.key].n)}</em></span></div>`).join(''); }       // on the sheet a match begins under, where the enemy's cards would be: the heroes that have fallen, and the great skill of each
function dfnHud() {       // the top row, each frame (played or watched): false in any other kind of match
  const S = G.wd, el = $('wave'); if (UI.last.wvOn !== !!S) { UI.last.wvOn = !!S; el.hidden = !S; } if (!S) return false;
  const rest = S.phase === 'rest', nx = Math.min(S.of, rest ? S.n + 1 : S.n), w = WD_WAVES[nx - 1], id = nx * 2 + (rest ? 1 : 0);
  setTxt('scA', nx); setTxt('scE', rest ? 0 : S.left);
  if (UI.last.wvId !== id) { UI.last.wvId = id; el.className = (rest ? 'rest' : '') + (w.boss ? ' boss' : ''); el.innerHTML = `<b>Wave ${nx} / ${S.of}</b><em>${esc(w.name)}</em><span id="waveT"></span>`; delete UI.last.waveT; }
  setTxt('waveT', rest ? 'in ' + Math.max(0, Math.ceil(S.t)) + 's' : S.left + ' left');
  if (UI.tls) {
    const n = [S.q[0].length, S.q[1].length, S.q[2].length], wl = [0, 0, 0], gr = [0, 0, 0];       // (gr: a great one is in the lane, or about to come out into it: 2 a beast, 1 a fallen hero)
    for (let i = 0; i < 3; i++) for (const k of S.q[i]) { const g = WD_FOES[k].boss ? 2 : k === 'fallen' ? 1 : 0; if (g > gr[i]) gr[i] = g; }
    for (const u of G.units) if (u.fk && !u.dead) { const li = LANE_NAMES.indexOf(u.lane); if (li >= 0) { n[li]++; const g = u.boss ? 2 : u.fk === 'fallen' ? 1 : 0; if (g > gr[li]) gr[li] = g; } }
    for (const t of G.turrets) if (t.team === BLUE && !t.dead) { const li = LANE_NAMES.indexOf(t.lane); if (li >= 0) wl[li]++; }
    for (const p of UI.tls) {
      const i = p.i; if (p.n !== n[i]) { p.n = n[i]; p.el.children[1].textContent = n[i] || ''; p.el.classList.toggle('hot', n[i] > 0); }
      if (p.g !== gr[i]) { p.g = gr[i]; p.el.classList.toggle('great', gr[i] > 0); }
      if (p.w !== wl[i]) { p.w = wl[i]; const us = p.el.lastChild.children; for (let k = 0; k < us.length; k++) us[k].classList.toggle('x', k >= wl[i]); p.el.classList.toggle('gone', !wl[i]); }
      if (p.n !== p.sn || p.w !== p.sw || p.g !== p.sg) { p.sn = p.n; p.sw = p.w; p.sg = p.g; const tx = `${DFN_LANES[WD.places[i]].name}: ${p.w} ${p.w === 1 ? 'turret' : 'turrets'} standing, ${p.n} ${p.n === 1 ? 'foe' : 'foes'}${p.g > 1 ? ', a great beast among them' : p.g ? ', a fallen hero among them' : ''}`; p.el.title = tx; p.el.setAttribute('aria-label', tx); }
    }
  }
  return true;
}
const LANE_CAP = { top: 'the top lane', mid: 'the middle lane', bot: 'the bottom lane' }, LANE_ADJ = { top: 'top', mid: 'middle', bot: 'bottom' };
function gildEv(e) {       // Gildbacks and their wards in the ordinary game, told as they happen (played or watched): true when the event was one of these
  if (e.t !== 'gildUp' && e.t !== 'gild' && e.t !== 'wardDown') return false;
  const me = UI.state === 'watch' ? null : G.player, T0 = me ? me.team : BLUE, exp = e.side === 'exp', at = exp ? 'the EXP lane' : 'the Gold lane', cls = e.team === T0 ? 'a' : 'e', who = me && e.id === me.id ? 'You' : e.by, gold = '#ffd23f';
  if (e.t === 'gildUp') feedLine(`<span style="color:${gold}">A Gildback is up in the pit by ${at}</span>`, 3600);
  else if (e.t === 'gild') { const pay = `+${e.gold} gold` + (e.xp ? ` · +${e.xp} EXP` : ''); if (me && e.id === me.id) banner('Gildback slain', `${pay} · a ward keeps watch`, gold); feedLine(`<span class="${cls}">${esc(who)}</span>${icon('sword')}<span style="color:${gold}">Gildback by ${at}</span>${icon('gildward', gold)}`); }
  else { feedLine(`<span class="${e.team === T0 ? 'e' : 'a'}">${esc(who)}</span>${icon('sword')}<span class="${cls}">Gilded Ward by ${at}</span>`); if (me && e.id === me.id) { banner('Ward broken', 'They no longer see the pit by ' + at, '#46b4ff'); snd('kill'); } }
  return true;
}
function dfnEv(e) {       // an event of a match of Wave Defense, as its banners tell it (played or watched): true when it was one of the mode's own
  if (e.t === 'wave') {
    if (e.boss) { const at = e.at && e.at.length && e.at.length < 3 ? (e.at.length === 1 ? LANE_CAP[e.at[0]] : `the ${e.at.map(l => LANE_ADJ[l]).join(' and ')} lanes`) : '';       // (at: the lanes a great one comes down)
      banner(e.name, `Wave ${e.n} of ${e.of}${e.n === e.of ? ' · the last' : ''} · ${at ? 'down ' + at : 'a great beast leads it'}`, '#ff5d7a'); snd('roar'); annSay(e.n === e.of ? 'march_them' : e.name === 'Riverback' ? 'river_spawn' : ''); }
    else { banner(`Wave ${e.n} · ${e.name}`, e.lane ? 'The main thrust comes down ' + LANE_CAP[e.lane] : e.size + ' foes, through all three rifts', '#f2c14e'); snd('horn'); }
    return true;
  }
  if (e.t === 'fallen') { const h = G.heroes.find(q => q.id === e.id); banner(e.name, `${e.say} · down ${LANE_CAP[e.lane]}`, '#d65cff', h); snd('dark'); return true; }
  if (e.t === 'fallenDown') { const me = G.player; banner(e.name + ' is slain', e.by ? 'by ' + (me && e.by === me.name ? 'you' : e.by) + ' · everyone is paid' : 'by the walls · everyone is paid', '#5fe08a'); snd('kill'); return true; }
  if (e.t === 'hoard') { const me = G.player, mine = me && e.id === me.id; if (mine) banner('Gildback slain', `${e.gold} gold for each of you`, '#ffd23f'); feedLine(`<span class="a">${mine ? 'You' : esc(e.by)}</span>${icon('sword')}<span style="color:#ffd23f">Gildback · ${e.gold} gold each</span>`); return true; }
  if (e.t === 'lurk') { const me = G.player; if (me && WD.places.indexOf(me.pos) === LANE_NAMES.indexOf(e.lane)) banner('Something is behind you', 'Crawlers come out of the grass beside your lane', '#ff8a5a'); else feedLine(`<span class="e">Crawlers out of the grass by ${LANE_CAP[e.lane]}</span>`); return true; }
  if (e.t === 'waveClear') { if (e.n < e.of) { banner(`Wave ${e.n} cleared`, `${e.gold} gold each · the walls mend`, '#5fe08a'); snd('level'); } return true; }
  if (e.t === 'waveLate') { banner('They keep coming', `Wave ${e.n} still stands, and the next is here`, '#ff5d5d'); snd('dark'); return true; }
  if (e.t === 'bossDown') { const me = G.player; banner(e.name.replace(/^The /, '') + ' slain', e.by ? 'by ' + (me && e.by === me.name ? 'you' : e.by) : 'by the walls', '#5fe08a'); snd('kill'); annSay(e.name === 'Riverback' ? 'river_us' : e.name === 'The Shardlord' ? 'lord_us' : ''); return true; }
  return false;
}
const slainBy = e => e.by === 'turret' ? 'Turret' : e.by === 'minion' ? 'Minions' : e.by === 'monster' ? 'Creeps' : G.wd && e.by && e.by !== 'crystal' ? e.by : 'Crystal';       // what slew a hero, where it was no hero (in Wave Defense: the foe, by its name)
const dfnScore = h => (h.stats.dmgFoe || 0) / 2500 + h.stats.cs * 0.12 - h.deaths * 1.5 + h.stats.heal / 4000 + h.stats.taken / 6000;       // who did most for the defence
function dfnBoard(full) {       // the scoreboard of a match of Wave Defense: one side, and what each has slain
  const S = G.wd, hs = G.heroes.filter(h => h.team === BLUE).sort((p, q) => WD.places.indexOf(p.pos) - WD.places.indexOf(q.pos)), n = full ? 9 : 7; let mvp = null;
  if (full && G.winner >= 0) for (const h of hs) if (!mvp || dfnScore(h) > dfnScore(mvp)) mvp = h;
  const row = h => { const L = DFN_LANES[h.pos]; return `<tr class="a${h === G.player ? ' me' : ''}"><td><div class="who"><img src="${portrait(h.key, h.skin)}" alt="">${L ? `<i class="ln" title="${L.name}" role="img" aria-label="${L.name}">${sign(L, L.c)}</i>` : ''}${h === G.player ? 'You' : esc(h.name)}${h === mvp ? '<span class="tag">MVP</span>' : ''}</div></td><td class="sp">${spellCell(h, full)}</td><td>${h.level}</td><td>${h.stats.cs}</td><td>${h.deaths}</td><td>${(h.goldEarned / 1000).toFixed(1)}k</td>${full ? `<td>${Math.round((h.stats.dmgFoe || 0) / 100) / 10}k</td><td>${Math.round(h.stats.taken / 100) / 10}k</td>` : ''}<td><span class="mini">${h.items.map(k => `<span class="ii">${sign(ITEMS[k], ITEMS[k].c)}</span>`).join('')}</span></td></tr>`; };
  return `<table class="tbl"><tr><th>Hero</th><th class="sp">Spell</th><th>Lvl</th><th>Slain</th><th>Deaths</th><th>Gold</th>${full ? '<th>Damage<br>dealt</th><th>Dmg<br>taken</th>' : ''}<th>Items</th></tr><tr class="sep"><td colspan="${n}" style="color:var(--ally)">${G.player ? 'Your team' : 'The defenders'} · ${S.cleared} of ${S.of} waves cleared · ${S.slain} foes slain</td></tr>${hs.map(row).join('')}</table>`;
}
function buildMenu() {
  $('roster').innerHTML = HERO_KEYS.map(k => { const d = HEROES[k]; return `<button class="hc" data-h="${k}" aria-pressed="false"><img src="${portrait(k, UI.skins[k])}" alt=""><i class="hl"></i><b${d.name.length > 7 ? ' class="long"' : d.name.length > 5 ? ' class="l6"' : ''}>${d.name}</b><small${d.cls2 ? ' class="dual"' : ''}>${d.cls2 ? d.cls + ' / ' + d.cls2 : d.cls}</small></button>`; }).join('');
  $('roster').addEventListener('click', e => { const b = e.target.closest('.hc'); if (!b) return; heroSet(b.dataset.h); snd('ui'); syncMenu(); });
  $('lanes').innerHTML = POS_KEYS.map(k => `<button class="chip" data-ln="${k}" aria-pressed="false"><span class="ii">${sign(LANES[k], LANES[k].c)}</span><span class="nm">${LANES[k].name}</span></button>`).join('');
  $('lanes').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; laneSet(b.dataset.ln); snd('ui'); syncMenu(); });
  $('spells').innerHTML = Object.keys(SPELLS).map(k => `<button class="chip" data-s="${k}" aria-pressed="false" title="${SPELLS[k].name}"><span class="ii">${sign(SPELLS[k], SPELLS[k].c)}</span><span class="nm">${SPELLS[k].name}</span></button>`).join('');
  $('spells').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.spell = b.dataset.s; snd('ui'); syncMenu(); });
  $('diffs').innerHTML = DIFFS.map((d, i) => `<button class="chip plain" data-d="${i}" aria-pressed="false">${d.name}</button>`).join('');
  $('diffs').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.diff = +b.dataset.d; snd('ui'); syncMenu(); });
  $('skins').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.skins[UI.hero] = +b.dataset.k; snd('ui'); const im = document.querySelector(`.hc[data-h="${UI.hero}"] img`); if (im) im.src = portrait(UI.hero, UI.skins[UI.hero]); syncMenu(); });
  $('dhead').addEventListener('click', e => { if (e.target.closest('[data-ms]')) { UI.hTab = UI.hTab === 'ms' ? 'sk' : 'ms'; snd('ui'); scaseSync(); return; } const b = e.target.closest('[data-r]'); if (!b) return; roleSet(+b.dataset.r); snd('ui'); syncMenu(); });
  $('btnStart').addEventListener('click', () => { auInit(); startMatch(); }); brawlBind(); dfnBind();
  $('btnWatch').addEventListener('click', () => { auInit(); snd('ui'); openReps(); });
  $('btnWatchBots').addEventListener('click', () => { auInit(); $('reps').hidden = true; startWatch('std'); }); $('btnWatchBrawl').addEventListener('click', () => { auInit(); $('reps').hidden = true; startWatch('brawl'); });
  $('btnRep').addEventListener('click', () => { if (UI.lastRep) startPlayback(UI.lastRep); });
  $('repList').addEventListener('click', e => {
    const w = e.target.closest('[data-w]'), x = e.target.closest('[data-x]');
    if (w) { const q = REPS.list.find(r => r.id === +w.dataset.w); if (q && simPlays(q.sim, q.def)) { auInit(); startPlayback(q); } return; }
    if (x) { if (x.classList.contains('arm')) { repsDel(+x.dataset.x); snd('ui'); } else { for (const o of document.querySelectorAll('#repList .del.arm')) { o.classList.remove('arm'); o.innerHTML = icon('x'); } x.classList.add('arm'); x.textContent = 'Delete?'; } }       // (the page cannot ask "are you sure": the button asks, and a second press answers)
  });
  $('btnHow').addEventListener('click', () => { snd('ui'); menuView(UI.mview === 'help' ? 'play' : 'help'); });
  $('tabPlay').addEventListener('click', () => { snd('ui'); menuView('play'); }); $('tabHeroes').addEventListener('click', () => { snd('ui'); menuView('heroes'); });
  $('heroPrev').addEventListener('click', () => heroStep(-1)); $('heroNext').addEventListener('click', () => heroStep(1));
  showcaseGrip($('show')); scaseBind();
  $('btnLock').addEventListener('click', () => { snd('ui'); menuView('play'); });
  $('mLoad').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; if (b.dataset.pick) UI.hTab = b.dataset.pick; snd('ui'); menuView('heroes'); });       // the lane and the spell lead to where each is chosen
  $('btnNews').addEventListener('click', () => { snd('ui'); newsOpen(false); });
  $('news').addEventListener('click', e => {       // a press beside the sheet, on its cross or on Close shuts it; anything else in it leads to what it is about
    const b = e.target.closest('[data-h], [data-go], [data-nx]'); if (!b) return; const D = b.dataset; newsClose(!!(D.h || D.go));
    if (D.go === 'brawl') brawlOpen(); else if (D.go === 'defense') dfnOpen(); else if (D.go === 'online') netOpen(); else if (D.go === 'watch') openReps();
    else { snd('ui'); if (D.h) { if (b.matches('.btn.go') && newsMajor()[0].ms) UI.hTab = 'ms'; else heroSet(D.h); UI.hfil = 'All'; UI.hfind = ''; $('hcFind').value = ''; syncMenu(); menuView('heroes'); } }
  });
  $('hcFil').innerHTML = HERO_CLASSES.map(c => `<button class="chip plain" data-c="${c}" aria-pressed="false">${c}</button>`).join('');
  $('hcFil').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.hfil = b.dataset.c; snd('ui'); syncMenu(); });
  $('hcFind').addEventListener('input', e => { UI.hfind = e.target.value.trim().toLowerCase(); syncMenu(); });
  menuView(UI.mview);
  syncMenu();
}
/* The five places of a side, as the menu and the table offer them (in the order of POS_KEYS). where: the ground it is played on;
   best: the classes made for it; does: what whoever takes it is there to do. */
const LANES = {
  top: { name: 'EXP Lane', ic: 'lnExp', c: '#8fd0ff', where: 'the top lane', best: 'Fighters', does: 'The top lane, on your own. Hold it and outgrow whoever stands against you.' },
  jungle: { name: 'Jungle', ic: 'lnJungle', c: '#8fe07a', where: 'your jungle', best: 'Assassins', does: 'No lane of your own: the creep camps between the lanes are yours. Clear them, then turn up where a fight can be won.' },
  mid: { name: 'Mid Lane', ic: 'lnMid', c: '#c9a4ff', where: 'the middle lane', best: 'Mages', does: 'The middle lane, on your own: the shortest road to either side of the map.' },
  carry: { name: 'Gold Lane', ic: 'lnGold', c: '#f2c14e', where: 'the bottom lane', best: 'Marksmen', does: 'The bottom lane, with the roamer beside you. Farm it, and carry the fights that come later.' },
  roam: { name: 'Roam', ic: 'lnRoam', c: '#ffb38a', where: 'the bottom lane', best: 'Tanks and Supports', does: 'Start in the bottom lane beside the gold laner, then go wherever your side needs a shield or someone to start the fight.' },
};
const roleIx = k => { const rs = HEROES[k].roles; return rs ? Math.min(rs.length - 1, UI.roles[k] | 0) : 0; };       // the role a hero is set to be played in (0 for a hero with one)
/* The lane a hero is set to be played in. Every hero has one it is made for (a hero of two roles, one for each role); the player may
   put it in any other, and that is remembered hero by hero (UI.lanes). The bots of the player's side take the lanes left over. */
const laneOwn = k => { const d = HEROES[k]; return d.roles ? d.roles[roleIx(k)].pos : d.pos; };
const laneOf = k => POS_KEYS.includes(UI.lanes[k]) ? UI.lanes[k] : laneOwn(k);
const spellFor = (k, ln) => ln === 'jungle' ? 'retribution' : HEROES[k].spell !== 'retribution' ? HEROES[k].spell : 'execute';       // the jungle and Retribution go together
function heroSet(k) { if (!HEROES[k]) return; UI.hero = k; UI.spell = spellFor(k, laneOf(k)); UI.spellWas = null; }
function laneSet(ln) {
  if (!POS_KEYS.includes(ln)) return; const k = UI.hero, was = laneOf(k), rs = HEROES[k].roles;
  if (rs) { const i = rs.findIndex(r => r.pos === ln); if (i >= 0) UI.roles[k] = i; }       // a lane that one of its roles is made for: that role comes with it
  if (ln === laneOwn(k)) delete UI.lanes[k]; else UI.lanes[k] = ln;
  if (ln === 'jungle') { if (UI.spell !== 'retribution') { UI.spellWas = UI.spell; UI.spell = 'retribution'; } }
  else if (was === 'jungle' && UI.spell === 'retribution') UI.spell = UI.spellWas && UI.spellWas !== 'retribution' ? UI.spellWas : spellFor(k, ln);
}
function roleSet(i) { const k = UI.hero, was = laneOf(k); UI.roles[k] = i; delete UI.lanes[k]; if (laneOf(k) !== was) { const ln = laneOf(k); if (ln === 'jungle') UI.spell = 'retribution'; else if (was === 'jungle' && UI.spell === 'retribution') UI.spell = spellFor(k, ln); } }       // a role brings its own lane
function laneNote(k) {       // what the menu says under the lanes
  const ln = laneOf(k), own = laneOwn(k), L = LANES[ln], d = HEROES[k];
  return L.does + (ln !== own ? ` ${d.name} is made for the ${LANES[own].name}; your side's bots take the four places you leave.` : ' Your side\'s bots take the other four places.')
    + (ln === 'jungle' ? (UI.spell === 'retribution' ? ' Retribution is set as your battle spell.' : ' Without Retribution the camps hit harder and fall slower.') : '');
}
function syncMenu() {
  const d = HEROES[UI.hero];
  document.querySelectorAll('.hc').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.h === UI.hero)));
  document.querySelectorAll('#spells .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === UI.spell)));
  document.querySelectorAll('.hc .hl').forEach(el => { const ln = laneOwn(el.parentElement.dataset.h); if (el.dataset.ln !== ln) { el.dataset.ln = ln; el.innerHTML = sign(LANES[ln], LANES[ln].c); el.title = 'Made for the ' + LANES[ln].name; } });       // on every card, the lane that hero is made for
  { const ln = laneOf(UI.hero), own = laneOwn(UI.hero); document.querySelectorAll('#lanes .chip').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.ln === ln)); b.classList.toggle('own', b.dataset.ln === own); b.setAttribute('aria-label', LANES[b.dataset.ln].name + (b.dataset.ln === own ? ' (made for ' + d.name + ')' : '')); }); $('laneDesc').textContent = laneNote(UI.hero); }
  document.querySelectorAll('#diffs .chip').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.d === UI.diff)));
  $('spellDesc').innerHTML = `<b>${SPELLS[UI.spell].name}</b> · ${esc(SPELLS[UI.spell].desc)} ${SPELLS[UI.spell].cd}s cooldown.`;
  const R4 = ['Durability', 'Offense', 'Control', 'Mobility'];
  const sk = UI.skins[UI.hero] | 0;
  showcaseSet(UI.hero, sk); $('mTurn').classList.toggle('on', !UI.turned);
  { let n = 0; document.querySelectorAll('.hc').forEach(b => { const on = heroShown(b.dataset.h); b.hidden = !on; if (on) n++; }); $('hcNone').hidden = n > 0; document.querySelectorAll('#hcFil .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === UI.hfil))); }       // the roster, as narrowed
  $('mMe').innerHTML = UI.nick ? `Playing as <b>${esc(UI.nick)}</b>` : '';
  $('skins').innerHTML = SKINS[UI.hero].map((s, i) => { const L = heroLook(UI.hero, i); return `<button class="chip${s.epic ? ' epic' : ''}" data-k="${i}" aria-pressed="${i === sk}"><span class="sw" style="background:linear-gradient(135deg,${L.body} 0 50%,${L.trim} 50% 100%)"></span>${esc(s.name)}${s.epic ? '<em>Epic</em>' : ''}</button>`; }).join('');
  const ri = roleIx(UI.hero), ro = d.roles && d.roles[ri];       // a hero with two roles: which to play is chosen here, and decides the lane and the build
  $('dhead').innerHTML = `<h3>${d.name}</h3><p class="ttl">${esc(d.title)}</p>` + (ro ? `<div class="roles" role="group" aria-label="Role to play ${d.name} in"><span>Play as</span>${d.roles.map((r, i) => `<button class="chip plain" data-r="${i}" aria-pressed="${i === ri}">${r.as || r.cls}</button>`).join('')}</div><p><b>${ro.cls}</b> · ${LANES[laneOf(UI.hero)].name}</p><p class="does">${esc(ro.does)}</p>`
    : `<p><b>${d.cls2 ? d.cls + ' / ' + d.cls2 : d.cls}</b> · ${LANES[laneOf(UI.hero)].name}</p>`) + msLine(UI.hero);
  if ($('mName')._k !== UI.hero) sayPick(UI.hero);       // (another hero has come: what it says for itself, 06v_voice)
  { const nm = $('mName'), q = sayQuote(UI.hero), h = `<p class="ey">${ro ? ro.cls : d.cls2 ? d.cls + ' / ' + d.cls2 : d.cls} · ${LANES[laneOf(UI.hero)].name}</p><h2 style="--n:${Math.max(4, d.name.length)}">${d.name}</h2><p class="ttl">${esc(sk ? SKINS[UI.hero][sk].name : d.title)}${SKINS[UI.hero][sk].epic ? '<em>Epic</em>' : ''}</p>${msLv(UI.hero) ? `<p class="msm">${msBadge(msLv(UI.hero))}${MS_NAMES[msLv(UI.hero)]}</p>` : ''}${q ? `<p class="say">&ldquo;${esc(q)}&rdquo;</p>` : ''}`; if (nm._h !== h) { nm._h = h; nm.classList.toggle('in', nm._k !== UI.hero); nm._k = UI.hero; nm.innerHTML = h; } }       // the lobby's head: class and lane, the name as large as its column lets it be (--n: how many letters), and its title, or the name of the look it wears if that is not its own. in: another hero has come (the name comes in from the side)
  { const L = LANES[laneOf(UI.hero)], S = SPELLS[UI.spell]; $('mLoad').innerHTML = `<div class="mld"><button class="mlc" data-pick="ln"><span class="ii">${sign(L, L.c)}</span><span><small>Lane</small><b>${L.name}</b></span></button><button class="mlc" data-pick="sp"><span class="ii">${sign(S, S.c)}</span><span><small>Battle spell</small><b>${S.name}</b></span></button></div><button class="mchg" data-pick>Change hero</button>`; }
  { const L = LANES[laneOf(UI.hero)], S = SPELLS[UI.spell]; $('hTabLn').innerHTML = sign(L, L.c); $('hTabSp').innerHTML = sign(S, S.c); $('hTabLn').parentNode.setAttribute('aria-label', 'Lane: ' + L.name); $('hTabSp').parentNode.setAttribute('aria-label', 'Battle spell: ' + S.name); }       // (the tabs say what is chosen)
  $('hRates').innerHTML = R4.map((n, i) => `<div class="rate"><span>${n}</span><i style="--v:${d.rate[i]}"></i></div>`).join('');
  scaseSync();       // the Heroes view: the hero in the glade, its looks, moves and skills
  prefs(true);
}

/* ---------------- match flow ---------------- */
function startDemo() {
  newGame({ seed: (Math.random() * 1e9) | 0, fx: true, diff: 1 });
  for (let i = 0; i < 900; i++) step(1 / 30);          // skip ahead so the lanes are already fighting
  G.fx.length = 0; G.sfx.length = 0; G.events.length = 0;
  V.team = -1; V.me = null; V.aim = null; UI.demoFocus = null; UI.demoT = 0; if (GX.ok) worldSide(false);
  V.cam.x = W / 2; V.cam.y = W / 2;
}
const myT = () => (G && G.player ? G.player.team : BLUE);       // the side this screen is on: blue, unless a networked match has put its player on red
/* ---------------- the sheet a match begins under (Version 59; the two sides either side of the mark as of Version 60) ----------------
   Both sides are shown before the match is: #load, over everything. The mode at its head; the player's own side on the left and
   the other on the right, a card for every hero (the hero drawn tall, its lane, its name, who plays it: the player, another
   player by name, a bot; and under it the battle spell it brings); between them the mark and the seconds left; something worth
   knowing at its foot; and behind it all a still of the glade (scvStill, in the view). A card pressed tells the battle spell of
   its hero beside it (loadTip). One against one, the two heroes are large and the sheet is as Version 59 had it.
   The battlefield is drawn behind the sheet meanwhile, which is when the models and their shaders are made ready, so the stutter
   of the first frames is behind the sheet and not in the match.
   A match against bots is HELD while the sheet is up (LD.hold): not a moment of it passes. The sheet goes when it has been up
   LOAD_MIN seconds (LD.el: by the clock on the wall, a second at most to a frame, and not counting while a spell is being read)
   and LOAD_FR frames have been drawn. A match between players is held by the sim itself, on every machine at once (G.pre: the
   steps it waits before it begins, NET_PRE of them): there the sheet goes when they are spent, which is the same moment of the
   match for everyone, and LOAD_LONG seconds after that at the latest, whatever the match is at (one that is waiting for somebody
   says so at the foot of the sheet).
   Bots that are watched (startWatch) begin under it too, held like a match against them: Blue on the left, Red on the right.
   then: what is said as the match opens (the banner, the hint, the horn), said when the sheet goes and not under it.
   list: the heroes, card by card · todo: the cards whose hero is still to be drawn for its place (one a frame: heroPoster) ·
   tip: the card whose spell is being told (-1: none) · k: how far along, as last shown · fit: how the two sides are laid
   (loadFit) · sz: the measure the cards were drawn at (a window that changes has them drawn again). */
const LD = { on: false, hold: false, el: 0, last: 0, n: 0, out: 0, then: null, list: [], todo: [], tip: -1, k: 0, seen: 0, bound: false, fit: -1, sz: '' }, LOAD_MIN = 7, LOAD_FR = 12, LOAD_LONG = 20, LOAD_FADE = 0.35, LOAD_WAIST = 1.55, LOAD_HEAD = 0.62;
const LOAD_TIPS = {
  std: ['Recall and Heal are built into every hero. Go home before the fight you cannot win.', 'Both teams go for Riverback. Be at the upper river a few seconds before it surfaces, or the enemy takes its blessing.', 'A team whose crystal is under attack comes home to hold it. Bring a wave and bring numbers.', 'The Shardlord shatters the ground around it every ten seconds. Step out of the ring before it closes.', 'Riverback surfaces as Wind, Shield, then Chaos, and every one after as the Elder. Slay it and your whole team is blessed.', 'A Riverback blessing lasts until the next Riverback surfaces. Die and you lose it, unless you struck the last blow.', 'A new skill point shows as a gold +. Spend it at once.', 'In the Jungle, clear the camps on your side of the river, then help a lane.', 'The roamer starts in the bottom lane, beside the gold laner.', 'Drag the open space above the skill buttons to look ahead. Let go and the view comes back.', 'Hold the minimap to look anywhere on the map.'],
  brawl: ['Buy before you step out of the circle: the base shuts behind you.', 'Everyone starts at level 4. Spend your four skill points first.', 'There is no recall in a Brawl. You shop again each time you fall.'],
  duel: ['Two turrets, then the crystal. There is no jungle here.', 'From the sixth minute on, turrets and crystals take more and more damage.', 'Recall and Heal are built into every hero.'],
  defense: DFN_TIPS,
  watch: ['The director follows the action. Pick a portrait or a hero to follow them instead.', 'Drag the battlefield to look around. Auto hands the view back to the director.', 'The speed button plays the match at two or four times its pace.', 'The pause menu changes either side’s skill level while they play.'],
};
const loading = () => LD.on && !LD.out;       // the sheet is up, and not on its way out: nothing the player does reaches the match
function loadShow(head, sub, then) {
  const me = G.player, el = $('load'), duo = G.heroes.length === 2, lanes = !G.brawl && !G.duel, tips = LOAD_TIPS[!me ? 'watch' : G.wd ? 'defense' : G.brawl ? 'brawl' : G.duel ? 'duel' : 'std'], T0 = me ? me.team : BLUE;       // (me: nobody, when it is bots that are watched: Blue is on the left then)
  const side = t => { const a = G.heroes.filter(h => h.team === t); return lanes ? a.sort((p, q) => POS_KEYS.indexOf(p.pos) - POS_KEYS.indexOf(q.pos)) : a; }, mine = side(T0), theirs = side(1 - T0);
  el.querySelectorAll('.ldband').forEach((b, i) => { b.textContent = G.wd && i ? 'The fallen' : me ? (i ? 'Enemy team' : 'Your team') : i ? 'Red team' : 'Blue team'; });
  const card = (h, i) => {
    const ln = lanes && (G.wd ? DFN_LANES : LANES)[h.pos], hu = h.isPlayer && h !== me, s = SPELLS[h.spell] || SPELLS.flicker, nm = esc(HEROES[h.key].name), who = h === me ? 'You' : hu ? esc(h.name) : 'Bot';
    const art = `<img src="${portrait(h.key, h.skin)}" alt="">` + (h === me && msLv(h.key) ? msBadge(msLv(h.key)) : ''), chip = `<span class="ldsp"><span class="ii">${sign(s, s.c)}</span><em>${esc(s.name)}</em></span>`;
    return `<button class="ldc${h === me ? ' me' : hu ? ' hu' : ''}" data-i="${i}" style="--i:${i}" aria-expanded="false" aria-label="${nm}, ${h === me ? 'you' : hu ? esc(h.name) : 'a bot'}. Battle spell: ${esc(s.name)}. Press to read about it.">`
      + (duo ? `<span class="ldp">${art}<b>${nm}</b></span><span class="ldw">${who}</span>${chip}` : `<span class="ldp">${art}<span class="ldn">${ln ? `<i class="ldl" title="${esc(ln.name)}">${sign(ln, ln.c)}</i>` : ''}<b>${nm}</b><span class="ldw">${who}</span><span class="ldpb"><i></i></span></span></span>${chip}`) + '</button>';
  };
  LD.list = mine.concat(theirs); $('ldH').textContent = head; $('ldSub').textContent = sub; $('ldA').innerHTML = mine.map(card).join(''); $('ldB').innerHTML = G.wd ? dfnLoad(theirs, mine.length) : theirs.map((h, i) => card(h, i + mine.length)).join('');
  $('ldTip').innerHTML = '<b>Tip</b>' + esc(LD.seen++ ? tips[(Math.random() * tips.length) | 0] : (HAS_TOUCH ? 'Tap' : 'Click') + ' a hero here to read about the battle spell it brings.');       // (the first time, what this sheet itself can do)
  el.style.setProperty('--n', Math.max(mine.length, theirs.length, 1)); el.style.setProperty('--k', '0'); LD.k = 0; $('ldBar').style.transform = 'scaleX(0)'; setTxt('ldSt', 'Loading the battlefield…'); $('ldSt').classList.remove('warn'); $('ldTm').classList.remove('wait');
  { const st = scvStill(), bg = $('ldBg'); bg.hidden = !st; if (st) { bg.width = st.width; bg.height = st.height; bg.getContext('2d').drawImage(st, 0, 0); } }       // the glade as it stands at this hour, behind it all
  el.classList.toggle('duo', duo); el.classList.remove('out'); LD.fit = -1; LD.sz = ''; loadFit(); el.hidden = false;
  if (!LD.bound) { LD.bound = true; el.addEventListener('click', e => { if (!loading()) return; const c = e.target.closest('.ldc'); if (c) snd('ui'); loadTip(c ? +c.dataset.i : -1); }); }
  LD.on = true; LD.hold = !NET.M; LD.el = 0; LD.last = performance.now(); LD.n = 0; LD.out = 0; LD.then = then || null; LD.todo = [...el.querySelectorAll('.ldp')]; LD.tip = -1; loadTip(-1); loadClock(); LD.need = figNeed(); LD.nn = LD.need.length; LD.warm = false; WARM.q.length = 0; if (typeof plateMats === 'function' && SURF.tex) plateMats(); for (const k2 of LD.need) figWant(k2);
}
function loadFit() {       // how the two sides are laid in this frame: either side of the mark, or one over the other where ten cards side by side would be too narrow (.ldrows: a small phone; a window taller than it is wide, .ldtall, and its cards are tall again)
  const el = $('load'), up = LAND.h > LAND.w, st = !el.classList.contains('duo') && (up || LAND.w < 620), id = (st ? 1 : 0) + (st && up ? 2 : 0);
  if (id !== LD.fit) { LD.fit = id; el.classList.toggle('ldrows', st); el.classList.toggle('ldtall', st && up); }
}
function loadAgain(key) { if (!LD.on || LD.out) return; for (const p of document.querySelectorAll('#load .ldp')) { const h = LD.list[+p.parentNode.dataset.i]; if (h && h.key === key && !LD.todo.includes(p)) { const c = p.querySelector('canvas'); if (c) c.remove(); LD.todo.push(p); } } }       // (the painted figure of someone on a card has come in: the card is drawn again)
function loadClock() { const s = Math.max(0, Math.ceil(LD.hold ? LOAD_MIN - LD.el : (G.pre > 0 ? G.pre : 0) * NET_DU / DT_Q)); setTxt('ldTm', '0:' + (s < 10 ? '0' : '') + s); }       // the seconds left, as the sheet says them
function loadArt(p) {       // the hero of one card, drawn for its place (heroPoster): the tall cards, and the two of a 1v1. A small square card keeps the picture it came with.
  // A tall card has its hero close, from the head down to the waist: the waist (LOAD_WAIST below the top of the picture, in the model's own measure) where the plate with its name begins, but never so close that the head is cut by the sides (LOAD_HEAD across at the least)
  const c = p.parentNode, h = LD.list[+c.dataset.i]; if (h && figWaits(h.key)) return;       // (its figure is still coming: the card keeps the portrait until it is here, loadAgain)
  const w = p.clientWidth - 4, hh = p.clientHeight - 4, duo = $('load').classList.contains('duo'); if (!h || !(duo || hh > w * 1.5)) return;
  const pl = p.querySelector('.ldn'), fr = pl ? clamp(pl.offsetTop / p.clientHeight, 0.5, 0.9) : 0.7, a = w / hh, near = FIG.got[h.key] && !FIG.got[h.key].rig.thing ? 0.74 : 1, src = heroPoster(h.key, h.skin, w, hh, duo ? 0 : +(Math.max(LOAD_WAIST / fr, LOAD_HEAD / a) * a * near).toFixed(2), !!h.fk); if (!src) return;
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0); p.insertBefore(cv, p.firstChild.nextSibling);       // (a copy: the picture kept is one canvas, and two cards may be of the same hero)
}
function loadTip(i) {       // the battle spell of the hero on card i, told beside its card (the same card again, or -1: put away)
  const el = $('load'), box = $('ldInfo'); if (i === LD.tip || !(i >= 0) || !LD.list[i]) i = -1; LD.tip = i;
  for (const c of el.querySelectorAll('.ldc')) { const on = +c.dataset.i === i; c.classList.toggle('sel', on); c.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  box.hidden = i < 0; if (i < 0) return;
  const h = LD.list[i], s = SPELLS[h.spell] || SPELLS.flicker, chip = el.querySelector(`.ldc[data-i="${i}"] .ldsp .ii`);
  box.innerHTML = `<span class="ldih"><span class="ii">${sign(s, s.c)}</span><b>${esc(s.name)}</b><em>Battle spell · ${s.cd}s cooldown</em></span><span class="ldid">${esc(s.desc)}</span><small>${esc(HEROES[h.key].name)} · ${h === G.player ? 'you' : h.isPlayer ? esc(h.name) : 'bot'}${LD.hold ? ' · the countdown waits while you read' : ''}</small>`;
  const at = e => { let x = 0, y = 0; for (let n = e; n && n !== el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; }, cs = getComputedStyle(el), pl = parseFloat(cs.paddingLeft) || 16, pr = parseFloat(cs.paddingRight) || 16;       // (measured in the sheet's own frame, which on a phone held upright is turned)
  const card = chip.closest('.ldc'), side = card.closest('.ldside'), sx = at(side)[0], sw = side.offsetWidth, cx = at(card)[0] + card.offsetWidth / 2, cy = at(chip)[1], W = el.clientWidth, H = el.clientHeight, bw = box.offsetWidth, bh = box.offsetHeight, up = cy - bh - 8;
  let x = clamp(cx - bw / 2, pl, Math.max(pl, W - bw - pr)); if (sw >= bw) x = clamp(x, sx, sx + sw - bw);       // (kept over its own side where that is wide enough for it, so that the count stays in sight)
  box.style.left = Math.round(x) + 'px'; box.style.top = Math.round(up >= 8 ? up : Math.min(H - bh - 8, cy + chip.offsetHeight + 8)) + 'px';       // over its spell, or under it where there is no room above
}
function loadTick(dt) {       // once a frame while a match is on the screen
  if (!LD.on) return; const now = performance.now();
  if (LD.out) { if (now >= LD.out) loadOff(); return; }       // (out: when it will have faded)
  if (LD.todo.length) loadArt(LD.todo.shift());
  else if (LD.n % 15 === 0) { const el = $('load'); loadFit(); const p = el.querySelector('.ldp'), sz = p ? p.clientWidth + 'x' + p.clientHeight : ''; if (LD.sz && sz !== LD.sz) { loadTip(-1); for (const c of el.querySelectorAll('.ldp canvas')) c.remove(); LD.todo = [...el.querySelectorAll('.ldp')]; } LD.sz = sz; }       // (the window has changed: laid again, drawn again)
  const real = clamp((now - LD.last) / 1000, 0, 1); LD.last = now; LD.n++; let k;       // (by the clock on the wall, not by the frames: a device that draws slowly is not kept waiting longer for it)
  if (LD.hold) { if (LD.tip < 0) LD.el += real; k = Math.min(LD.el / LOAD_MIN, LD.n / LOAD_FR); const left = LD.need.filter(q => !FIG.got[q] && FIG.want[q]).length; if (left && LD.el < LOAD_LONG * 2) k = Math.min(k, 0.25 + 0.7 * (1 - left / LD.nn)); }       // (nor is it left before the figures of those in the match are here, unless they are very long in coming)
  else { LD.el += real; k = LD.el > NET_PRE * NET_DU / DT_Q + LOAD_LONG ? 1 : 1 - (G.pre > 0 ? G.pre : 0) / NET_PRE; const w = $('netWait'); setTxt('ldSt', w.hidden ? 'Loading the battlefield…' : w.textContent); $('ldSt').classList.toggle('warn', !w.hidden); }
  k = clamp(k, 0, 1); if (k >= 1 || Math.abs(k - LD.k) > 0.004) { LD.k = k; $('load').style.setProperty('--k', k.toFixed(3)); $('ldBar').style.transform = `scaleX(${k.toFixed(3)})`; }
  if (!LD.warm && LD.n > 3 && (LD.el > LOAD_LONG * 2 || !LD.need.some(q => !FIG.got[q] && FIG.want[q]))) { LD.warm = true; warmPlan(); }
  if (LD.hold && LD.el < LOAD_LONG * 3 && (!LD.warm || WARM.q.length || WARM.drop.length)) k = Math.min(k, 0.95);       // (nor before all that may be met has been drawn once: warmPlan)
  loadClock(); $('ldTm').classList.toggle('wait', LD.hold && LD.tip >= 0);
  if (k >= 1) { const f = LD.then; LD.then = null; LD.hold = false; LD.out = now + LOAD_FADE * 1000; loadTip(-1); $('load').classList.add('out'); setTxt('ldSt', 'Ready'); $('ldSt').classList.remove('warn'); if (f) f(); }
}
function loadOff() { LD.on = LD.hold = false; LD.out = 0; LD.then = null; LD.todo = []; if (typeof G !== 'undefined' && G) for (const k of figNeed(true)) figWant(k); LD.tip = -1; const el = $('load'); el.hidden = true; el.classList.remove('out'); $('ldInfo').hidden = true; }
function enterPlay() {       // the screen side of starting any kind of match
  netAway(); watchOff(); loadOff();
  const me = G.player; V.team = me.team; V.me = me; V.aim = null; V.cam.x = me.x; V.cam.y = me.y; V.peek = null; if (GX.ok) worldSide(me.team === RED);       // a player on the red team sees their own side in the allies' colour
  UI.state = 'play'; UI.paused = false; UI.ended = false; UI.last = {}; UI.banners = []; UI.bannerT = 0; UI.hints = {}; UI.sk = null; UI.q = null; UI.aimKey = -1; UI.keys = {}; UI.mouseAtk = false; UI.nav = null; UI.prio = null; UI.tap2 = null;
  $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = false; $('feed').innerHTML = ''; $('announce').innerHTML = '';
  for (const id of ['shop', 'board', 'pause', 'prac', 'recap', 'news']) $(id).hidden = true;
  endReplay(); recReset(); UI.pan = null; $('btnLastRecap').hidden = true; UI.lastRep = null;
  $('vig').className = ''; $('btnPrac').hidden = !G.practice; $('pracInfo').hidden = !G.practice;
  buildHud(); viewResize($('cv')); mmInit($('mm')); fitTop();
}
function startMatch() {
  UI.mode = 'std';
  newGame({ seed: (Math.random() * 1e9) | 0, fx: true, diff: UI.diff, rec: true, player: { hero: UI.hero, spell: UI.spell, skin: UI.skins[UI.hero] | 0, role: roleIx(UI.hero), pos: laneOf(UI.hero) } });       // rec: the match is recorded, to be watched again
  enterPlay(); const me = G.player;
  loadShow('5v5 · Three lanes', 'Against bots · ' + DIFFS[G.diff].name, () => {
    banner('Welcome to Shardfall', LANES[me.pos].name + ' · minions march in 10 seconds', '#f2c14e'); annSay('welcome', true);
    hint(laneHint(me), 10);
    snd('horn');
  });
}
/* what a player is told as the match begins: where the place they took is, and what it is for */
function laneHint(me) {
  const p = me.pos;
  return p === 'jungle' ? 'You took the Jungle. Clear the creep camps on your side of the river, then help a lane.' + (me.spell === 'retribution' ? '' : ' You have no Retribution: the camps will be slow.')
    : p === 'roam' ? 'You took the Roam. Start in the bottom lane beside your gold laner, then go where the fight is. Learn a skill with the gold +.'
    : `You took the ${LANES[p].name}: head to ${LANES[p].where} and follow your minions.${p === 'carry' ? ' Your roamer comes with you.' : ''} Learn a skill with the gold +.`;
}
/* ---------------- practice ---------------- */
/* UI.prac holds what the player has set, so it carries over when they switch hero or come back later. */
const PRAC_SPOTS = { mid: () => { const s = pracSpot(); return [s.x, s.y]; }, base: () => [MAP.spawn[BLUE].x, MAP.spawn[BLUE].y], enemy: () => { const t = G.turrets.find(t => t.team === RED && t.lane === 'mid' && !t.dead) || G.crystals[RED]; if (!MAPS.key) return [t.x - 480, t.y + 480]; const p = LANE_PATH[BLUE].mid, q = pointAlong(p, Math.max(0, progOf(p, t.x, t.y) - 680)); return [q.x, q.y]; } };       // (in front of it, down the lane)
function pracDummies() {
  if (MAPS.key) { const s = pracSpot(); for (const [a, b] of [[170, 0], [330, 150], [330, -150]]) spawnDummy(s.x + s.dx * (a * 0.9 + 240) + s.dy * b * 0.9, s.y + s.dy * (a * 0.9 + 240) - s.dx * b * 0.9); return; }       // (a layout of its own: ahead of the hero down the lane, as on the classic one)
  const c = W / 2, k = Math.SQRT1_2; for (const [a, b] of [[170, 0], [330, 150], [330, -150]]) spawnDummy(c + (a - b) * k * 0.9 - 40, c - (a + b) * k * 0.9 + 40);
}
function startPractice() {
  const P = UI.prac || (UI.prac = { level: 15, gold: 15000, free: false, waves: false });
  newGame({ seed: (Math.random() * 1e9) | 0, fx: true, diff: UI.diff, practice: true, player: { hero: UI.hero, spell: UI.spell, skin: UI.skins[UI.hero] | 0, role: roleIx(UI.hero) } });
  const me = G.player; pracLevel(me, P.level, true); me.gold = P.gold; G.practice.free = P.free; if (P.waves) pracWaves(true);
  const s = PRAC_SPOTS.mid(); pracGo(me, s[0], s[1]); me.face = -Math.PI / 4; pracDummies();
  enterPlay(); warmNow();
  banner('Practice', me.name + ' · level ' + me.level, '#f2c14e');
  hint(HAS_TOUCH ? 'Three dummies ahead: they cannot die. Tap Practice at the top to set level and gold, switch hero, or turn cooldowns off.' : 'Three dummies ahead: they cannot die. Press T (or the Practice button at the top) to set level and gold, switch hero, or turn cooldowns off.', 12);
  snd('horn');
}
function pracRoster() { buildTeams(); }
function renderPrac() {
  const me = G.player, P = UI.prac;
  $('pHeroes').innerHTML = HERO_KEYS.map(k => `<button data-h="${k}" aria-pressed="${k === me.key}"><img src="${portrait(k, UI.skins[k] | 0)}" alt="">${esc(HEROES[k].name)}</button>`).join('');
  setTxt('pLv', me.level); setTxt('pGold', Math.floor(me.gold).toLocaleString('en-US'));
  $('pFree').setAttribute('aria-pressed', String(G.practice.free)); $('pWaves').setAttribute('aria-pressed', String(G.practice.waves));
  const dn = G.heroes.filter(h => h.dummy && !h.friend).length, sn = G.heroes.filter(h => h.spar).length, fn = G.heroes.filter(h => h.friend).length;
  setTxt('pTargets', (dn ? dn + (dn === 1 ? ' dummy' : ' dummies') : 'No dummies') + (sn ? ', ' + sn + (sn === 1 ? ' sparring bot' : ' sparring bots') : '') + (fn ? ', ' + fn + (fn === 1 ? ' friend' : ' friends') : '') + ' on the map. New ones appear in front of you, a friend at your side. Dummies heal up three seconds after the last hit; a friend is on your team, cannot die, and goes back to half health three seconds after the last heal, so you can see what yours give.');
  document.querySelectorAll('#prac [data-lv]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.lv === me.level)));
}
function pracSetLevel(lv, manual) {
  const me = G.player; pracLevel(me, lv, !manual); UI.prac.level = me.level; for (const h of G.heroes) if (h.dummy) { pracLevel(h, me.level, true); if (h.friend) h.hp = h.hpWas = h.maxHp * 0.5; } else if (h.spar) { h.level = me.level; h.sp = h.level; h.sk = four(h) ? sk5() : [0, 0, 0]; for (let k = 0; k < 4 && h.sp > 0; k++) aiLevel(h); recalc(h); h.hp = h.maxHp; }
  UI.last = {}; buildHud(); renderPrac(); fx('level', me.x, me.y, { id: me.id }); snd('level');
}
function bindPractice() {
  $('btnPractice').addEventListener('click', () => { auInit(); startPractice(); });
  $('btnPrac').addEventListener('click', () => { snd('ui'); openModal('prac'); });
  const me = () => G.player, ahead = d => { const m = me(); return [m.x + Math.cos(m.face) * d, m.y + Math.sin(m.face) * d]; };
  $('prac').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !G || !G.practice) return; const m = me(), P = UI.prac;
    if (b.dataset.h) { if (b.dataset.h !== m.key) { heroSet(b.dataset.h); syncMenu(); startPractice(); openModal('prac'); } return; }
    if (b.dataset.lv) { pracSetLevel(+b.dataset.lv); return; }
    if (b.dataset.g) { const g = b.dataset.g; m.gold = g === 'max' ? 99999 : g === '0' ? 0 : Math.min(99999, m.gold + +g); P.gold = m.gold; snd('gold'); renderPrac(); return; }
    switch (b.id) {
      case 'pLvDn': pracSetLevel(m.level - 1); break;
      case 'pLvUp': pracSetLevel(m.level + 1); break;
      case 'pSkReset': pracSetLevel(m.level, true); closeModal('prac'); hint('Skill points are back: tap the gold + on a skill (or press 1, 2, 3) to place them.', 7); break;
      case 'pSell': while (m.items.length) sellItem(m, 0); P.gold = m.gold; snd('gold'); UI.last = {}; renderPrac(); break;
      case 'pShop': openModal('shop'); break;
      case 'pFree': G.practice.free = P.free = !G.practice.free; snd('ui'); renderPrac(); break;
      case 'pWaves': pracWaves(!G.practice.waves); P.waves = G.practice.waves; snd('ui'); renderPrac(); break;
      case 'pDummy': { if (G.heroes.length >= 9) { snd('deny'); break; } const p = ahead(300); spawnDummy(p[0], p[1]); pracRoster(); snd('ui'); renderPrac(); break; }
      case 'pSpar': { if (G.heroes.length >= 9) { snd('deny'); break; } const p = ahead(520); spawnSpar(p[0], p[1]); pracRoster(); snd('ui'); renderPrac(); break; }
      case 'pFriend': { if (G.heroes.length >= 9) { snd('deny'); break; } spawnFriend(m.x + Math.cos(m.face + 2.2) * 190, m.y + Math.sin(m.face + 2.2) * 190); pracRoster(); snd('ui'); renderPrac(); break; }
      case 'pClear': pracClear(); pracRoster(); snd('ui'); renderPrac(); break;
      case 'pCamps': pracCamps(); snd('ui'); break;
      case 'pHeal': pracRefresh(m); snd('holy'); fx('ring', m.x, m.y, { c: '#7dffb0', r: 130 }); break;
      case 'pMid': case 'pBase': case 'pEnemy': { const s = PRAC_SPOTS[b.id === 'pMid' ? 'mid' : b.id === 'pBase' ? 'base' : 'enemy'](); pracGo(m, s[0], s[1]); V.cam.x = m.x; V.cam.y = m.y; UI.nav = null; closeModal('prac'); snd('skill'); break; }
    }
  });
}
function endMatch() {
  endReplay(); $('recap').hidden = true;
  if (UI.state === 'play') UI.lastRep = keepMatch(false);
  if (UI.state === 'play') try { msAward(); } catch (e) { MS.gain = null; }       // (what it was worth to the hero it was played with)
  UI.ended = true; UI.endT = 2.6; V.aim = null; UI.sk = null;
  const c = G.crystals[1 - G.winner]; V.peek = G.wd && G.winner === BLUE ? null : { x: c.x, y: c.y };       // (the crystal that fell. Wave Defense held: none did)
  snd(G.winner === myT() || !G.player ? 'win' : 'lose'); annSay(G.winner === annSide() ? 'win' : 'lose');
}
function showEnd() {
  const win = G.winner === myT(), me = G.player, B = UI.state === 'watch' ? UI.pb : null, done = G.over, T0 = myT();       // B: this was a recording; it may stop short of the end (the match was left)
  $('endT').textContent = !done ? 'End of the recording' : me ? (win ? 'Victory' : 'Defeat') : (win ? 'Blue team wins' : 'Red team wins'); $('endT').className = !done ? '' : me ? (win ? 'win' : 'lose') : (win ? 'blue' : 'red');
  $('endM').textContent = `${B ? 'Replay · ' : ''}${fmtTime(G.t)} · ${G.wd ? (G.wd.cleared >= G.wd.of ? `all ${G.wd.of} waves held` : `${G.wd.cleared} of ${G.wd.of} waves cleared`) : `${G.kills[T0]} ${G.kills[T0] === 1 ? 'kill' : 'kills'} to ${G.kills[1 - T0]}`} · ${typeof netEndSay === 'function' && netEndSay() || (G.wd ? DIFFS[G.diff].name + ' waves' : me ? DIFFS[G.diff].name + ' enemies' : wdSay(UI.w && UI.w.diffs || [G.diff, G.diff]))}${done ? '' : ' · you left the match here'}`;
  $('btnAgain').textContent = B ? 'Watch again' : NET.M ? 'Back to the table' : me ? 'Play again' : 'Watch another'; $('btnMenu').textContent = NET.M ? 'Leave' : me && !B ? 'Change hero' : 'Menu';
  $('btnRep').hidden = !(UI.state === 'play' && UI.lastRep);
  $('endTbl').innerHTML = boardHtml(true); $('end').hidden = false; msEnd();
  for (const id of ['shop', 'board', 'pause']) $(id).hidden = true;
}
/* the showcase camera (CINE, in the view): the button beside the portrait on the plate at the bottom, or O, takes the match's camera
   down beside the hero and back. While it is down the battlefield dragged turns it about the hero (see the pan, in bindInput), the
   wheel and the camera's distance in the settings bring it in and out, and the stick, the keys and a skill's aim go by where it
   looks (camDir). Watching, it also goes slowly round by itself until it is dragged. */
function cineToggle() {
  if (!(UI.state === 'play' || UI.state === 'watch') || UI.ended || RP.on) return;
  const on = !CINE.on, w = UI.state === 'watch'; cineSet(on, w); cineShow(); snd('ui');
  if (on && !UI.hints.cine) { UI.hints.cine = 1; hint(HAS_TOUCH ? 'Showcase camera. Drag the battlefield to look around, and pinch it (or use the − and + buttons) to zoom. Tap the camera button again for the usual view.' : w ? 'Showcase camera. Drag to look around, scroll to zoom. O, or the button again, for the usual view.' : 'Showcase camera. Scroll to zoom, drag with the middle mouse button to look around. O, or the button again, for the usual view.', 6); }
}
function cineShow() { const b = $('stShow'); b.setAttribute('aria-pressed', String(CINE.on)); $('stZin').hidden = $('stZout').hidden = !CINE.on; b.setAttribute('aria-label', CINE.on ? 'Showcase camera: on. Back to the usual view' : 'Showcase camera: close beside the hero'); }
function camDir(x, y, tilt) {       // a direction on the screen (x to the right, y down) as one on the ground: under the usual camera as it stands (up the screen is up the map, foreshortened by the tilt), under the showcase camera turned to where it looks
  if (CINE.k > 0.5) { const c = Math.cos(CINE.yaw), s = Math.sin(CINE.yaw); _cd.x = x * c + y * s; _cd.y = y * c - x * s; } else { _cd.x = x; _cd.y = tilt ? y / TILT : y; }
  return _cd;
}
const _cd = { x: 0, y: 0 };
function toMenu() {
  if (CINE.on) { cineSet(false); cineShow(); }
  if (NET.M) { netLeaveMatch(); setTimeout(() => { if (!NET.M && NET.chan && $('mp').hidden) { netOff(); netLobbySay(); } }, 700); }       // a networked match is left for good: the others are told, a bot takes the hero, and the seat at the table is given up
  if (UI.state === 'play' && G && G.rec && !G.over) keepMatch(true);       // a match that is left is kept as far as it went
  endReplay(); watchOff(); loadOff(); UI.state = 'menu'; UI.paused = false; $('hud').hidden = true; $('menu').hidden = false; menuView('play'); for (const id of ['shop', 'board', 'pause', 'end', 'prac', 'recap', 'reps', 'duel', 'dfn']) $(id).hidden = true;
  $('vig').className = ''; $('netWait').hidden = true; startDemo(); prefs(true);       // (what was set in the match, the zooms among it, kept)
}
const fmtTime = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function mvpScore(h) { return h.kills * 3 + h.assists * 1.5 - h.deaths * 1.5 + h.stats.dmgHero / 2500 + h.stats.dmgTurret / 1200 + h.stats.heal / 4000 + h.stats.taken / 6000; }       // (taken: the damage it has stood in, so that whoever held the front line counts beside whoever dealt the most)
function spellCell(h, full) {       // a hero's battle spell on the scoreboard: its icon and name, and (your own side's, or everyone's when you only watch, while the match is on) how long until it is ready
  const s = SPELLS[h.spell]; if (!s) return '';
  const cd = !full && (!G.player || h.team === myT()) && h.spellCd > 0 ? Math.ceil(h.spellCd) : 0;
  return `<span class="spl${cd ? ' cd' : ''}" title="${s.name}${cd ? ': ready in ' + cd + 's' : ''}"><span class="ii">${sign(s, s.c)}</span><span class="nm">${s.name}</span>${cd ? `<b>${cd}s</b>` : ''}</span>`;
}
function boardHtml(full) {
  if (G.wd) return dfnBoard(full);
  let mvp = null, mvpL = null;       // the best of the side that won, and the best of the side that lost (where it had more than one hero)
  if (full && G.winner >= 0) { for (const h of G.heroes) if (h.team === G.winner) { if (!mvp || mvpScore(h) > mvpScore(mvp)) mvp = h; } else if (!mvpL || mvpScore(h) > mvpScore(mvpL)) mvpL = h; if (mvpL && G.heroes.filter(h => h.team === mvpL.team).length < 2) mvpL = null; }
  const T0 = myT(), lanes = !G.duel && !G.brawl && !G.practice, row = h => `<tr class="${h.team === T0 ? 'a' : 'e'}${h === G.player ? ' me' : ''}"><td><div class="who"><img src="${portrait(h.key, h.skin)}" alt="">${lanes && (h.team === T0 || !G.player) && LANES[h.pos] ? `<i class="ln" title="${LANES[h.pos].name}" role="img" aria-label="${LANES[h.pos].name}">${sign(LANES[h.pos], LANES[h.pos].c)}</i>` : ''}${h === G.player ? 'You' : esc(h.name)}${h === mvp ? '<span class="tag">MVP</span>' : h === mvpL ? '<span class="tag lo" title="Best of the losing team">MVP</span>' : ''}</div></td><td class="sp">${spellCell(h, full)}</td><td>${h.level}</td><td>${h.kills} / ${h.deaths} / ${h.assists}</td><td>${h.stats.cs}</td><td>${(h.goldEarned / 1000).toFixed(1)}k</td>${full ? `<td>${Math.round(h.stats.dmgHero / 100) / 10}k</td><td>${Math.round(h.stats.dmgTurret / 100) / 10}k</td><td>${Math.round(h.stats.taken / 100) / 10}k</td>` : ''}<td><span class="mini">${h.items.map(k => `<span class="ii">${sign(ITEMS[k], ITEMS[k].c)}</span>`).join('')}</span></td></tr>`;
  const head = `<tr><th>Hero</th><th class="sp">Spell</th><th>Lvl</th><th>K / D / A</th><th>CS</th><th>Gold</th>${full ? '<th>Hero<br>dmg</th><th>Turret<br>dmg</th><th>Dmg<br>taken</th>' : ''}<th>Items</th></tr>`;
  const n = full ? 10 : 7, wd = !G.player && !G.practice && UI.state === 'watch' && UI.w && UI.w.diffs, lv = T => wd ? ' (' + DIFFS[wd[T]].name + ')' : '';       // bots watched: each side's level beside its name
  return `<table class="tbl">${head}<tr class="sep"><td colspan="${n}" style="color:var(--ally)">${G.player || G.practice ? 'Your team' : 'Blue team' + lv(BLUE)} · ${G.kills[T0]}</td></tr>${G.heroes.filter(h => h.team === T0).map(row).join('')}<tr class="sep"><td colspan="${n}" style="color:var(--enemy)">${G.player || G.practice ? 'Enemy team' : 'Red team' + lv(RED)} · ${G.kills[1 - T0]}</td></tr>${G.heroes.filter(h => h.team === 1 - T0).map(row).join('')}</table>`;
}

/* ---------------- HUD ---------------- */
function buildTeams() {       // the portraits beside the score: whoever is on the map now
  const me = G.player;
  for (const [id, T] of [['tmA', myT()], ['tmE', 1 - myT()]]) $(id).innerHTML = G.wd && id === 'tmE' ? dfnTiles() : G.heroes.filter(h => h.team === T).map(h => `<div class="tp${h === me ? ' me' : ''}" data-id="${h.id}" title="${esc(h.name)}"><img src="${portrait(h.key, h.skin)}" alt=""><i></i><span></span></div>`).join('');
  UI.tps = Array.from(document.querySelectorAll('.tp')).map(el => ({ el, h: G.heroes.find(h => h.id === +el.dataset.id), hp: -1, tx: null }));
  UI.tls = G.wd ? Array.from(document.querySelectorAll('#tmE .tl')).map(el => ({ el, i: +el.dataset.l, n: -1, w: -1 })) : null; $('app').classList.toggle('dfn', !!G.wd); delete UI.last.wvId; $('wcE').firstChild.textContent = G.wd ? 'Waves' : 'Red';       // (Wave Defense: the three lanes)
}
/* One word under each skill button for the sort of thing it does, read out of what is said of it; no two the same if it can be helped. */
const TAG_OF = [[/shield/i, 'Shield'], [/stun|root|thr(ow|own)[a-z]* .{0,40}(air|back)|knock|drag|pull|taunt|freez|frozen|petrif|silenc|tether|held fast|pinned/i, 'CC'], [/\bheal(s|ed|ing)?\b|\bmends?\b|\bmending\b|restores/i, 'Heal'], [/\bdash|\bleap|\bblink|reappear|step in|\bcharge forward|\brush|\blunge|\bvault|run forward|step into/i, 'Dash'], [/unseen|vanish|invisib/i, 'Stealth'], [/around|all enemies|every enemy|area|circle|ring|wave|storm|ground|rain/i, 'AOE'], [/slow/i, 'Slow'], [/faster|speed|more damage/i, 'Buff']];
/* (what is said of a skill can mislead: these are told outright, by the skill's place in the list; a second row for the other form) */
const TAG_SET = { rook: ['Slow', 'Shield', 'AOE'], vex: ['Slow', 'Blink', 'Burst'], kiri: ['CC', 'CC', 'Morph', 'Dash', 'AOE', 'Morph'], orin: ['Shield', 'Slow', 'CC'], thorn: ['CC', 'Slow', 'AOE'], sorrel: ['Stealth', 'CC', 'Burst'], halvar: ['CC', 'Dash', 'Morph', 'Burst', 'Dash', 'Burst'], odile: ['Blink', 'Heal', 'Buff'], senka: ['Burst', 'Dash', 'Blind'], sari: ['Slow', 'Heal', 'AOE'], golgoth: ['CC', 'Heal', 'AOE'], nerith: ['Heal', 'CC', 'AOE'], sable: ['Burst', 'CC', 'Burst', 'Slow'], ravel: ['CC', 'Burst', 'Steal'] };
function skillTags(h) {
  { const T = TAG_SET[h.key]; if (T) { const o = {}; for (const i of slotsOf(h)) o[i] = T[(h.form && T.length > 3 ? 3 : 0) + i] || ''; if (h.st) o[2] = 'Stolen'; return o; } }
  const out = {}, had = new Set(); for (const i of slotsOf(h)) { const s = skDef(h, i); let d = ''; try { d = s.desc(1); } catch (e) { d = ''; } const all = TAG_OF.filter(([r]) => r.test(s.name + '. ' + d)).map(q => q[1]); if (!all.includes('AOE') && s.ind && s.ind.t === 'circle') all.push('AOE'); out[i] = all.find(q => !had.has(q)) || (had.has('Burst') ? all[0] : 'Burst') || 'Burst'; had.add(out[i]); } return out;
}
/* The three skill buttons, for the form the hero is in now. A two-form hero's buttons are redrawn each time she changes. */
const skForm = h => h.st ? h.st.key + h.st.ix + (h.st.f ? 'f' : '') : h.form;       // what the buttons are drawn for: his form; or, Ravel, what he has stolen
function skillButtons() {
  const me = G.player, look = me.look, f4 = four(me);
  $('bS4').hidden = !f4; if (!f4) $('u4').hidden = true; $('pad').classList.toggle('sk4', f4);       // (a fourth skill's button, on W, is there only for a hero with one: the others make room for it)
  const tags = skillTags(me);
  for (const i of slotsOf(me)) {
    const s = skDef(me, i), c = me.def.forms && look.heron ? (i === 2 ? (me.form ? look.heron : look.tiger) : me.form ? look.tiger : look.heron) || s.c : skinColor(me.key, me.skin, i), b = $('bS' + i);
    b.innerHTML = sign(s) + `<span class="cd"></span><span class="cdn"></span><span class="pips">${'<i></i>'.repeat(s.max)}</span>` + `<span class="key">${SK_KEYS[i]}</span><span class="lb">${tags[i]}</span>`; b.style.setProperty('--c', c); b.setAttribute('aria-label', s.name);
    b.classList.remove('armed', 'held', 'st3', 'nd', 'full', 'nond', 'cg', 'cg0'); delete b.dataset.n; delete UI.last.nd; delete UI.last['cg' + i]; if (s.two) b.insertAdjacentHTML('beforeend', sign(s.two, '', 'alt'));       // what the button shows while its second cast waits
    if (s.three) b.insertAdjacentHTML('beforeend', sign(s.three, '', 'alt alt3'));       // and its third
    if (s.chain) b.insertAdjacentHTML('beforeend', `<span class="chn">${'<i></i>'.repeat(s.chain)}</span>`);       // a chain: one pip a press
  }
  for (const k in UI.last) if (/^[a-zA-Z]+[0124]$/.test(k)) delete UI.last[k];       // everything remembered about those buttons is stale
}
/* A passive with two tempers (Miel's hive: tending or stinging): which it is in is a badge on the portrait of the status plate. */
function moodTag(h) {
  const ps = h && !h.dead ? h.def.passive : null, md = ps && ps.moods, k = md ? h.id * 4 + ps.mood(h) : ps && ps.dusk && h.pv.dusk ? -2 : -1; if (UI.last.mood === k) return; UI.last.mood = k;       // (-2: Senka, unseen)
  const el = $('stMood'), bt = $('bMd'), tg = k >= 0 && !!ps.toggle && G.kit >= 22 && h === G.player; el.hidden = k === -1; bt.hidden = !tg; if (k === -1) return;
  if (k === -2) { el.style.setProperty('--c', ps.c); el.innerHTML = sign(ps); el.title = 'Unseen'; el.setAttribute('aria-label', ps.name + ': unseen. You are mending, quicker, and gathering needles'); return; }
  const m = md[k & 3], c = heroLook(h.key, h.skin)[m.look] || ps.c; el.style.setProperty('--c', c); el.innerHTML = sign(m); el.title = m.name; el.setAttribute('aria-label', ps.name + ': ' + m.name);
  if (tg) { const o = md[1 - (k & 3)]; bt.style.setProperty('--c', c); bt.innerHTML = sign(m) + '<span class="key">X</span>'; bt.setAttribute('aria-label', `${m.name}. Press to change to ${o.name}`); bt.title = `${m.name} (press for ${o.name})`; }
}
function doMood() { const me = G.player, ps = me && me.def.passive; if (UI.paused || UI.ended || !ps || !ps.toggle || G.kit < 22) return; if (!act(A_MOOD)) snd('deny'); }       // the temper of a passive that has two, changed
function buildHud() {
  const me = G.player, d = me.def;
  $('stImg').src = portrait(me.key, me.skin); $('stPort').dataset.ms = G.practice ? 0 : msTier(msLv(me.key));
  const btn = (id, ic, c, key, extra) => { $(id).innerHTML = (typeof ic === 'string' ? icon(ic) : sign(ic)) + (extra || '') + (key ? `<span class="key">${key}</span>` : ''); $(id).style.setProperty('--c', c); };
  skillButtons(); UI.last.form = skForm(me); $('stMp').classList.toggle('focus', !!d.energy); $('stMp').title = d.energy ? 'Focus' : 'Mana';       // (a hero with Focus for mana: the bar is amber)
  const sp = SPELLS[me.spell]; btn('bSp', sp, sp.c, 'F', '<span class="cd"></span><span class="cdn"></span><span class="lb">' + sp.name + '</span>'); $('bSp').setAttribute('aria-label', sp.name);
  btn('bHl', MEND.ic, '#ffffff', 'G', '<span class="cd"></span><span class="cdn"></span><span class="lb">Regen</span>'); $('bHl').setAttribute('aria-label', MEND.name + ': ' + MEND.desc);
  $('bIt').hidden = true; $('bIt').classList.remove('live', 'idle'); UI.last.itk = null;
  const ps = d.passive && d.passive.stacks; $('bAtk').classList.remove('charged');
  btn('bRc', 'home', '#ffffff', 'B', '<span class="lb">Recall</span>'); $('bRc').hidden = !!G.brawl; $('kda').title = G.wd ? 'Foes you have slain' : 'Kills / Deaths / Assists';       // (no going home in a brawl)
  btn('bAtk', 'sword', '#fff', 'Space', ps ? `<span class="pips stk">${'<i></i>'.repeat(ps)}</span>` : ''); delete UI.last.mood; btn('bMin', 'pawn', '#e8f0ee', 'C'); btn('bTur', 'tower', '#e8f0ee', 'V');
  $('btnPause').innerHTML = icon('pause'); $('btnPrac').innerHTML = icon('target') + '<span>Practice</span>'; $('coin').innerHTML = icon('coin', '#f2c14e');
  document.querySelectorAll('.x').forEach(b => b.innerHTML = icon('x'));
  $('stItems').innerHTML = '<div class="slot"></div>'.repeat(6);
  buildTeams();
}
/* A passive with a gauge of its own (Vance's Pressure): a third bar on the plate, between the mana and the experience, in the colour of
   his look, lit when it is full. */
function gaugeBar(h) {
  const g = h.def.passive && h.def.passive.gauge, el = $('stPr');
  if (!g) { if (UI.last.prOn !== 0) { UI.last.prOn = 0; el.hidden = true; } return; }
  if (UI.last.prOn !== h.id + 1) { UI.last.prOn = h.id + 1; el.hidden = false; el.style.setProperty('--c', skinColor(h.key, h.skin, 0)); UI.last.prK = -1; }
  const v = h.dead ? 0 : Math.min(g, h.pv.pr || 0), k = Math.round(v / g * 250);
  if (UI.last.prK !== k) { UI.last.prK = k; el.firstChild.style.transform = `scaleX(${(k / 250).toFixed(3)})`; el.classList.toggle('full', v >= g); }
}
function setTxt(id, v) { if (UI.last[id] !== v) { UI.last[id] = v; $(id).textContent = v; } }
/* The top row sorts itself out by measuring, whatever the screen, the fonts and the figures: the scoreboard sits in the middle when there is room
   between the minimap and the buttons at the right; if not it slides towards the freer side, then gives up size (small tiles), then the team
   portraits, and last the K / D / A plate. Run when a match starts, when the window changes, and when a figure gains a digit. */
const TOP_FITS = [[], ['tB'], ['tC'], ['tB', 'tC'], ['tB', 'tC', 'tD'], ['tB', 'tE'], ['tB', 'tE', 'tD'], ['tA'], ['tA', 'tB'], ['tA', 'tB', 'tD']], TOP_CLS = ['tA', 'tB', 'tC', 'tD', 'tE'], TOP_GAP = 10, TOP_SLIDE = 40;       // it would sooner shrink than sit far off the middle, and sooner have small portraits than none
function fitTop() {
  if (UI.state === 'menu' || RP.on) return;
  const cl = $('app').classList, c = $('topC'), r = $('topR'), m = $('mmWrap');
  cl.remove(...TOP_CLS); c.style.left = '';
  if (!c.offsetWidth || !r.offsetWidth) return;
  const mid = c.offsetLeft, port = cl.contains('port');       // (the upright layout anchors the scoreboard beside the minimap by itself: there it only has to fit)
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < TOP_FITS.length; i++) {       // first a place near the middle; failing that, any place at all
    cl.remove(...TOP_CLS); for (const k of TOP_FITS[i]) cl.add(k);
    if (port) { if (c.offsetLeft + c.offsetWidth <= r.offsetLeft - TOP_GAP || i === TOP_FITS.length - 1) return; continue; }
    const w = c.offsetWidth, lo = m.offsetLeft + m.offsetWidth + TOP_GAP, hi = r.offsetLeft - TOP_GAP, x0 = mid - w / 2, x = clamp(x0, lo, Math.max(lo, hi - w));
    if (w <= hi - lo && (pass || Math.abs(x - x0) <= TOP_SLIDE) || pass && i === TOP_FITS.length - 1) { c.style.left = Math.abs(x - x0) < 0.5 ? '' : Math.round(x + w / 2) + 'px'; return; }
  }
}
function setCls(el, c, on, key) { if (UI.last[key] !== on) { UI.last[key] = on; el.classList.toggle(c, on); } }
/* Riverback's blessing, under the clock: which one, whose, and how long until the next Riverback comes up and ends it. me: the
   player (nobody, when bots are watched). His own side's is marked as his, or as lost if he has been slain since. */
function boonChip(me) {
  const B = G.boon, el = $('boon'), id = B ? B.kind * 100 + B.team * 10 + (me ? (me.team !== B.team ? 0 : me.boon ? 1 : 2) : 3) : -1;
  if (UI.last.boon !== id) {
    UI.last.boon = id; el.hidden = !B; if (!B) return;
    const d = TURTLES[B.kind], who = !me ? TEAM_SAY[B.team] : me.team !== B.team ? 'Enemy' : me.boon ? 'Yours' : 'Lost';
    el.className = !me ? (B.team === BLUE ? 'a' : 'e') : me.team !== B.team ? 'e' : me.boon ? 'a' : 'a lost'; el.style.setProperty('--bc', d.c);
    el.title = d.boon + ': ' + d.say + '. It lasts until the next Riverback surfaces; a hero who is slain loses it, except the one who slew Riverback.';
    el.innerHTML = `<i></i><b>${esc(d.short)}</b><em>${who}</em><span id="boonT"></span>`; UI.last.boonT = null;
  }
  if (B) setTxt('boonT', fmtTime(Math.max(0, G.epic.turtleT)));
}
function updateHud(dt) {
  const me = G.player;
  setTxt('gold', Math.floor(me.gold)); if (!dfnHud()) { setTxt('scA', G.kills[me.team]); setTxt('scE', G.kills[1 - me.team]); } setTxt('clock', fmtTime(G.t)); boonChip(me);
  if (G.practice) { const P = G.practice, live = G.t - P.last < 3, tx = P.n ? `Practice · ${live ? 'burst' : 'last burst'} <b>${Math.round(P.sum).toLocaleString('en-US')}</b> damage in ${Math.max(0.1, P.last - P.t0).toFixed(1)}s` + (P.free ? ' · no cooldowns' : '') : 'Practice' + (P.free ? ' · no cooldowns' : ' · hit a dummy to measure a burst'); if (UI.last.pi !== tx) { UI.last.pi = tx; $('pracInfo').innerHTML = tx; } }
  { const f = me.flurry && !me.dead && me.flurry.n > 0 && me.flurry.until > G.t ? me.flurry.n : 0; if (UI.last.fl !== f) { UI.last.fl = f; const b = $('bAtk'); b.classList.toggle('fl', f > 0); if (f) b.dataset.n = f; else delete b.dataset.n; } }       // fast attacks in hand: the attack button says how many
  const kda = G.wd ? me.stats.cs + ' slain' : `${me.kills} / ${me.deaths} / ${me.assists}`; setTxt('kda', kda); setTxt('stLv', me.level);
  const tk = kda.length * 100 + (G.wd ? $('scA').textContent.length * 10 + $('scE').textContent.length : ('' + G.kills[BLUE]).length * 10 + ('' + G.kills[RED]).length); if (UI.last.tk !== tk && !RP.on) { UI.last.tk = tk; fitTop(); }       // a figure gained a digit: the top row is measured again
  const hp = Math.max(0, me.hp), hpF = hp / me.maxHp;
  $('stHp').firstChild.style.transform = `scaleX(${hpF.toFixed(3)})`; $('stMp').firstChild.style.transform = `scaleX(${(me.mp / me.maxMp).toFixed(3)})`;
  $('stXp').firstChild.style.transform = `scaleX(${me.level >= 15 ? 1 : (me.xp / xpNeed(me.level)).toFixed(3)})`; gaugeBar(me);
  const hs = Math.ceil(hp) + ' / ' + Math.round(me.maxHp), ms = Math.floor(me.mp) + ' / ' + Math.round(me.maxMp);
  if (UI.last.hs !== hs) { UI.last.hs = hs; $('stHp').lastChild.textContent = hs; } if (UI.last.ms !== ms) { UI.last.ms = ms; $('stMp').lastChild.textContent = ms; }
  const ik = me.items.join(',');
  if (UI.last.ik !== ik) { UI.last.ik = ik; $('stItems').innerHTML = Array.from({ length: 6 }, (_, i) => me.items[i] ? `<div class="slot ii${ITEMS[me.items[i]].part ? ' part' : ''}" title="${esc(ITEMS[me.items[i]].name)}">${sign(ITEMS[me.items[i]], ITEMS[me.items[i]].c)}</div>` : '<div class="slot"></div>').join(''); if (!$('shop').hidden) renderShop(); }
  // skills
  if (UI.tp) tpDraw();
  { const f = skForm(me); if (UI.last.form !== f) { skillButtons(); UI.last.form = f; $('tip').hidden = true; } }
  for (const i of four(me) ? HUD5 : HUD4) {
    const b = $(i === 3 ? 'bSp' : 'bS' + i), sp = i === 3, s = sp ? SPELLS[me.spell] : skDef(me, i), lv = sp ? 1 : skLv(me, i);
    const re = sp || me.dead ? null : recastOf(me, i) || (chainHold(me, i) ? me.re[i] : null);       // its next cast is waiting (or, in a chain, about to be): the button is lit, shows what it will do and how long is left
    const ram = !sp && i === 2 && me.form && me.def.forms.beast && me.pv.sky ? { t: Math.max(0, me.pv.bt - G.t) } : null;       // the Stormhorn with its leap spent: the button shows how long he is the ram yet
    const qs = !sp && i === 2 && me.def.kneel ? hasBuff(me, 'quick') : null;       // Quicksilver running: the button shows how long of it is left, and only then its cooldown
    const lp = !sp && i === 2 && me.def.needle ? hasBuff(me, 'lampless') : null;       // the lamps are out: the button shows how long of it is left, and only then its cooldown
    const hold = ram || qs || lp || (!sp && i === 0 && me.def.lethal && me.camo ? hasBuff(me, 'camo') : null);       // under her cape: the button shows how long of that is left, and only then its cooldown
    const cd = hold ? hold.t : re ? 0 : sp ? me.spellCd : me.cds[i], full = ram ? BEAST_T : qs ? Math.max(QS_T, qs.t) : lp ? NIGHT_T : hold ? CAMO_T : sp ? s.cd : i === 2 && me.def.steal ? Math.max(me.pv.cdF || 1, me.cds[2]) : skillCd(s, Math.max(1, lv)) * (1 - me.cdr);
    if (!sp && i === 2 && me.def.steal) { const T = me.st && !me.st.used ? me.st : null, w = T ? Math.round(clamp((T.until - G.t) / ST_T, 0, 1) * 50) / 50 : -1; setCls(b, 'held', !!T, 'hd'); if (UI.last.hdw !== w) { UI.last.hdw = w; if (w >= 0) b.style.setProperty('--w', w); } }       // (Ravel: what he holds, and for how long yet)
    if (!sp && i === 2 && me.def.kneel) setCls(b, 'on', !!qs, 'on' + i);
    if (!sp && i === 2 && me.def.needle) setCls(b, 'on', !!lp, 'on' + i);
    if (!sp && i === 0 && me.def.needle) { const n = me.dead || lv < 1 ? -1 : Math.min(NEEDLE_MAX, me.pv.nd | 0); if (UI.last.nd !== n) { UI.last.nd = n; b.classList.toggle('nd', n >= 0); b.classList.toggle('full', n >= NEEDLE_MAX); b.classList.toggle('nond', n === 0); if (n >= 0) b.dataset.n = n; else delete b.dataset.n; } }       // Senka's needles: how many he holds, on the button that throws them
    if (!sp) {       // a skill that keeps more than one cast ready (his Silk Tether): how many are, on the corner of its button, and how near the next one is to being back
      const cg = me.dead || lv < 1 ? -1 : chargesLeft(me, i), q = cg < 0 ? 0 : me.chg[i] > 0 ? Math.round(clamp(1 - me.chT[i] / (skillCd(s, lv) * (1 - me.cdr)), 0, 1) * 24) : 24, key = cg < 0 ? -1 : cg * 32 + q;
      if (UI.last['cg' + i] !== key) { UI.last['cg' + i] = key; b.classList.toggle('cg', cg >= 0); b.classList.toggle('cg0', cg === 0); if (cg >= 0) { b.dataset.n = cg; b.style.setProperty('--q', (q / 24).toFixed(3)); } else if (b.classList.contains('nd') === false && i !== 3) delete b.dataset.n; }
    }
    if (!sp && i === 0 && me.def.kneel) setCls(b, 'on', !!(me.gw && me.gw.back), 'on' + i);       // in the glass, meaning to step out where she went in
    if (!sp && me.def.lethal) setCls(b, 'on', i === 0 ? !!hold : i === 2 && !!me.snipe, 'on' + i);
    if (!sp && i === 2 && me.def.forms && me.def.forms.beast) setCls(b, 'on', !!ram, 'on' + i);
    setCls(b, 'sent', netPending(i), 'sn' + i);       // pressed in a networked match, and not done yet
    const p = cd > 0 ? clamp(cd / full, 0, 1) : 0, pk = Math.round(p * 100);
    if (!sp && s.chain) { const st = re ? re.n - 1 : 0, key = st * 2 + (re ? 1 : 0); if (UI.last['ch' + i] !== key) { UI.last['ch' + i] = key; b.classList.toggle('st3', !!re && re.n === 3); const pp = b.lastElementChild.children; for (let j = 0; j < pp.length; j++) pp[j].className = j < st ? 'f' : j === st && re ? 'n' : ''; } }       // how many cuts are made, and which is next
    if (!sp) { setCls(b, 'armed', !!re, 'ar' + i); if (re) { const w = Math.round(clamp((re.until - G.t) / (re.span || (re.span = re.until - G.t)), 0, 1) * 50) / 50; if (UI.last['w' + i] !== w) { UI.last['w' + i] = w; b.style.setProperty('--w', w); } } }
    if (UI.last['p' + i] !== pk) { UI.last['p' + i] = pk; b.children[1].style.setProperty('--p', p.toFixed(3)); }
    const n = cd > 0 ? (cd < 1 ? cd.toFixed(1) : String(Math.ceil(cd))) : '';
    if (UI.last['n' + i] !== n) { UI.last['n' + i] = n; b.children[2].textContent = n; }
    if (!sp) {
      setCls(b, 'locked', lv < 1, 'lk' + i); setCls(b, 'nomana', lv > 0 && !re && cd <= 0 && me.mp < skillCost(s, lv), 'nm' + i);
      if (UI.last['lv' + i] !== lv) { UI.last['lv' + i] = lv; const pp = b.children[3].children; for (let j = 0; j < pp.length; j++) pp[j].className = j < lv ? 'f' : ''; }
      const cl = canLevel(me, i) && !me.dead; if (UI.last['up' + i] !== cl) { UI.last['up' + i] = cl; $('u' + i).hidden = !cl; }
    }
  }
  { const ib = me.dead ? null : hasBuff(me, 'inspire'), n = ib ? ib.n : 0; if (UI.last.insp !== n) { UI.last.insp = n; const b = $('bSp'); b.classList.toggle('live', n > 0); if (n > 0) b.dataset.n = n; else delete b.dataset.n; } }       // Inspire: the attacks it has left
  {       // the built-in heal, and what a stacking passive has gathered
    const b = $('bHl'), cd = me.healCd, p = cd > 0 ? clamp(cd / MEND.cd, 0, 1) : 0, pk = Math.round(p * 100), n = cd > 0 ? String(Math.ceil(cd)) : '';
    if (UI.last.hlp !== pk) { UI.last.hlp = pk; b.children[1].style.setProperty('--p', p.toFixed(3)); } if (UI.last.hln !== n) { UI.last.hln = n; b.children[2].textContent = n; }
    setCls(b, 'idle', cd <= 0 && (me.dead || me.hp >= me.maxHp - 1), 'hli');
    const ps = me.def.passive && me.def.passive.stacks;
    moodTag(me);
    if (ps) { const k = me.dead ? 0 : Math.min(ps, me.pv.n || 0); if (UI.last.stk !== k) { UI.last.stk = k; const pp = $('bAtk').querySelector('.stk').children; for (let j = 0; j < pp.length; j++) pp[j].className = j < k ? 'f' : ''; $('bAtk').classList.toggle('charged', k >= ps); } }
    else if (me.def.passive && me.def.passive.gauge) { const k = !me.dead && (me.pv.pr || 0) >= me.def.passive.gauge; if (UI.last.stk !== k) { UI.last.stk = k; $('bAtk').classList.toggle('charged', k); } }       // a full gauge: the next attack is the one that spends it
  }
  {       // the pressed item: its button is only there while one is in the bag
    const k = activeItem(me), b = $('bIt');
    if (UI.last.itk !== k) {
      UI.last.itk = k; b.hidden = !k; delete UI.last.itp; delete UI.last.itn; delete UI.last.itl;
      if (k) { const it = ITEMS[k]; b.innerHTML = sign(it) + '<span class="cd"></span><span class="cdn"></span><span class="key">Z</span>'; b.style.setProperty('--c', it.c); b.setAttribute('aria-label', it.name + ': ' + it.act.name); b.classList.remove('live');
        if (!UI.hints.act) { UI.hints.act = 1; hint(it.name + ': press its button left of your skills' + (UI.touch ? '' : ' (Z)') + ' in a fight. For ' + it.act.dur[0] + ' seconds nothing can stun, root or slow you.', 9); } }
    }
    if (k) {
      const A = ITEMS[k].act, cd = me.actCd, on = me.dead ? null : hasBuff(me, 'unshaken'), p = cd > 0 && !on ? clamp(cd / A.cd, 0, 1) : 0, pk = Math.round(p * 200), n = on || cd <= 0 ? '' : String(Math.ceil(cd));
      if (UI.last.itp !== pk) { UI.last.itp = pk; b.children[1].style.setProperty('--p', p.toFixed(3)); }
      if (UI.last.itn !== n) { UI.last.itn = n; b.children[2].textContent = n; }
      setCls(b, 'live', !!on, 'itl'); if (on) { const w = Math.round(clamp(on.t / on.dur, 0, 1) * 50) / 50; if (UI.last.itw !== w) { UI.last.itw = w; b.style.setProperty('--w', w); } }
      setCls(b, 'idle', cd <= 0 && !on && (me.dead || me.stunT > 0), 'iti');
    }
  }
  // quick buy
  const pk = prioItem(me), nb = pk ? stepTo(me, pk) : nextStep(me), can = !!nb, wait = !can && pk ? prioWait(me, pk) : '', shut = !!G.brawl && !!me.out, qk = shut ? 'shut' : can ? nb + ':' + itemPrice(me, nb) + (pk ? '*' : '') : wait ? pk + '|' + wait : '';       // towards the item the player put first, if any
  if (UI.last.qk !== qk) { UI.last.qk = qk; const q = $('quick'); q.hidden = !can && !wait && !shut; q.classList.toggle('shut', shut); q.classList.toggle('wait', !shut && !can && !!wait); q.classList.toggle('prio', !!pk); q.dataset.k = can ? nb : '';
    if (shut) { q.innerHTML = `<span class="ii">${icon('lock')}</span><span>Shop shut<br><small>opens when you fall</small></span>`; q.setAttribute('aria-label', 'The shop is shut out here. It opens again when you fall. Opens the shop to look'); }
    else if (can) { const it = ITEMS[nb], pr = itemPrice(me, nb); q.innerHTML = `<span class="ii">${sign(it, it.c)}</span><span>${esc(it.name)}<br><small>${it.part ? 'Part' : pr < it.cost ? 'Forge' : 'Buy'} · ${pr}g</small></span>`; q.setAttribute('aria-label', `Buy ${it.name} for ${pr} gold`); }
    else if (wait) { const it = ITEMS[pk]; q.innerHTML = `<span class="ii">${sign(it, it.c)}</span><span>${esc(it.name)}<br><small>${wait}</small></span>`; q.setAttribute('aria-label', `${it.name}, your priority: ${wait}. Opens the shop`); } }
  if (G.brawl) { const st = me.dead ? 2 : me.out ? 1 : 0, was = UI.last.bw; if (was !== st && !(st === 0 && UI.last.dead)) { UI.last.bw = st; if (was === 2 && st === 0) hint('The shop is open until you step out of the circle.', 5); else if (was === 0 && st === 1 && !UI.hints.bwOut) { UI.hints.bwOut = 1; hint('The base is shut behind you, and the shop with it. Both open again when you fall.', 6); } } }
  if (can && !shut && !UI.hints.buy && !(UI.hintT > 0)) { UI.hints.buy = 1; hint('You can afford ' + ITEMS[nb].name + (nb !== wantItem(me) ? ', a part of ' + ITEMS[wantItem(me)].name : '') + '. Tap the gold chip under your purse to buy it.', 7); }       // (said once, when nothing else is being said: the first thing a match says is where to go)
  if (!UI.hints.mood && !(UI.hintT > 0) && G.t > 12 && !$('bMd').hidden) { UI.hints.mood = 1; hint(`${me.def.passive.name}: the temper is yours to choose. The round button above your ultimate (or the X key) changes between Tending, for stronger heals and shields, and Stinging, for stronger damage.`, 10); }       // (once a match, like the one above)
  // team portraits: health and respawn timers (enemy health only while they are in sight)
  for (const p of UI.tps) {
    const h = p.h, tx = h.dead ? String(Math.ceil(h.respawnT)) : '';
    if (h.team === me.team || h.dead || h.vis[me.team]) { const f = h.dead ? 0 : Math.round(h.hp / h.maxHp * 25) / 25; if (p.hp !== f) { p.hp = f; p.el.style.setProperty('--h', f); } }
    if (p.tx !== tx) { p.tx = tx; p.el.lastChild.textContent = tx; p.el.classList.toggle('dead', h.dead); }
  }
  // death & low hp
  const dead = me.dead && !G.over, shown = dead && !RP.on;
  if (UI.last.dead !== shown) { UI.last.dead = shown; $('dead').hidden = !shown; if (shown) { const rc = me.recap; $('deadBy').textContent = rc ? recapLine(rc) : ''; delete UI.last.cr; $('hint').hidden = true; UI.hintT = 0; } }
  if (shown) { setTxt('deadT', Math.ceil(me.respawnT)); const cr = canReplay(); if (UI.last.cr !== cr) { UI.last.cr = cr; $('btnReplay').disabled = !cr; } }
  if (RP.on) { const c = RP.clip, len = Math.max(0.1, c.t1 - RP.from), pk = Math.round(clamp((RP.t - RP.from) / len, 0, 1) * 200) / 200, tl = c.death - RP.t, tx = tl > 0.05 ? '-' + tl.toFixed(1) + 's' : 'slain';
    if (UI.last.rpp !== pk) { UI.last.rpp = pk; $('rpl').style.setProperty('--p', pk); } setTxt('rplT', tx); }
  const vc = RP.on ? 'rp' : dead ? 'dead' : hpF < 0.3 ? 'low' : ''; if (UI.last.vc !== vc) { UI.last.vc = vc; $('vig').className = vc; }
  if (!UI.hints.plate && !G.plateOff && !me.dead) for (const s of G.turrets) if (s.plate > 0 && s.team !== me.team && !s.dead && hyp(s.x - me.x, s.y - me.y) < 880) { UI.hints.plate = 1; hint('Gold plating: every hit you land on this turret pays you gold. It is gone at 5:00.', 8); break; }
  if (me.sp > 0 && me.level > 1 && !UI.hints.lv) { UI.hints.lv = 1; hint(UI.touch ? 'Level up! Tap a gold + to improve a skill.' : 'Level up! Tap a gold + (or press 1, 2, 3) to improve a skill.', 6); }
  tickBanners(dt);
  UI.refreshT -= dt;
  if (UI.refreshT <= 0) { UI.refreshT = 0.5; if (!$('board').hidden) $('boardT').innerHTML = boardHtml(false); if (!$('shop').hidden) syncShop(); }
}
function tickBanners(dt) {       // banners & hints
  if (UI.bannerT > 0) { UI.bannerT -= dt; if (UI.bannerT <= 0) $('announce').innerHTML = ''; }
  if (UI.bannerT <= 0.5 && UI.banners.length) { const b = UI.banners.shift(), T0 = myT(), duel = b.k && b.v ? `<div class="duel"><img class="${b.k.team === T0 ? 'a' : 'e'}" src="${portrait(b.k.key, b.k.skin)}" alt="">${icon('sword')}<img class="${b.v.team === T0 ? 'a' : 'e'} out" src="${portrait(b.v.key, b.v.skin)}" alt=""></div>` : ''; $('announce').innerHTML = `${duel}<div class="big" style="color:${b.c}">${esc(b.big)}</div>${b.sub ? `<div class="sub">${esc(b.sub)}</div>` : ''}`; UI.bannerT = 2.4; }
  if (UI.hintT > 0) { UI.hintT -= dt; if (UI.hintT <= 0) $('hint').hidden = true; }
}
/* ---------------- death recap and replay ---------------- */
const DTY = { magic: ['Magic', 'var(--dv-magic)'], phys: ['Physical', 'var(--dv-phys)'], true: ['True', 'var(--dv-true)'] }, DTY_ORDER = ['magic', 'phys', 'true'];
const fmtN = v => Math.round(v).toLocaleString('en-US'), pct = (v, t) => t > 0 ? Math.round(v / t * 100) + '%' : '0%', ago = d => d < 0.05 ? '0.0s' : '-' + d.toFixed(1) + 's';
function recapData(rc) {       // the log summed up: by damage type, by who dealt it (largest first), and under each by what it was
  const hits = rc.log.filter(e => !e.cc), holds = rc.log.filter(e => e.cc), by = { magic: 0, phys: 0, true: 0 }, groups = new Map(); let tot = 0, abs = 0;
  for (const e of hits) {
    tot += e.a; abs += e.abs; by[e.ty] += e.a;
    const gk = e.wk === 'hero' ? 'h' + e.wid : e.wk + ':' + e.who; let g = groups.get(gk);
    if (!g) { g = { wk: e.wk, who: e.who, key: e.key, skin: e.skin, a: 0, by: { magic: 0, phys: 0, true: 0 }, ab: new Map() }; groups.set(gk, g); }
    g.a += e.a; g.by[e.ty] += e.a;
    let ab = g.ab.get(e.n); if (!ab) { ab = { n: e.n, ic: e.ic, a: 0, hits: 0, crits: 0, by: { magic: 0, phys: 0, true: 0 } }; g.ab.set(e.n, ab); }
    ab.a += e.a; ab.hits++; if (e.crit) ab.crits++; ab.by[e.ty] += e.a;
  }
  const src = [...groups.values()].sort((a, b) => b.a - a.a); for (const g of src) g.ab = [...g.ab.values()].sort((a, b) => b.a - a.a);
  return { hits, holds, tot, abs, by, src, span: hits.length ? rc.t - hits[0].t : 0 };
}
const slayerName = k => k.wk === 'hero' || k.wk === 'monster' ? k.who : k.wk === 'minion' ? (k.who === 'Minions' ? 'a minion' : 'the ' + k.who) : k.who === 'Turret' ? 'a turret' : 'the ' + k.who.replace(/^The /, '').toLowerCase();
function recapLine(rc) { const d = recapData(rc); return 'Slain by ' + slayerName(rc.killer) + (d.tot >= 1 ? ' · ' + fmtN(d.tot) + ' damage in ' + Math.max(0.1, d.span).toFixed(1) + 's' : ''); }
function whoPic(w, cls) { return w.wk === 'hero' && w.key ? `<img src="${portrait(w.key, w.skin)}" alt="">` : `<span class="ii">${icon(w.wk === 'turret' ? (w.who === 'Turret' ? 'tower' : 'home') : w.wk === 'minion' ? 'pawn' : w.wk === 'monster' ? 'claws' : 'skull')}</span>`; }
/* one whole split into its damage types: a thin bar with nothing written on it, the figures in the text beside it */
function segBar(by, total, thin, widthPct) {
  const parts = DTY_ORDER.filter(k => by[k] > 0.5), say = parts.map(k => `${DTY[k][0]} ${fmtN(by[k])} (${pct(by[k], total)})`).join(', ');
  return `<div class="seg${thin ? ' thin' : ''}" role="img" aria-label="${esc(say)}"${widthPct != null ? ` style="width:${Math.max(3, widthPct).toFixed(1)}%"` : ''}>` + parts.map(k => `<i style="flex:${Math.max(1, Math.round(by[k]))} 1 0;background:${DTY[k][1]}" title="${DTY[k][0]}: ${fmtN(by[k])} (${pct(by[k], total)})"></i>`).join('') + '</div>';
}
function holdText(e) { return e.cc === 'tether' ? `Tethered for ${e.d.toFixed(1)}s` : e.cc === 'dark' ? `In the dark for ${e.d.toFixed(1)}s` : e.cc === 'taunt' ? `Taunted for ${e.d.toFixed(1)}s` : e.cc === 'air' ? `Thrown into the air for ${e.d.toFixed(1)}s` : e.cc === 'stun' ? `Stunned for ${e.d.toFixed(1)}s` : e.cc === 'root' ? `Rooted for ${e.d.toFixed(1)}s` : e.cc === 'pull' ? 'Pulled off your feet' : `Slowed by ${Math.round(e.p * 100)}% for ${e.d.toFixed(1)}s`; }
function recapHtml(rc) {
  const d = recapData(rc), k = rc.killer, cr = rc.credit, as = rc.assists, top = d.src.length ? d.src[0].a : 1;
  const helpers = as.map(a => a.who), who = k.wk === 'hero' ? k.who : k.wk === 'minion' && k.who === 'Minions' ? 'A minion' : k.who;
  const sub = [cr ? 'the kill went to ' + cr.who : '', helpers.length ? 'with ' + (helpers.length > 1 ? helpers.slice(0, -1).join(', ') + ' and ' + helpers[helpers.length - 1] : helpers[0]) : ''].filter(Boolean).join(' · ');
  let h = `<div class="rc-top"><div class="rc-k">${whoPic(k)}<div><small>Slain by</small><b>${esc(who)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div>`
    + `<div class="rc-n"><b>${fmtN(d.tot)}</b><small>damage in ${Math.max(0.1, d.span).toFixed(1)}s · at ${fmtTime(rc.t)} · level ${rc.level}</small></div></div>`;
  if (d.tot < 1) return h + '<p class="rc-note">Nothing was recorded in the ten seconds before this death.</p>';
  h += segBar(d.by, d.tot, false) + '<ul class="rc-leg">' + DTY_ORDER.filter(t => d.by[t] > 0.5).map(t => `<li><i class="sw" style="background:${DTY[t][1]}"></i>${DTY[t][0]}<b>${fmtN(d.by[t])}</b>${pct(d.by[t], d.tot)}</li>`).join('') + '</ul>';
  h += '<h3>Who dealt it</h3><div class="rc-src">' + d.src.map(g => {
    const rows = g.ab.map(a => { const ts = DTY_ORDER.filter(t => a.by[t] > a.a * 0.08); return `<li><span class="ii">${sign(a)}</span><span class="an">${esc(a.n)}<em>${a.hits > 1 ? '×' + a.hits : ''}${a.crits ? ' · ' + (a.crits > 1 ? a.crits + ' crits' : 'crit') : ''}</em></span><span class="ty">${ts.map(t => `<i class="sw" style="background:${DTY[t][1]}"></i>`).join('')}${ts.map(t => DTY[t][0]).join(' + ')}</span><b>${fmtN(a.a)}</b></li>`; }).join('');
    return `<div class="rc-row"><div class="hd">${whoPic(g)}<b>${esc(g.who)}</b><span class="fig"><b>${fmtN(g.a)}</b>${pct(g.a, d.tot)}</span></div>${segBar(g.by, g.a, true, g.a / top * 100)}<ul class="rc-ab">${rows}</ul></div>`;
  }).join('') + '</div>';
  if (d.holds.length) {       // the same hold by the same skill is said once, with its time added up
    const m = new Map(); for (const e of d.holds) { const key = e.cc + '|' + e.wid + '|' + e.n + '|' + Math.round(e.p * 100); const o = m.get(key); if (o) o.d += e.d; else m.set(key, Object.assign({}, e)); }
    h += '<h3>What held you</h3><ul class="rc-cc">' + [...m.values()].map(e => `<li>${holdText(e)}${e.who ? ` <span>by ${esc(e.who)}${e.n ? ' · ' + esc(e.n) : ''}</span>` : ''}</li>`).join('') + '</ul>';
  }
  if (d.abs >= 1) h += `<p class="rc-note">Your shields soaked ${fmtN(d.abs)} of it.</p>`;
  h += `<div class="rc-act"><button class="btn sm go" id="rcReplay"${canReplay() ? '' : ' disabled'}>Watch replay</button><button class="btn sm" id="rcMore" aria-expanded="false">Blow by blow</button></div>`;
  h += '<table class="rc-log" id="rcLog" hidden><thead><tr><th>When</th><th>From</th><th>What</th><th>Type</th><th class="r">Damage</th><th class="r">Health left</th></tr></thead><tbody>' + rc.log.map(e => e.cc
    ? `<tr class="hold"><td>${ago(rc.t - e.t)}</td><td>${esc(e.who || '')}</td><td colspan="4">${holdText(e)}${e.n ? ' · ' + esc(e.n) : ''}</td></tr>`
    : `<tr><td>${ago(rc.t - e.t)}</td><td>${esc(e.who)}</td><td>${esc(e.n)}${e.crit ? ' (crit)' : ''}</td><td><i class="sw" style="background:${DTY[e.ty][1]}"></i>${DTY[e.ty][0]}</td><td class="r">${fmtN(e.a)}</td><td class="r">${fmtN(e.hp)}</td></tr>`).join('') + '</tbody></table>';
  return h;
}
function openRecap() { const rc = G.player && G.player.recap; if (!rc || UI.ended) { snd('deny'); return; } if (UI.paused) closeModal('pause'); $('rcBody').innerHTML = recapHtml(rc); UI.recapN = rc.n; openModal('recap'); $('rcBody').scrollTop = 0; snd('ui'); }
/* The replay can be watched while waiting to respawn (cut at the front so that it ends in time), and at any time in practice. */
function replayAvail() { const me = G.player; return G.practice ? 1e9 : me.dead ? me.respawnT - 0.6 : 0; }
function canReplay() { const c = REC.clip, me = G.player; return !!(c && me && c.n === me.deaths && !RP.on && !UI.ended && !G.over && replayAvail() >= 2.5); }
function startReplay() {
  if (!canReplay()) { snd('deny'); return; }
  const rc = G.player.recap; V.slayer = rc ? rc.killer.wid || (rc.credit ? rc.credit.wid : 0) : 0;
  for (const m of ['shop', 'board', 'pause', 'prac', 'recap']) if (!$(m).hidden) closeModal(m);
  clearInput(); V.peek = null; V.showRange = false; UI.pan = null; replayStart(REC.clip, G.practice ? null : replayAvail());
  $('app').classList.add('rp'); $('rpl').hidden = false; $('rpl').style.setProperty('--d', clamp((RP.clip.death - RP.from) / Math.max(0.1, RP.clip.t1 - RP.from), 0, 1).toFixed(3)); delete UI.last.rpp; snd('ui');
}
function endReplay() { if (!RP.on) return; replayStop(); $('app').classList.remove('rp'); $('rpl').hidden = true; fitTop(); }       // the top row was not measured while the replay had the screen
function banner(big, sub, c, k, v) { UI.banners.push({ big, sub, c: c || '#fff', k, v }); if (UI.banners.length > 4) UI.banners.splice(0, UI.banners.length - 4); }
function hint(t, dur) { if (UI.last.dead) return; $('hint').textContent = t; $('hint').hidden = false; UI.hintT = dur; }       // not while the death overlay holds the middle of the screen
const MULTI = ['', '', 'Double kill', 'Triple kill', 'Quadra kill', 'Penta kill'];
function drainEvents() {
  const me = G.player, byId = id => G.heroes.find(h => h.id === id), T0 = myT(); sayEv();
  for (const e of G.events) {
    try { annEv(e); } catch (x) { /* the match goes on without it */ }
    if (e.t === 'kill') {
      const v = byId(e.victim), k = byId(e.killer), allyKill = v.team !== T0;
      const fe = document.createElement('div'); fe.className = 'fe';
      fe.innerHTML = (k ? `<span class="${k.team === T0 ? 'a' : 'e'}" style="display:flex;align-items:center;gap:5px"><img src="${portrait(k.key, k.skin)}" alt="">${k === me ? 'You' : esc(k.name)}</span>` : `<span style="color:var(--mute)">${esc(slainBy(e))}</span>`) + icon('sword') + `<span class="${v.team === T0 ? 'a' : 'e'}" style="display:flex;align-items:center;gap:5px">${v === me ? 'You' : esc(v.name)}<img src="${portrait(v.key, v.skin)}" alt=""></span>`;
      const f = $('feed'); f.appendChild(fe); while (f.children.length > 4) f.removeChild(f.firstChild); setTimeout(() => fe.remove(), 6000);
      const col = allyKill ? '#46b4ff' : '#ff5d5d';
      if (e.first) banner('First blood', k ? `${k === me ? 'You' : k.name} drew first blood` : '', col, k, v);
      else if (e.multi >= 2) banner(MULTI[Math.min(e.multi, 5)], k === me ? 'You are on fire' : k.name, col, k, v);
      else if (v === me) banner('You have been slain', k ? 'by ' + k.name : G.wd && e.by ? 'by ' + slainBy(e).replace(/^The /, 'the ') : '', '#ff5d5d', k, v);
      else if (k === me) banner('Enemy slain', 'You took down ' + v.name, '#5fe08a', k, v);
      else if (e.shutdown) banner('Shut down', v.name + "'s streak is over", col, k, v);
      else if (e.streak === 3 || e.streak === 5 || e.streak >= 7) banner(e.streak >= 7 ? 'Unstoppable' : e.streak === 5 ? 'Rampage' : 'Killing spree', k === me ? 'You' : k.name, col, k, v);
      else if (k) banner(allyKill ? 'Enemy slain' : 'Ally slain', `${k.name} took down ${v === me ? 'you' : v.name}`, col, k, v);
      else if (G.wd && !allyKill) { banner('Ally slain', `${v.name} fell in the ${DFN_LANES[v.pos] ? DFN_LANES[v.pos].name.toLowerCase() : 'fight'}`, col); annSay('slain_ally'); }
      if (k === me || e.assists.includes(me.id)) snd('kill'); if (k === me) msKill(me);
    } else if (dfnEv(e) || gildEv(e)) { /* told */ }
    else if (e.t === 'turret') banner(e.team === T0 ? 'Turret lost' : 'Turret destroyed', (e.lane === 'mid' ? 'Mid' : e.lane === 'top' ? 'Top' : 'Bottom') + ' lane' + (e.tier === 3 ? ' · base exposed' : ''), e.team === T0 ? '#ff5d5d' : '#46b4ff');
    else if (e.t === 'rush') banner('The walls weaken', 'Turrets and crystals take more damage from here on', '#f2c14e');
    else if (e.t === 'night') { const h = byId(e.by); snd('dark'); banner(e.team === T0 ? 'The lamps are out' : 'Night falls on them', e.team === T0 ? 'You see only what is near you' : (h && h !== me ? h.name + ': t' : 'T') + 'hey see only what is near them', '#a99bf0'); }
    else if (e.t === 'left') { const h = byId(e.id); if (h && h !== me) banner(h.name + ' has left', 'A bot plays on in ' + (h.team === T0 ? 'your' : 'their') + ' place', '#f2c14e'); }
    else if (e.t === 'spawn' && e.kind != null) { const d = TURTLES[e.kind]; banner(d.name + ' has surfaced', 'Upper river · slay it for ' + d.say, d.c); }       // (one of Riverback's kinds, KIT_V 48)
    else if (e.t === 'epic' && e.kind != null) { const d = TURTLES[e.kind]; banner(d.name + ' slain', (e.team === T0 ? 'Your team gains ' : 'The enemy gains ') + d.say, e.team === T0 ? '#46b4ff' : '#ff5d5d'); }
    else if (e.t === 'spawn') banner(e.which === 'lord' ? 'The Shardlord wakes' : 'Riverback has surfaced', e.which === 'lord' ? 'Slay it in the lower river to make it march for you' : 'Upper river · gold and experience for the whole team', '#c070ff');
    else if (e.t === 'epic') banner(e.which === 'lord' ? 'Shardlord slain' : 'Riverback slain', (e.team === T0 ? 'Your team' : 'The enemy') + ' claims the reward', e.team === T0 ? '#46b4ff' : '#ff5d5d');
    else if (e.t === 'lordSummon') banner(e.team === T0 ? 'The Shardlord marches for you' : 'The Shardlord marches against you', (e.lane === 'mid' ? 'Mid' : e.lane === 'top' ? 'Top' : 'Bottom') + ' lane', e.team === T0 ? '#46b4ff' : '#ff5d5d');
    else if (e.t === 'plateWarn') banner('Plating falls in 30 seconds', 'Last gold on the outer turrets', '#f2c14e');
    else if (e.t === 'plateOff') { if (e.n) banner('The gold plating is gone', 'Outer turrets stand bare from here on', '#f2c14e'); }
    else if (e.t === 'ace' && !G.duel) banner(e.team === T0 ? 'Enemy team wiped out' : 'Your team was wiped out', e.team === T0 ? 'Push now' : '', e.team === T0 ? '#f2c14e' : '#ff5d5d');
    else if (e.t === 'call' && e.team === T0 && !G.practice) { const tx = callText(e); if (tx) { feedLine(`<span class="a" style="display:flex;align-items:center;gap:5px">${icon('flag')}Team</span><span>${esc(tx)}</span>`, 7000); if (!UI.hints.call) { UI.hints.call = 1; hint('Your team has made a call: ' + tx.toLowerCase() + '. Calls show at the right. Go along and you are counted in.', 8); } } }
  }
  G.events.length = 0;
}
function feedLine(html, ms) { const fe = document.createElement('div'); fe.className = 'fe'; fe.innerHTML = html; const f = $('feed'); f.appendChild(fe); while (f.children.length > 4) f.removeChild(f.firstChild); setTimeout(() => fe.remove(), ms || 6000); }
/* what a team's call is, in a few words (from the call itself, or from the event that announced it) */
const LANE_SAY = { top: 'top', mid: 'mid', bot: 'bottom' };
function callText(c) {
  const L = LANE_SAY[c.lane] || '', who = c.tgt ? c.tgt.name : c.who;
  switch (c.type) {
    case 'gank': return 'Ganking ' + L + (who ? ': ' + who : '');
    case 'counter': return 'Answering a gank ' + L;
    case 'lord': return !G.epic.lord ? 'Setting up for the Shardlord' : c.phase === 'gather' ? 'Gathering for the Shardlord' : 'Taking the Shardlord';
    case 'turtle': return !G.epic.turtle ? 'Setting up for Riverback' : c.phase === 'gather' ? 'Gathering for Riverback' : 'Taking Riverback';
    case 'contest': return c.steal ? 'Going for the steal on Riverback' : 'Contesting ' + (c.which === 'lord' ? 'the Shardlord' : 'Riverback');
    case 'siege': return 'Sieging ' + L;
    case 'push': return 'Pushing ' + L;
    case 'regroup': return 'Falling back together';
    case 'defend': return 'Defending ' + L + ' against the Shardlord';
  }
  return '';
}

/* ---------------- shop ---------------- */
const CATS = ['For you', 'Attack', 'Magic', 'Defense', 'Boots'];
/* One item in the shop: the item itself (tap to buy; what is still owed after the parts in the bag), and under it either the parts
   it is forged from (each its own button) or, for a part, what it builds into. */
/* ---------------- an item put first ----------------
   UI.prio: the key of the item the player has marked in the shop (the Prioritize button on its card, or two presses on a card that
   cannot be bought yet), or null. While it is set the quick-buy chip works towards that item instead of the recommended build: the
   item itself once it can be paid for, until then its dearest part that can (as nextStep does for the build); with nothing of it
   in reach the chip stays up, dimmed, saying how much gold is still missing. Buying the item ends it, marking it again takes it
   back, another item takes its place, and a new match starts without one. It is the player's own note: the sim knows nothing of it. */
function prioItem(me) {       // the marked item, for as long as it is still to be had
  const k = UI.prio; if (!k) return null; const it = ITEMS[k];
  if (!it || (!it.part && heldOf(me, k) > (UI.prioN || 0))) { UI.prio = null; return null; }       // (one more of it than when it was marked: it has been had. Holding one already was no bar to marking it: another may be what is wanted)
  return k;
}
function heldOf(me, k) { let n = 0; for (const q of me.items) if (q === k) n++; return n; }
function prioBlocked(me, k) { const it = ITEMS[k]; return !!it.boots && me.items.some(q => ITEMS[q].boots && !(it.from || []).includes(q)); }       // a second pair of boots is never to be had
function stepTo(me, k) {       // the purchase towards item k that can be made now, or null
  if (canBuy(me, k)) return k;
  if (me.items.length >= 6) return null; let best = null;
  for (const c of missingParts(me, k)) if (canBuy(me, c) && (!best || ITEMS[c].cost > ITEMS[best].cost)) best = c;
  return best;
}
function wantItem(me) { return prioItem(me) || nextBuild(me); }
function wantStep(me) { const k = prioItem(me); return k ? stepTo(me, k) : nextStep(me); }
function prioWait(me, k) {       // nothing of it can be bought yet: what the chip says meanwhile
  const u = recipeUse(me, k), parts = missingParts(me, k); if (me.items.length - u.used.length >= 6 && (me.items.length >= 6 || !parts.length)) return 'Bag full';
  let c = u.price; if (me.items.length < 6) for (const q of parts) c = Math.min(c, ITEMS[q].cost);
  return Math.max(1, Math.ceil(c - me.gold)) + 'g to go';
}
function prioToggle(k) {
  const me = G.player, it = ITEMS[k]; if (!me || !it || UI.state !== 'play') return;
  if (UI.prio === k) UI.prio = null;
  else if (prioBlocked(me, k)) { snd('deny'); return; }
  else { UI.prio = k; UI.prioN = heldOf(me, k); }
  snd('ui'); UI.last.qk = null;
  if (!$('shop').hidden) { const y = $('items').closest('.body').scrollTop; renderShop(); $('items').closest('.body').scrollTop = y; }
}
const AGAIN_MS = 5000;       // how long the question stands
function againArmed(k) { const a = UI.again; return !!a && a.k === k && performance.now() - a.t < AGAIN_MS; }
function bought(k) { if (k === UI.prio) UI.prio = null; UI.tap2 = null; UI.again = null; }       // (a marked part is marked until it is bought once)
function itemCard(k) {
  const it = ITEMS[k];
  const rc = it.from ? `<div class="rc">${it.from.map(c => `<button class="pt" data-k="${c}" aria-label="Buy ${esc(ITEMS[c].name)}"><span class="ii">${sign(ITEMS[c], ITEMS[c].c)}</span><span>${esc(ITEMS[c].name)}</span><i></i></button>`).join('')}<small>+ ${it.fee} gold to forge</small></div>`
    : it.into ? `<div class="rc"><small>Builds into ${it.into.map(c => esc(ITEMS[c].name)).join(', ')}</small></div>` : '';
  return `<div class="itw${it.part ? ' part' : ''}" data-k="${k}"><button class="it" data-k="${k}"><span class="ii">${sign(it, it.c)}<span class="ow" hidden></span></span><b>${esc(it.name)}</b><span class="pr"></span><span class="st">${itemStatText(it).join(' · ')}${it.p ? `<em>${esc(it.p)}</em>` : ''}${it.act ? `<em class="act"><u>Press</u> ${esc(it.act.name)}: ${esc(it.act.desc)} ${it.act.cd}s cooldown.</em>` : ''}</span>${it.part ? '' : '<span class="ag" hidden></span>'}</button>${rc}<button class="pri" data-p="${k}" aria-pressed="false">${icon('star')}<span>Prioritize</span></button></div>`;
}
/* The four that answer the other side (KIT_V 27), those of them that suit this hero: the one that withers by the kind of damage it
   deals, and for whoever stands in front, the two of the defence. */
function counterItems(me) { const cls = me.cls || me.def.cls, out = [(me.def.magic || 0) >= 0.5 ? 'cinderbrand' : 'glaive']; if (cls === 'Tank' || cls === 'Fighter' || cls === 'Support') out.push('bulwark', 'hauberk'); return out; }
function renderShop() {
  const me = G.player;
  $('cats').innerHTML = CATS.map(c => `<button class="chip plain" data-c="${c}" aria-pressed="${c === UI.shopCat}">${c}</button>`).join('');
  $('inv').innerHTML = Array.from({ length: 6 }, (_, i) => { const k = me.items[i]; return k ? `<button class="slot ii${ITEMS[k].part ? ' part' : ''}" data-i="${i}" data-s="Sell ${Math.round(ITEMS[k].cost * 0.6)}" aria-label="Sell ${esc(ITEMS[k].name)}" title="${esc(ITEMS[k].name)}">${sign(ITEMS[k], ITEMS[k].c)}</button>` : '<div class="slot ii"></div>'; }).join('') + '<p>Tap one of your items twice to sell it for 60% of its price. Parts are used up when you forge the item they belong to. One pair of boots only.</p>';
  const pk = prioItem(me), how = '<p class="note">Press an item to buy it. To have one first that you cannot pay for yet, press its <b>Prioritize</b> or press the item twice: the gold chip under your purse then works towards it before anything else.</p>';
  if (UI.shopCat === 'For you') $('items').innerHTML = (pk ? '<p class="note">Put first: the gold chip under your purse works towards this before the rest of your build.</p>' + itemCard(pk) : '')
    + '<p class="note">Your recommended build, in order. Buy the parts as you can afford them: each one comes off the price of the item it belongs to. To have another item first, press its <b>Prioritize</b> or press the item twice.</p>' + (me.bld || me.def.build).filter(k => k !== pk).map(itemCard).join('')
    + Object.keys(ITEMS).filter(k => ITEMS[k].act && !(me.bld || me.def.build).includes(k) && k !== pk).map(k => '<p class="note">Not in your build, but any hero can carry it: the one item you press.</p>' + itemCard(k)).join('')
    + '<p class="note">Not in your build either: answers to the other side. Against a side that heals or shields a lot, an item that withers them (what heals them heals 40% less, and their shields are 40% weaker); against quick hands, the Leaden Hauberk.</p>' + counterItems(me).filter(k => k !== pk).map(itemCard).join('');
  else { const all = Object.keys(ITEMS).filter(k => ITEMS[k].cat === UI.shopCat), parts = all.filter(k => ITEMS[k].part), full = all.filter(k => !ITEMS[k].part); $('items').innerHTML = how + '<h3>Parts</h3>' + parts.map(itemCard).join('') + '<h3>Complete items</h3>' + full.map(itemCard).join(''); }
  syncShop();
}
function syncShop() {
  { const s = $('shopShut'), on = !!G.brawl && !!G.player.out; if (s.hidden === on) s.hidden = !on; }
  const me = G.player, nb = wantItem(me), ns = wantStep(me), pk = prioItem(me); setTxt('shopGold', Math.floor(me.gold) + ' gold');
  document.querySelectorAll('#items .itw').forEach(w => {
    const k = w.dataset.k, it = ITEMS[k], held = it.part ? 0 : heldOf(me, k), own = held > 0, done = own && !!it.boots, can = canBuy(me, k), price = itemPrice(me, k), b = w.firstChild, pr = b.querySelector('.pr');       // (own: a complete item of which one at least is in the bag; it can be bought again all the same)
    w.classList.toggle('own', own); w.classList.toggle('done', done); w.classList.toggle('can', can); w.classList.toggle('no', !can && !done); w.classList.toggle('rec', k === nb || k === ns); b.disabled = done; w.classList.toggle('prio', k === pk); { const q = w.querySelector('.pri'), on = k === pk; q.hidden = done; if (q.getAttribute('aria-pressed') !== String(on)) { q.setAttribute('aria-pressed', String(on)); q.lastChild.textContent = on ? 'Priority' : 'Prioritize'; } }
    const txt = done ? 'Owned' : price < it.cost ? `<s>${it.cost}</s>${price}` : String(it.cost); if (pr.innerHTML !== txt) pr.innerHTML = txt;
    { const ow = b.querySelector('.ow'), t = own && !done ? '\u00d7' + held : ''; if (ow.textContent !== t) ow.textContent = t; ow.hidden = !t; if (t) ow.setAttribute('aria-label', 'You have ' + held); }
    { const ag = b.querySelector('.ag'); if (ag) { const arm = againArmed(k), t = arm ? (can ? 'You have ' + (held === 1 ? 'one' : held) + '. Press again to buy another: its numbers add up; its passive, Move Speed and penetration count once.' : '') : ''; if (ag.textContent !== t) ag.textContent = t; ag.hidden = !t; w.classList.toggle('again', !!t); } }
    if (it.from) { const have = me.items.slice(); w.querySelectorAll('.pt').forEach(c => { const ck = c.dataset.k, i = have.indexOf(ck), has = i >= 0 || done; if (i >= 0) have.splice(i, 1); c.classList.toggle('have', has); c.classList.toggle('can', !has && canBuy(me, ck)); c.classList.toggle('next', !has && ck === ns && k === nb); c.disabled = has; const t = has ? '✓' : String(ITEMS[ck].cost), e = c.lastChild; if (e.textContent !== t) e.textContent = t; }); }
  });
}
function openModal(id) { for (const m of ['shop', 'board', 'pause', 'prac', 'recap']) if (m !== id) $(m).hidden = true; $(id).hidden = false; if (id === 'prac') renderPrac(); if (id === 'shop') { UI.again = null; renderShop(); } if (id === 'board') $('boardT').innerHTML = boardHtml(false); if (id === 'pause') { const me = UI.state === 'play' ? G.player : null, net = !!NET.M; UI.paused = true; $('btnGfx').textContent = 'Graphics: ' + GFX_NAMES[V.q]; $('btnGlow').textContent = 'Glow: ' + GLOW_NAMES[POST.glow]; $('pauseH').textContent = net ? 'Menu' : 'Paused'; $('btnResume').textContent = net ? 'Back to the match' : 'Resume'; $('pauseNet').hidden = !net; if (net) $('pauseNet').innerHTML = netPauseNote(); $('btnLastRecap').hidden = !(me && me.recap); $('pauseSkWrap').hidden = !me; $('rowAimCam').hidden = !me; $('btnQuit').textContent = me ? 'Leave match' : 'Stop watching'; $('pauseWd').hidden = !(UI.state === 'watch' && !UI.pb); wdShow(); $('panNote').textContent = me ? 'How far the view travels when you drag the battlefield. Drag towards what you want to see; let go to return.' : 'How far the view travels when you drag the battlefield. Drag towards what you want to see.'; if (me) $('pauseSk').innerHTML = skillsHtml(me.def, i => Math.max(1, me.sk[slotOf(i)])); $('btnSound').textContent = UI.mute ? 'Sound off' : 'Sound on'; $('btnGfx').textContent = 'Graphics: ' + GFX_NAMES[V.q]; $('btnCam').textContent = 'Camera: ' + camName(); showCamPrefs(); } clearInput(id !== 'pause'); }
function setPan(v, save) { UI.panK = clamp(Math.round(v / PAN_STEP) * PAN_STEP, PAN_MIN, PAN_MAX); showCamPrefs(); if (save) prefs(true); }
function showCamPrefs() { const s = $('slPan'), v = +UI.panK.toFixed(2); s.style.setProperty('--f', ((UI.panK - PAN_MIN) / (PAN_MAX - PAN_MIN)).toFixed(4)); s.setAttribute('aria-valuenow', v); s.setAttribute('aria-valuetext', v + ' times'); $('outPan').textContent = v + '×'; $('btnPanDn').disabled = UI.panK <= PAN_MIN; $('btnPanUp').disabled = UI.panK >= PAN_MAX; const b = $('btnAimCam'); b.textContent = 'Aim camera: ' + (UI.aimCam ? 'On' : 'Off'); b.setAttribute('aria-pressed', String(UI.aimCam)); }
function closeModal(id) { $(id).hidden = true; if (id === 'pause') UI.paused = false; }

/* ---------------- screen frame: phones always play in landscape ----------------
   A phone held upright gets the whole game turned a quarter turn (it is then held sideways like any MOBA), whatever the device's own
   rotation lock or the app showing this page does. Everything that reads the screen goes through lpt/lrect, which answer in the
   game's own frame. */
const LAND = { on: false, flip: false, w: 0, h: 0, W0: 0, H0: 0 };      // flip: turned the other way round, for phones held with the top to the right
function isPhone() { const m = window.matchMedia; return !!(m && (m('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && m('(hover: none)').matches))); }
function layoutApp() {
  const app = $('app'), st = app.style, W0 = window.innerWidth || document.documentElement.clientWidth, H0 = window.innerHeight || document.documentElement.clientHeight;
  const on = isPhone() && H0 > W0 * 1.02;
  LAND.on = on; LAND.W0 = W0; LAND.H0 = H0; LAND.w = on ? H0 : W0; LAND.h = on ? W0 : H0;
  if (on) { st.position = 'fixed'; st.left = st.top = '0'; st.width = H0 + 'px'; st.height = W0 + 'px'; st.transformOrigin = '0 0'; st.transform = LAND.flip ? `translate(0,${H0}px) rotate(-90deg)` : `translate(${W0}px,0) rotate(90deg)`; }
  else st.position = st.left = st.top = st.width = st.height = st.transformOrigin = st.transform = '';
  st.setProperty('--vw', LAND.w / 100 + 'px'); st.setProperty('--vh', LAND.h / 100 + 'px');
  const mk = Math.min(1.6, LAND.w / 1500, LAND.h / 800); st.setProperty('--mk', (mk > 1.05 ? mk : 1).toFixed(3)); app.classList.toggle('xl', mk > 1.05);       // a screen larger than a laptop's: the lobby is made that much larger (see .xl)
  const c = app.classList; c.toggle('land', on); c.toggle('flip', on && LAND.flip); c.toggle('ts', HAS_TOUCH); c.toggle('ph', isPhone()); if ($('btnFlip')) $('btnFlip').hidden = !on; c.toggle('w1180', LAND.w <= 1180); c.toggle('w940', LAND.w <= 940); c.toggle('w820', LAND.w <= 820); c.toggle('w720', LAND.w <= 720); c.toggle('h460', LAND.h <= 460); c.toggle('h680', LAND.h <= 680); c.toggle('h340', LAND.h <= 340); c.toggle('port', LAND.h > LAND.w);
}
function lpt(cx, cy, out) { if (!LAND.on) { out.x = cx; out.y = cy; } else if (LAND.flip) { out.x = LAND.H0 - cy; out.y = cx; } else { out.x = cy; out.y = LAND.W0 - cx; } return out; }      // screen point -> game frame
function lrect(el) {
  const r = el.getBoundingClientRect(); if (!LAND.on) return r;
  return LAND.flip ? { left: LAND.H0 - r.bottom, top: r.left, right: LAND.H0 - r.top, bottom: r.right, width: r.height, height: r.width } : { left: r.top, top: LAND.W0 - r.right, right: r.bottom, bottom: LAND.W0 - r.left, width: r.height, height: r.width };
}

/* One finger or the mouse on a control. On a touch screen every finger is followed on its own through touch events, so a control keeps
   working whatever else is being held; mouse and pen use pointer events. h.down(p, e) may return false to ignore the press;
   p = { id, type, x, y } in the game's frame; then h.move(p) and h.up(p, cancelled). */
const HAS_TOUCH = 'ontouchstart' in window, PRESSES = [];
function press(el, h) {
  const live = new Map(), put = (p, src) => lpt(src.clientX, src.clientY, p); el._press = true; PRESSES.push({ live, h });
  if (HAS_TOUCH) {
    el.addEventListener('touchstart', e => { for (const t of e.changedTouches) { const p = put({ id: 't' + t.identifier, type: 'touch', x: 0, y: 0 }, t); if (h.down(p, e) !== false) live.set(p.id, p); } if (e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchmove', e => { for (const t of e.changedTouches) { const p = live.get('t' + t.identifier); if (p && h.move) h.move(put(p, t), e); } if (e.cancelable) e.preventDefault(); }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { const p = live.get('t' + t.identifier); if (p) { live.delete(p.id); if (h.up) h.up(put(p, t), e.type === 'touchcancel'); } } if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchend', end, { passive: false }); el.addEventListener('touchcancel', end);
  }
  el.addEventListener('pointerdown', e => {
    if (HAS_TOUCH && e.pointerType === 'touch') return;
    const p = put({ id: 'p' + e.pointerId, type: e.pointerType || 'mouse', x: 0, y: 0 }, e); if (h.down(p, e) === false) return;
    live.set(p.id, p); try { el.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
  });
  el.addEventListener('pointermove', e => { const p = live.get('p' + e.pointerId); if (p && h.move) h.move(put(p, e), e); });
  const pend = e => { const p = live.get('p' + e.pointerId); if (p) { live.delete(p.id); if (h.up) h.up(put(p, e), e.type === 'pointercancel'); } };
  el.addEventListener('pointerup', pend); el.addEventListener('pointercancel', pend);
}
/* Touch screens raise `click` for a lone finger only, and scroll natively for a lone finger only: with the stick held, no other button or
   list would answer. Here every finger's tap becomes a click of its own and every finger can scroll a list (with a glide), in either frame. */
function bindTaps() {
  if (!HAS_TOUCH) return;
  const T = new Map(), CLICK = 'button, [data-close], #stItems, a[href], .tp, #stPort'; let lastEl = null, lastT = 0, glide = 0;
  const canScroll = (e, ax) => { const cs = getComputedStyle(e); return ax ? /auto|scroll/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 2 : /auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2; };
  const scrollers = t => { let sy = null, sx = null; for (let e = t; e && e.id !== 'app' && e.nodeType === 1; e = e.parentElement) { if (!sy && canScroll(e, 0)) sy = e; if (!sx && canScroll(e, 1)) sx = e; } return sy || sx ? { sy, sx } : null; };
  document.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) { const sc = e.target.closest && e.target.closest('.sl, #show') ? null : scrollers(e.target); T.set(t.identifier, { el: e.target, x0: t.clientX, y0: t.clientY, moved: false, sc, l: lpt(t.clientX, t.clientY, {}), t: performance.now(), vx: 0, vy: 0 }); if (sc) cancelAnimationFrame(glide); }
    if (e.cancelable) e.preventDefault();       // no browser gesture (zoom, page scroll, long-press menu) may start from inside the game
  }, { passive: false, capture: true });
  document.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      const p = T.get(t.identifier); if (!p) continue;
      if (!p.moved && hyp(t.clientX - p.x0, t.clientY - p.y0) > (p.sc ? 10 : 24)) p.moved = true;       // a thumb in a hurry slides a little: only a list reads that as a scroll
      if (p.sc && p.moved) { const l = lpt(t.clientX, t.clientY, {}), now = performance.now(), dt = Math.max(4, now - p.t), dx = l.x - p.l.x, dy = l.y - p.l.y; if (p.sc.sy) p.sc.sy.scrollTop -= dy; if (p.sc.sx) p.sc.sx.scrollLeft -= dx; p.vx = p.vx * 0.5 + dx / dt * 0.5; p.vy = p.vy * 0.5 + dy / dt * 0.5; p.l = l; p.t = now; }
    }
    if (e.cancelable) e.preventDefault();       // nothing here may pan or zoom the page
  }, { passive: false, capture: true });
  const end = e => {
    for (const t of e.changedTouches) {
      const p = T.get(t.identifier); if (!p) continue; T.delete(t.identifier);
      if (e.type === 'touchcancel') continue;
      if (p.moved) {
        if (p.sc && performance.now() - p.t < 90 && hyp(p.vx, p.vy) > 0.25) {       // let go while moving: glide to a stop
          let vx = p.vx, vy = p.vy, last = performance.now(); const sc = p.sc;
          const run = now => { const dt = Math.min(40, now - last); last = now; if (sc.sy) sc.sy.scrollTop -= vy * dt; if (sc.sx) sc.sx.scrollLeft -= vx * dt; const k = Math.pow(0.9972, dt); vx *= k; vy *= k; if (hyp(vx, vy) > 0.03) glide = requestAnimationFrame(run); };
          glide = requestAnimationFrame(run);
        }
        continue;
      }
      const field = p.el.closest && p.el.closest('input'), act = document.activeElement;       // a field to type in (a player's name): the tap that the game swallowed must still put the cursor there, and a tap elsewhere take it away
      if (field) { if (e.cancelable) e.preventDefault(); field.focus(); continue; }
      if (act && act.tagName === 'INPUT') act.blur();
      const a = p.el.closest && p.el.closest(CLICK), at = document.elementFromPoint(t.clientX, t.clientY), b = at && at.closest(CLICK);
      if (!a || a !== b || a._press) continue;
      if (e.cancelable) e.preventDefault(); lastEl = a; lastT = performance.now(); a.click();
    }
  };
  document.addEventListener('touchend', end, { passive: false, capture: true }); document.addEventListener('touchcancel', end, { capture: true });
  // a finger whose lift never arrived (a system gesture took it, the page lost the screen) must not leave the stick or a button held down
  const sweep = e => {
    const on = new Set(); for (const t of e.touches) on.add('t' + t.identifier);
    for (const pr of PRESSES) for (const [id, p] of pr.live) if (id[0] === 't' && !on.has(id)) { pr.live.delete(id); if (pr.h.up) pr.h.up(p, true); }
    for (const id of T.keys()) if (!on.has('t' + id)) T.delete(id);
  };
  for (const n of ['touchstart', 'touchend', 'touchcancel']) document.addEventListener(n, sweep);
  // a browser that also raises its own click for the same tap must not fire the button twice
  document.addEventListener('click', e => { if (e.isTrusted && lastEl && performance.now() - lastT < 700 && lastEl.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  document.addEventListener('gesturestart', e => e.preventDefault());
}

/* ---------------- input ---------------- */
/* drop whatever is being held. soft = a panel opened over the game (shop, scoreboard): only aiming is dropped, the hero keeps walking under the finger or key that holds it */
/* Teleport is aimed on a map, not on the ground. Pressing it opens the map with every place he can arrive at marked on it (his side's
   turrets, his crystal, his minions); a press on the map takes whichever of them is nearest it. The match goes on meanwhile. */
function tpAnchors() { const me = G.player, out = []; for (const u of G.turrets) if (!u.dead && u.team === me.team) out.push(u); for (const u of G.crystals) if (!u.dead && u.team === me.team) out.push(u); for (const u of G.units) if (u.kind === 'minion' && !u.dead && u.team === me.team) out.push(u); return out; }
function tpNear(x, y) {       // (a thumb is not a pointer: whatever of his is nearest within TP_TAP of the press, and a press inside a turret's ring is that turret though a minion walking past it is nearer)
  let best = null, bd = TP_TAP, st = null, sd = 1e9;
  for (const u of tpAnchors()) { const d = hyp(u.x - x, u.y - y); if (d < bd) { bd = d; best = u; } if (u.kind !== 'minion' && d < sd) { sd = d; st = u; } }
  return st && sd <= (st.kind === 'crystal' ? 380 : 320) ? st : best;
}
const TP_TAP = 900;
function tpOpen() { if (UI.paused || UI.ended || !G.player || G.player.dead) return; UI.tp = { hx: -1, hy: -1, say: '' }; $('tp').hidden = false; $('tip').hidden = true; UI.aimKey = -1; V.aim = null; tpDraw(); }
function tpClose() { if (!UI.tp) return; UI.tp = null; $('tp').hidden = true; }
function tpPoint(p) { const r = lrect($('tpMap')); return { x: clamp((p.x - r.left) / r.width, 0, 1) * W, y: clamp((p.y - r.top) / r.height, 0, 1) * W }; }
function tpTake(p) { const w = tpPoint(p), a = tpNear(w.x, w.y); if (!a) { snd('deny'); return; } tpClose(); doCast(3, a.x, a.y); }
function tpDraw() {
  const cv = $('tpMap'), me = G.player; if (!UI.tp || !me || me.dead || UI.ended || UI.state !== 'play' || me.spellCd > 0 || SPELLS[me.spell].cast !== 'map') { tpClose(); return; }
  const n = cv.width, g = cv.getContext('2d'), k = n / W, q = n / 160, T = me.team, t = performance.now() / 1000, hot = UI.tp.hx >= 0 ? tpNear(UI.tp.hx, UI.tp.hy) : null, c = SPELLS.teleport.c;
  g.setTransform(1, 0, 0, 1, 0, 0); if (V.mmBg) g.drawImage(V.mmBg, 0, 0, n, n); else { g.fillStyle = '#12301f'; g.fillRect(0, 0, n, n); }
  g.fillStyle = 'rgba(4,10,14,0.38)'; g.fillRect(0, 0, n, n);
  for (const s of G.turrets) if (!s.dead && s.team !== T) { g.fillStyle = COL.enemy; g.fillRect(s.x * k - 2.2 * q, s.y * k - 2.2 * q, 4.4 * q, 4.4 * q); }
  for (const h of G.heroes) if (!h.dead && h !== me && (h.team === T || h.vis[T])) { g.fillStyle = tcol(h.team, T); g.beginPath(); g.arc(h.x * k, h.y * k, 3 * q, 0, TAU); g.fill(); }
  for (const u of tpAnchors()) {
    const x = u.x * k, y = u.y * k, mn = u.kind === 'minion', r = (mn ? 1.9 : u.kind === 'crystal' ? 5.5 : 4.2) * q, on = u === hot;
    if (!mn || on) { g.strokeStyle = on ? '#ffffff' : c; g.globalAlpha = on ? 1 : 0.6 + 0.3 * Math.sin(t * 4 + x); g.lineWidth = (on ? 2.6 : 1.5) * Math.max(1, q * 0.7); g.beginPath(); g.arc(x, y, r + (on ? 4.6 : 3) * q, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    g.fillStyle = on ? '#ffffff' : mn ? '#a9d4ff' : c; if (mn) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } else g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.fillStyle = COL.self; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(me.x * k, me.y * k, 4 * q, 0, TAU); g.fill(); g.stroke();
  const say = hot ? 'Arrive at ' + (hot.kind === 'turret' ? 'this turret' : hot.kind === 'crystal' ? 'your crystal' : 'this minion') : 'Choose one of your turrets, your crystal or a minion'; if (UI.tp.say !== say) { UI.tp.say = say; $('tpSay').textContent = say; }
}
const HUD4 = [0, 1, 2, 3], HUD5 = [0, 1, 2, 3, SK_W];       // the buttons the plate keeps up to date: the skills' and the battle spell's (3)
const CANCEL_HOLD = 140;       // ms a button of a skill that is not aimed is held before the plate to call it off is shown (a tap is over sooner, and shows nothing)
function clearInput(soft) {
  tpClose();
  UI.aimKey = -1; UI.sk = null; UI.q = null; V.aim = null; $('cancel').hidden = true; $('cancel').classList.remove('hot'); if (soft) return;
  UI.nav = null; UI.keys = {}; UI.joy.id = null; UI.joy.x = UI.joy.y = 0; UI.mouseAtk = false; UI.atkPtr = 0; if (G && !G.pb) { G.input.atk = false; G.input.mx = G.input.my = 0; }       // (a recording's hands are its own)
  $('joy').classList.add('idle'); $('joyKnob').style.transform = ''; $('joy').style.left = $('joy').style.top = '';
}
function skillOf(i) { const me = G.player; if (i === 3) return SPELLS[me.spell]; const s = skDef(me, i); return stageDef(s, recastOf(me, i) || (chainHold(me, i) ? me.re[i] : null)); }       // what the button would cast right now (or, between two presses of a chain, next)
function skillReady(i) { const me = G.player; if (!me || me.dead || G.over) return false; if (i === 3) return me.spellCd <= 0; if (me.sk[i] > 0 && recastOf(me, i)) return true; return me.sk[i] > 0 && !chainHold(me, i) && me.cds[i] <= 0 && me.mp >= skillCost(skDef(me, i), skLv(me, i)) && !(i === 2 && me.st && me.st.used); }
function doMend() { if (UI.paused || UI.ended) return; if (!act(A_MEND)) snd('deny'); }
function doItem() { if (UI.paused || UI.ended || !G.player) return; if (act(A_ITEM)) $('tip').hidden = true; else snd('deny'); }       // the pressed item
/* where the player's hero is for aiming and for the view: in a networked match, where it is about to be (see netAhead) */
const myX = me => (AH.on && me === G.player ? AH.x : me.x), myY = me => (AH.on && me === G.player ? AH.y : me.y);
function autoTarget(i) {
  const me = G.player, s = skillOf(i), rng = reachOf(s, me) || 300;
  if (s.cast === 'self') return { x: myX(me), y: myY(me) };
  if (s.ai && s.ai.t === 'fling') {       // Ravel's Swing, tapped: down on another of their heroes, if one is near enough, else back towards himself
    const r = recastOf(me, i), m = r && r.tgt; if (m) { let b = null, bd = MR_THROW + 60; for (const e of G.heroes) if (e !== m && e.team !== me.team && !e.dead && e.vis[me.team]) { const d = hyp(e.x - m.x, e.y - m.y); if (d < bd) { bd = d; b = e; } } return b ? { x: b.x, y: b.y } : { x: myX(me), y: myY(me) }; } }
  if (s.ai && s.ai.t === 'heal') { let b = me, bf = me.hp / me.maxHp; for (const p of G.heroes) if (p.team === me.team && !p.dead && hyp(p.x - me.x, p.y - me.y) < rng + 120) { const f = p.hp / p.maxHp; if (f < bf) { bf = f; b = p; } } return { x: b.x, y: b.y }; }
  if (s.ai && s.ai.t === 'comb') { let b = null, bf = 0.68; for (const p of G.heroes) if (p.team === me.team && !p.dead && hyp(p.x - me.x, p.y - me.y) < rng + 120) { const f = p.hp / p.maxHp; if (f < bf) { bf = f; b = p; } } if (b) return { x: b.x, y: b.y }; }       // ground that mends friends and hurts foes: under whoever of hers is hurt most, if anyone is; else on the enemy, as below
  let best = null, bd = 1e9; const pad = s.cast === 'point' ? (s.ind.r || 0) * 0.6 : 80;
  for (const e of G.heroes) if (e.team !== me.team && !e.dead && e.vis[me.team]) { const d = hyp(e.x - me.x, e.y - me.y); if (d <= rng + pad + (s.heroTarget ? 120 : 0) && d < bd) { bd = d; best = e; } }
  if (!best && !s.heroTarget) for (const u of G.units) { if ((u.kind !== 'minion' && u.kind !== 'monster') || !canTarget(me, u)) continue; const d = hyp(u.x - me.x, u.y - me.y); if (d <= rng + pad && d < bd) { bd = d; best = u; } }
  if (best) { const lead = s.ai && s.ai.speed ? bd / s.ai.speed : 0.12; return { x: best.x + best.vx * lead, y: best.y + best.vy * lead }; }
  const d = s.cast === 'point' ? rng * 0.7 : rng, fa = AH.on ? AH.face : me.face; return { x: myX(me) + Math.cos(fa) * d, y: myY(me) + Math.sin(fa) * d };
}
function doCast(i, x, y, dir) {       // dir: the drag it was aimed by, if it was (dragDir)
  if (UI.paused || UI.ended) return; const me = G.player, s0 = skillOf(i), ang = Math.atan2(y - myY(me), x - myX(me));
  if (act(A_CAST, i, x, y)) { castTurn(s0, ang); $('tip').hidden = true; UI.q = null; netPressed(i); if (i === 0 && me.gw && recastOf(me, 0)) snd('ui'); }       // (a press in the glass is her choice of where to step out: a click for it)
  else if (!me.dead && (me.dash || me.leap || me.gw || me.castLock > 0) && skillReady(i)) UI.q = { i, x, y, dir, until: G.t + (me.gw ? 1 : 0.45) };       // busy for a moment (or in the glass): it goes off as soon as he can
  else { snd('deny'); if (i !== 3 && !me.dead && skillReady(i)) { const s = skillOf(i); if (s.needs && !s.needs(me, x, y) && $('hint').hidden) hint(s.needsHint || 'No enemy in reach', 1.2); } }
}
/* A press that comes a moment early is kept and cast the instant it can be, so a combo never drops an input: the second cast of a
   skill pressed while its first is still on the way (the mark has not landed yet), or anything pressed in the middle of a dash.
   mouse: aim where the pointer is when it fires (keyboard), otherwise at the nearest target (touch). */
function soon(i) { const me = G.player; if (!me || me.dead || i === 3 || i > SK_W || me.sk[i] < 1) return false; const r = me.re[i]; return !!(r && r.until > G.t) || (skDef(me, i).two && G.t - me.castT[i] < 0.6) || (me.cds[i] > 0 && me.cds[i] < 0.3); }
function queueCast(i, mouse) { if (!soon(i)) return false; UI.q = { i, mouse, until: G.t + 0.6 }; return true; }
function runQueue() {
  const q = UI.q; if (!q) return; const me = G.player;
  if (G.t > q.until || me.dead || UI.ended) { UI.q = null; return; }
  if (!skillReady(q.i)) return;
  let x = q.x, y = q.y; const s0 = skillOf(q.i);
  if (q.dir) { const t = dragAim(s0, q.dir); if (!t) { UI.q = null; dragNone(); return; } x = t.x; y = t.y; }       // (dragged: the way it was dragged, from where the hero stands now, not at the spot that lay that way when the finger was lifted)
  else if (x == null) { const s = skillOf(q.i); if (s.cast === 'self') { x = me.x; y = me.y; } else if (q.mouse) { const w = s2w(UI.mouse.x, UI.mouse.y); x = w.x; y = w.y; } else { const t = autoTarget(q.i); x = t.x; y = t.y; } }
  const ang = Math.atan2(y - myY(me), x - myX(me));
  if (act(A_CAST, q.i, x, y)) { castTurn(s0, ang); UI.q = null; $('tip').hidden = true; netPressed(q.i); }
}
function castTurn(s, ang) { if (s && s.cast !== 'self' && s.cast !== 'map' && !s.quiet) V.turn = { ang, t: performance.now(), go: null }; }       // (the view keeps the hero turned the way of the cast for its movement: 05e_view)
/* A skill that is dragged goes the way it is dragged, always: never at an enemy who stands some other way.
   dragDir: the drag as a direction on the ground (x, y: one long) and how far out it was taken (k: 0 to 1, for what lands on a
   spot). It is kept as that until the cast goes off, and only then made into a place (dragAim), so that a hero who is in the
   middle of a dash when the finger lifts still casts the way it was pointed.
   A few skills are not aimed at the ground but take hold of somebody: whoever is nearest the spot (Death Mark, Execute, Four
   Rounds), or failing that nearest the hero (Glasswalk), or anyone marked (Thousand Fold). Dragged, they take whoever stands the
   way of the drag (dragPick: within SEEK_A of it, or close beside the line of it), and with nobody that way they are not cast and
   nothing is spent. (Tapped, every skill still finds its own target: autoTarget.) */
const SEEK_A = 0.62, SEEK_W = 130, AIM_EARLY = 0.9;       // AIM_EARLY: so many seconds before a skill is ready its button can already be pressed and dragged; let go in that time, it goes off as soon as it can
function dragDir(p) { const q = camDir(p.ux, p.uy, true), x = q.x, y = q.y, l = hyp(x, y) || 1; return { x: x / l, y: y / l, k: p.k }; }
function seekKind(s) { const t = s.ai && s.ai.t; return s.cast !== 'point' ? null : t === 'fold' ? 'fold' : t === 'target' && s.ai.any ? 'any' : s.heroTarget ? 'hero' : s === SPELLS.retribution ? 'creep' : null; }
function dragPick(s, D) {
  const me = G.player, kind = seekKind(s), rng = reachOf(s, me) || 300, px = myX(me), py = myY(me); let best = null, bs = 1e9;
  for (const u of kind === 'hero' || kind === 'fold' ? G.heroes : G.units) {
    if (u.team === me.team || u.kind === 'turret' || u.kind === 'crystal' || u.kind === 'ward' || (kind === 'creep' && u.kind !== 'monster' && u.kind !== 'minion') || !canTarget(me, u) || (kind === 'fold' && !pmOn(me, u) && !me.def.steal)) continue;
    const dx = u.x - px, dy = u.y - py, d = hyp(dx, dy), along = dx * D.x + dy * D.y, off = Math.abs(dx * D.y - dy * D.x); if (d > rng + 70 || along <= 0) continue;
    const a = Math.atan2(off, along); if (a > SEEK_A && off > SEEK_W) continue;
    const sc = a * 420 + Math.abs(d - rng * D.k) * 0.3 - (kind === 'any' && u.kind === 'hero' ? 140 : 0); if (sc < bs) { bs = sc; best = u; }
  }
  return best;
}
function dragAim(s, D) {       // where a cast of s dragged so is to be aimed, from where the hero stands now; nothing when it needs somebody and nobody is that way
  const me = G.player; if (seekKind(s)) { const u = dragPick(s, D); return u ? { x: u.x, y: u.y, u } : null; }
  const d = (reachOf(s, me) || 300) * (s.cast === 'point' ? Math.max(0.12, D.k) : 1); return { x: myX(me) + D.x * d, y: myY(me) + D.y * d };
}
function dragNone() { snd('deny'); hint('No enemy that way', 1.2); }
function dragCast(i, D) {
  const me = G.player; if (!me || me.dead || UI.paused || UI.ended) return;
  if (!skillReady(i)) { UI.q = { i, dir: D, until: G.t + AIM_EARLY + 0.15 }; return; }       // let go a moment early: it goes that way as soon as it can
  const t = dragAim(skillOf(i), D); if (!t) { dragNone(); return; } doCast(i, t.x, t.y, D);
}
function aimSoon(i) {       // near enough to ready to be aimed already
  const me = G.player; if (!me || me.dead || G.over) return false; if (i === 3) return me.spellCd <= AIM_EARLY;
  return soon(i) || (me.sk[i] > 0 && me.cds[i] <= AIM_EARLY && !chainHold(me, i) && me.mp >= skillCost(skDef(me, i), skLv(me, i)));
}
function showTip(i) {
  const me = G.player, s = skillOf(i), sp = i === 3, lv = sp ? 1 : Math.max(1, skLv(me, i));
  $('tip').innerHTML = `<b>${esc(s.name)}</b>${esc(sp ? s.desc : s.desc(lv))}<small>${sp ? s.cd + 's cooldown' : s.stage ? (s.tag || (s.stage === 3 ? 'Third cast' : 'Second cast')) + ' · free' : `${i === 2 && me.st ? 'Stolen from ' + esc(HEROES[me.st.key].name) + ' · ' : ''}Level ${skLv(me, i)} / ${s.max} · ${skillCost(s, lv)} ${me.def.energy ? 'Focus' : 'mana'} · ${(skillCd(s, lv) * (1 - me.cdr)).toFixed(1)}s cooldown`}</small>`;
  $('tip').hidden = false;
}
function showItemTip() { const k = activeItem(G.player); if (!k) return; const it = ITEMS[k], A = it.act, d = A.dur[Math.min(G.player.actN, A.dur.length - 1)]; $('tip').innerHTML = `<b>${esc(A.name)}</b>${esc(A.desc)}<small>${esc(it.name)} · ${A.cd}s cooldown · no mana · next use lasts ${d}s</small>`; $('tip').hidden = false; }
function showMendTip() { $('tip').innerHTML = `<b>${esc(MEND.name)}</b>${esc(MEND.desc)}<small>${MEND.cd}s cooldown · no mana</small>`; $('tip').hidden = false; }
function bindInput() {
  const cv = $('cv');
  window.addEventListener('contextmenu', e => { if (UI.state !== 'menu') e.preventDefault(); });
  // keyboard
  window.addEventListener('keydown', e => {
    if (UI.state === 'watch') { watchKey(e, e.key.length === 1 ? e.key.toLowerCase() : e.key); return; }
    if (UI.state === 'menu') { if (e.key === 'Escape') { if (!$('news').hidden) { newsClose(); return; } if (!$('reps').hidden) { closeModal('reps'); return; } if (!$('duel').hidden) { $('duel').hidden = true; return; } if (!$('brawl').hidden) { $('brawl').hidden = true; return; } if (!$('dfn').hidden) { $('dfn').hidden = true; return; } if (!$('snd').hidden) { $('snd').hidden = true; return; } } if (SCV.on && UI.mview === 'heroes' && !document.querySelector('.modal:not([hidden])')) scaseKey(e); return; }       // (the Heroes view: the glade has the keys while no sheet is over it)
    if (UI.state !== 'play') return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (loading()) { if (k === 'Escape') loadTip(-1); return; }       // (under the sheet a match begins under, nothing but putting away the spell it is telling)
    if (e.target && e.target.tagName === 'INPUT') return;       // (typing a line to the others)
    if (k === 'Enter' && chatOn() && !UI.ended && !RP.on && !e.repeat) { e.preventDefault(); chatType(e.shiftKey ? 1 : 0); return; }       // Enter: a line to the team (with Shift: to everyone)
    if (RP.on) { if (k === 'Escape' || k === ' ' || k === 'Enter') { e.preventDefault(); endReplay(); } return; }       // a replay only listens for "enough"
    if (k === 'Tab') { e.preventDefault(); if (!UI.boardHold && !UI.ended) { UI.boardHold = true; openModal('board'); } return; }
    if (k === 'Escape') { if (UI.tp) { tpClose(); return; } if (UI.aimKey >= 0) { UI.aimKey = -1; V.aim = null; return; } for (const m of ['shop', 'board', 'pause', 'prac', 'recap']) if (!$(m).hidden) { closeModal(m); return; } if (!UI.ended) openModal('pause'); return; }
    if (UI.ended) return;
    if (k === 'n' && !e.repeat) { if (!$('recap').hidden) closeModal('recap'); else if (G.player.recap) openRecap(); return; }
    if (k === 'p') { $('shop').hidden ? openModal('shop') : closeModal('shop'); return; }
    if (k === 't' && G.practice) { $('prac').hidden ? openModal('prac') : closeModal('prac'); return; }
    if (UI.paused || e.repeat) { if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault(); return; }
    if (UI.touch) { UI.touch = false; document.body.classList.remove('touch'); }
    UI.keys[k] = true;
    const si = k === 'w' ? (four(G.player) ? SK_W : null) : { q: 0, e: 1, r: 2, f: 3 }[k];
    if (si != null) { if (!skillReady(si)) { if (!queueCast(si, true)) snd('deny'); return; } const s = skillOf(si); if (s.cast === 'map') { if (UI.tp) tpClose(); else tpOpen(); } else UI.aimKey = si; return; }       // (a skill that is not aimed is held like the others and goes off when its key is let go: so it too can be called off, by Esc or the right mouse button)
    if (k === '1' || k === '2' || k === '3' || (k === '4' && four(G.player))) { if (act(A_LEVEL, four(G.player) ? [0, SK_W, 1, 2][+k - 1] : +k - 1)) snd('level'); return; }       // (with a fourth skill: 1 to 4 as the keys run, Q W E R)
    if (k === 'b') { act(A_RECALL); return; }
    if (k === 'g') { doMend(); return; }
    if (k === 'z') { doItem(); return; }
    if (k === 'o' && !e.repeat) { cineToggle(); return; }
    if (k === 'x') { doMood(); return; }
    if (k === ' ') { e.preventDefault(); G.input.fresh = true; G.input.atkMode = 0; }
    if (k === 'c') { G.input.fresh = true; G.input.atkMode = 1; } if (k === 'v') { G.input.fresh = true; G.input.atkMode = 2; }
    if (k.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; UI.keys[k] = false;
    if (k === 'Tab') { UI.boardHold = false; closeModal('board'); return; }
    if (UI.state !== 'play') return;
    const si = k === 'w' ? SK_W : { q: 0, e: 1, r: 2, f: 3 }[k];
    if (si != null && UI.aimKey === si) { UI.aimKey = -1; V.aim = null; const w = skillOf(si).cast === 'self' ? G.player : s2w(UI.mouse.x, UI.mouse.y); doCast(si, w.x, w.y); }
  });
  window.addEventListener('blur', () => { if (UI.state === 'play') clearInput(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && UI.state !== 'menu' && !UI.paused && !UI.ended && !NET.M) openModal('pause'); });       // (a networked match cannot be paused: whoever looks away is waited for a few seconds, then a bot plays on for them)
  // mouse on the battlefield
  const canvasDown = e => {
    if (UI.state !== 'play' || UI.paused || UI.ended) return;
    if (e.pointerType === 'mouse') {
      if (e.button !== 0 && e.button !== 2) return;
      if (e.button === 2 && UI.aimKey >= 0) { UI.aimKey = -1; V.aim = null; return; }
      lpt(e.clientX, e.clientY, UI.mouse);
      const w = s2w(UI.mouse.x, UI.mouse.y), me = G.player;
      if (me.dead) return;
      const best = pickTarget(UI.mouse.x, UI.mouse.y, e.button === 2 ? 30 : 64);
      if (e.button === 2 && !best) {          // right-click the ground: walk there
        const g = postFree(nearestWalkable(w.x, w.y), me.r); UI.nav = me.siege && G.kit >= 38 ? { path: [{ x: w.x, y: w.y }], i: 0, sg: true } : { path: planPath(me, g.x, g.y) || [g], i: 0 };       // (Vance at anchor: his guns are pointed there, and he does not set off for it when he stands down)
        fxPing(g.x, g.y); return;
      }
      UI.nav = null; if (e.button === 0) UI.mouseAtk = true; G.input.fresh = true; G.input.atkMode = 0; G.input.tgtHint = best;
    }
  };
  cv.addEventListener('pointerdown', canvasDown);
  window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') lpt(e.clientX, e.clientY, UI.mouse); });
  window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) UI.mouseAtk = false; });
  // joystick: the first finger in the left zone owns the stick until it lifts
  const jz = $('joyZone'), joy = $('joy'), knob = $('joyKnob'), J = UI.joy;
  const setTouch = p => { if (p.type !== 'mouse' && !UI.touch) { UI.touch = true; document.body.classList.add('touch'); } };
  press(jz, {
    down(p, e) {
      if (p.type === 'mouse') { canvasDown(e); return false; }
      setTouch(p); if (J.id != null) return false;
      J.id = p.id; J.cx = p.x; J.cy = p.y; joy.style.left = p.x + 'px'; joy.style.top = p.y + 'px'; joy.classList.remove('idle');
    },
    move(p) {
      if (p.id !== J.id) return; const R = joy.offsetWidth * 0.38 || 50; let dx = p.x - J.cx, dy = p.y - J.cy; const d = hyp(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; } knob.style.transform = `translate(${dx}px,${dy}px)`; joy.style.setProperty('--a', (Math.atan2(dx, -dy) * 57.2958).toFixed(1) + 'deg');
      if (d < R * 0.18) { J.x = J.y = 0; } else { J.x = dx / R; J.y = dy / R; }
    },
    up(p) { if (p.id !== J.id) return; J.id = null; J.x = J.y = 0; knob.style.transform = ''; joy.classList.add('idle'); joy.style.left = ''; joy.style.top = ''; },
  });
  // attack buttons
  [['bAtk', 0], ['bMin', 1], ['bTur', 2]].forEach(([id, mode]) => {
    const b = $(id);
    press(b, {
      down(p) { setTouch(p); UI.atkPtr = p.id; G.input.atkMode = mode; G.input.fresh = true; b.classList.add('on'); },
      up(p) { if (UI.atkPtr === p.id) UI.atkPtr = 0; b.classList.remove('on'); },
    });
  });
  // skills: tap to cast at the nearest target, or drag to aim and let go; let go on the plate that says so, and nothing is cast
  ['bS0', 'bS1', 'bS2', 'bSp', 'bS4'].forEach((id, i) => {
    const b = $(id);
    const track = (k, p) => {       // where the finger is: called as it moves, and once more as it lifts (a flick can be over before it was ever seen to move)
      const dx = p.x - k.x0, dy = p.y - k.y0, d = hyp(dx, dy), self = k.s.cast === 'self';
      if (!k.drag && d > 10 && !self) { k.drag = true; $('cancel').hidden = false; }
      if (self && !k.shown && d > 12) { k.shown = true; $('cancel').hidden = false; }       // (not aimed: nothing is dragged, but the finger has moved, so the place to call it off is shown)
      if (k.drag && d > 4) { const R = Math.max(46, b.offsetWidth); k.ux = dx / d; k.uy = dy / d; k.k = Math.min(1, d / R); }       // (brought back onto the button, it keeps the way it had)
      if (k.drag || k.shown) { const c = lrect($('cancel')); k.cancel = p.x >= c.left - 10 && p.x <= c.right + 10 && p.y >= c.top - 10 && p.y <= c.bottom + 10; $('cancel').classList.toggle('hot', k.cancel); }
    };
    press(b, {
      down(p) {
        setTouch(p); if (UI.sk || UI.paused || UI.ended) return false;
        if (!skillReady(i) && (skillOf(i).cast === 'self' || skillOf(i).cast === 'map' || !aimSoon(i))) { if (!queueCast(i, false)) snd('deny'); return false; }
        if (skillOf(i).cast === 'map') { if (UI.tp) tpClose(); else tpOpen(); return false; }       // (Teleport: not aimed from the button; the map opens)
        UI.sk = { id: p.id, i, s: skillOf(i), x0: p.x, y0: p.y, drag: false, ux: 0, uy: 0, k: 0, cancel: false, t0: performance.now(), shown: false }; b.classList.add('on');
      },
      move(p) { const k = UI.sk; if (k && k.id === p.id) track(k, p); },
      up(p, cancelled) {
        const k = UI.sk; if (!k || k.id !== p.id) return; if (!cancelled) track(k, p); UI.sk = null; b.classList.remove('on'); $('cancel').hidden = true; $('cancel').classList.remove('hot'); V.aim = null;
        if (cancelled || !G.player || G.player.dead || k.cancel) return;       // (let go on the plate: called off, whether it was aimed or not)
        if (k.drag) dragCast(i, dragDir(k)); else if (skillReady(i)) { const t = autoTarget(i); doCast(i, t.x, t.y); } else if (!queueCast(i, false)) UI.q = { i, until: G.t + AIM_EARLY + 0.15 };
      },
    });
    b.addEventListener('mouseenter', () => { if (!UI.touch && UI.state === 'play') showTip(i); }); b.addEventListener('mouseleave', () => { $('tip').hidden = true; });
  });
  for (const i of SLOTS4) $('u' + i).addEventListener('click', () => { if (UI.state === 'play' && act(A_LEVEL, i)) snd('level'); });
  $('bRc').addEventListener('click', () => { if (!UI.paused && !UI.ended) act(A_RECALL); });
  $('bMd').addEventListener('click', doMood);
  $('bIt').addEventListener('click', doItem); $('bIt').addEventListener('mouseenter', () => { if (!UI.touch && UI.state === 'play') showItemTip(); }); $('bIt').addEventListener('mouseleave', () => { $('tip').hidden = true; });
  $('bHl').addEventListener('click', doMend); $('bHl').addEventListener('mouseenter', () => { if (!UI.touch && UI.state === 'play') showMendTip(); }); $('bHl').addEventListener('mouseleave', () => { $('tip').hidden = true; });
  press($('tpMap'), { down(p) { if (!UI.tp) return false; const w = tpPoint(p); UI.tp.hx = w.x; UI.tp.hy = w.y; }, move(p) { if (UI.tp) { const w = tpPoint(p); UI.tp.hx = w.x; UI.tp.hy = w.y; } }, up(p, cancelled) { if (UI.tp && !cancelled) tpTake(p); } });
  $('tpMap').addEventListener('mousemove', e => { if (UI.tp && !UI.touch) { const w = tpPoint(lpt(e.clientX, e.clientY, {})); UI.tp.hx = w.x; UI.tp.hy = w.y; } });
  $('tpNo').addEventListener('click', tpClose);
  // minimap peek
  const mw = $('mmWrap'); let mmId = null;
  const peek = p => { const r = lrect(mw), x = clamp((p.x - r.left) / r.width, 0, 1) * W, y = clamp((p.y - r.top) / r.height, 0, 1) * W;
    if (UI.state === 'watch') { if (UI.ended) return; const w = UI.w; w.mode = 'free'; w.x = x; w.y = y; V.cam.x = x; V.cam.y = y; watchButtons(); } else V.peek = { x, y }; };       // watching: the view goes there and stays
  press(mw, { down(p) { if (mmId != null) return false; mmId = p.id; peek(p); }, move(p) { if (p.id === mmId) peek(p); }, up(p) { if (p.id === mmId) { mmId = null; if (!UI.ended && UI.state !== 'watch') V.peek = null; } } });
  /* Looking around: a finger dragged across the open battlefield sends the view the way the finger goes (drag right to see what lies
     to the right), UI.panK screens' worth for the finger's travel, and the camera returns to the hero when it lifts. The offset is kept
     from the hero, so he can walk while the look is held. The stick's corner and every button keep their own touches, so this is what
     the rest of the screen does; a mouse does the same with its middle button held. */
  /* The look corner: while playing, a finger looks around only from the open strip on the right, between the gold and the skill
     buttons, so a stray touch elsewhere on the battlefield never takes the view from the hero. Measured from the HUD as it stands. */
  const inLookZone = p => {
    const pad = lrect($('pad')), shop = lrect($('btnShop')), q = $('quick'), top = q.hidden ? shop.bottom : Math.max(shop.bottom, lrect(q).bottom);
    const l = pad.left - pad.width * 0.28, b = pad.top - pad.height * 0.06, t = Math.min(top + 4, b - 48);
    return p.x >= l && p.y >= t && p.y <= b;
  };
  press(cv, {
    down(p, e) {
      if (UI.state === 'menu' || UI.ended || UI.paused || RP.on || mmId != null) return false;
      if (UI.pan) {       // a second finger beside the first, under the showcase camera: the two zoom it, drawn apart (nearer) or together (further off)
        const P = UI.pan; if (p.type === 'mouse' || UI.pinch || !(CINE.k > 0 && CINE.on)) return false;
        UI.pinch = { id: p.id, x: p.x, y: p.y, d: Math.max(24, hyp(p.x - P.px, p.y - P.py)) }; P.on = P.cine = true; return;
      }
      const watching = UI.state === 'watch';
      if (p.type !== 'mouse' && !watching && !(CINE.k > 0 && CINE.on) && !inLookZone(p)) return false;       // playing: only the look corner moves the view (the showcase camera still turns from anywhere)
      if (p.type === 'mouse') { if (!e || (watching ? e.button === 2 : e.button !== 1)) return false; e.preventDefault(); } else setTouch(p);
      UI.pan = { id: p.id, x0: p.x, y0: p.y, px: p.x, py: p.y, ox: 0, oy: 0, on: false, cx: V.cam.x, cy: V.cam.y, w: watching };       // (px, py: where the finger is now)
    },
    move(p) {
      const P = UI.pan, Q = UI.pinch;
      if (P && Q && (p.id === Q.id || p.id === P.id)) {       // the two fingers of a pinch: the camera comes as much nearer as they are drawn apart
        if (p.id === Q.id) { Q.x = p.x; Q.y = p.y; } else { P.px = p.x; P.py = p.y; }
        const d = Math.max(24, hyp(Q.x - P.px, Q.y - P.py)); if (CINE.on) cineZoom(Q.d / d); Q.d = d; return;
      }
      if (!P || P.id !== p.id) return; P.px = p.x; P.py = p.y;
      if (CINE.k > 0 && CINE.on && (P.cine || !P.on)) {       // under the showcase camera a drag turns it about the hero, and takes it up and down
        if (!P.cine) { if (hyp(p.x - P.x0, p.y - P.y0) < 9) return; P.on = P.cine = true; P.lx = p.x; P.ly = p.y; CINE.auto = false; }
        const H = Math.max(240, V.vh); CINE.gy -= (p.x - P.lx) / H * 4.4; CINE.gp = clamp(CINE.gp + (p.y - P.ly) / H * 2.2, CINE_P[0], CINE_P[1]); P.lx = p.x; P.ly = p.y; return;
      }
      if (!P.on) { if (hyp(p.x - P.x0, p.y - P.y0) < 9) return; P.on = true; P.x0 = p.x; P.y0 = p.y; if (P.w) { const w = UI.w; P.cx = V.cam.x; P.cy = V.cam.y; w.mode = 'free'; watchButtons(); } }       // a finger that only rests there moves nothing
      const k = UI.panK / V.z; P.ox = (p.x - P.x0) * k; P.oy = (p.y - P.y0) * k / TILT;       // screen travel to ground travel: V.z pixels to a unit across, TILT of that up the screen
      if (P.w) { const w = UI.w; w.x = clamp(P.cx + P.ox, 0, W); w.y = clamp(P.cy + P.oy, 0, W); }       // watching: the view stays where it is dragged to
    },
    up(p, cancelled) {
      const Q = UI.pinch; if (Q && p.id === Q.id) { UI.pinch = null; const P = UI.pan; if (P) { P.lx = P.px; P.ly = P.py; } return; }       // the second finger off: the first goes on turning the camera from where it is
      const P = UI.pan; if (!P || P.id !== p.id) return; UI.pan = null; UI.pinch = null; if (P.w && !P.on && !cancelled && UI.state === 'watch') { const h = watchPick(p.x, p.y, 70); if (h) { watchFocus(h, true); snd('ui'); } } },       // a tap on a hero: follow him
  });
  cv.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); }); cv.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });       // no autoscroll cursor on a middle-button drag
  // buttons
  $('btnShop').addEventListener('click', () => { snd('ui'); openModal('shop'); });
  $('stItems').addEventListener('click', () => { if (UI.state !== 'play') return; snd('ui'); openModal('shop'); });
  // watching: the buttons, the portraits at the top (follow that hero), the plate at the bottom (the next hero)
  $('btnAuto').addEventListener('click', () => { if (UI.state !== 'watch') return; watchAuto(UI.w.mode !== 'auto'); snd('ui'); });
  $('btnSpeed').addEventListener('click', () => { if (UI.state !== 'watch') return; watchSpeed(); snd('ui'); });
  $('topC').addEventListener('click', e => { const t = e.target.closest('.tp'); if (!t || UI.state !== 'watch' || UI.ended) return; const h = G.heroes.find(q => q.id === +t.dataset.id); if (h) { watchFocus(h, true); snd('ui'); } });
  $('stPort').addEventListener('click', () => { if (UI.state !== 'watch' || UI.ended) return; const L = G.heroes.filter(h => !h.fk), i = L.indexOf(UI.w.focus); watchFocus(L[(i + 1) % L.length], true); snd('ui'); });
  $('quick').addEventListener('click', () => { if (UI.state !== 'play') return; const k = $('quick').dataset.k; if (!k) { if (!UI.paused && !UI.ended) { snd('ui'); openModal('shop'); } } else if (act(A_BUY, k)) { bought(k); snd('gold'); UI.last.qk = null; } });       // (dimmed, it is what is being saved for: the shop opens)
  $('score').addEventListener('click', () => { if (!(UI.state === 'play' || UI.state === 'watch') || RP.on) return; snd('ui'); openModal('board'); });       // the score is the scoreboard's button
  $('btnPause').addEventListener('click', () => { snd('ui'); openModal('pause'); });
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m && m.id !== 'end') closeModal(m.id); }));
  $('btnResume').addEventListener('click', () => closeModal('pause'));
  $('btnRecap').addEventListener('click', openRecap); $('btnLastRecap').addEventListener('click', openRecap);
  $('btnReplay').addEventListener('click', startReplay); $('btnSkip').addEventListener('click', () => { endReplay(); snd('ui'); });
  $('rcBody').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'rcReplay') startReplay(); else if (b.id === 'rcMore') { const t = $('rcLog'); t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); if (!t.hidden) t.scrollIntoView({ block: 'nearest' }); snd('ui'); } });
  $('btnSound').addEventListener('click', () => { UI.mute = !UI.mute; $('btnSound').textContent = UI.mute ? 'Sound off' : 'Sound on'; prefs(true); if (!UI.mute) { auInit(); snd('ui'); } });
  musicBind();
  { const wake = () => { if (!UI.mute) auInit(); }; document.addEventListener('pointerdown', wake, true); document.addEventListener('keydown', wake, true); }       // the page may sound once it has been touched: from the first touch on there is music
  $('btnGlow').addEventListener('click', () => { POST.glow = (POST.glow + 1) % 3; prefs(true); $('btnGlow').textContent = 'Glow: ' + GLOW_NAMES[POST.glow]; snd('ui'); });       // (Version 70: the light round what is alight: Soft, Full, or Off. Kept for next time. It is drawn on Medium and High only)
  $('btnGfx').addEventListener('click', () => { PACE.ec = PACE.ri = 0; PACE.st = []; PACE.base = null; PACE.cap = 0; PACE.wait = 12; setQuality((V.q + 2) % 3, true); econ(); UI.gfx = V.q; UI.aq = null; prefs(true); $('btnGfx').textContent = 'Graphics: ' + GFX_NAMES[V.q]; snd('ui'); });       // (a level chosen by hand is kept for next time, and is not lowered by the game itself: UI.gfx)
  $('btnCam').addEventListener('click', () => { const i = CAM_STEPS.findIndex(c => Math.abs(c[0] - V.zoomK) < 0.05); V.zoomK = CAM_STEPS[(i + 1) % CAM_STEPS.length][0]; viewResize(cv); $('btnCam').textContent = 'Camera: ' + camName(); prefs(true); snd('ui'); });
  /* Drag sensitivity. Not a browser's own slider: on a touch screen every touch is taken at the document (bindTaps), so a built-in
     slider never hears the finger. This one is followed like the stick and the skill buttons are, in either frame, and has a step
     button at each end for a thumb that would sooner tap. */
  { const sl = $('slPan'), at = p => { const r = lrect(sl), pad = 13; setPan(PAN_MIN + clamp((p.x - r.left - pad) / Math.max(1, r.width - pad * 2), 0, 1) * (PAN_MAX - PAN_MIN)); };
    press(sl, { down(p) { sl.classList.add('on'); at(p); }, move(p) { at(p); }, up() { sl.classList.remove('on'); prefs(true); } });
    sl.addEventListener('keydown', e => { const d = { ArrowLeft: -PAN_STEP, ArrowDown: -PAN_STEP, ArrowRight: PAN_STEP, ArrowUp: PAN_STEP, PageDown: -1, PageUp: 1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); setPan(UI.panK + d, true); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); e.stopPropagation(); setPan(e.key === 'Home' ? PAN_MIN : PAN_MAX, true); } });
    $('btnPanDn').addEventListener('click', () => { setPan(UI.panK - PAN_STEP, true); snd('ui'); }); $('btnPanUp').addEventListener('click', () => { setPan(UI.panK + PAN_STEP, true); snd('ui'); }); }
  $('btnAimCam').addEventListener('click', () => { UI.aimCam = !UI.aimCam; showCamPrefs(); prefs(true); snd('ui'); });
  cv.addEventListener('wheel', e => { if (UI.state === 'menu' || UI.paused) return; if (CINE.on && CINE.k > 0) { cineZoom(e.deltaY > 0 ? 1.08 : 1 / 1.08); return; } V.zoomK = clamp(V.zoomK * (e.deltaY > 0 ? 1.07 : 0.935), 0.78, 1.3); viewResize(cv); }, { passive: true });
  $('btnFull').addEventListener('click', () => { try { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else { const p = d.documentElement.requestFullscreen && d.documentElement.requestFullscreen(); if (p && p.then) p.then(() => { const o = screen.orientation; if (o && o.lock) { const q = o.lock('landscape'); if (q && q.catch) q.catch(() => { /* not lockable here: the turned frame covers it */ }); } }, () => { $('btnFull').textContent = 'Full screen unavailable'; }); else if (!p) $('btnFull').textContent = 'Full screen unavailable'; } } catch (e) { $('btnFull').textContent = 'Full screen unavailable'; } });
  $('btnFlip').addEventListener('click', () => { LAND.flip = !LAND.flip; prefs(true); layoutApp(); viewResize(cv); snd('ui'); });
  $('btnQuit').addEventListener('click', toMenu); $('btnMenu').addEventListener('click', toMenu); $('btnAgain').addEventListener('click', () => { if (NET.M) netStop(''); else if (UI.state !== 'watch') { if (UI.mode === 'duel') startDuel(); else if (UI.mode === 'brawl') { toMenu(); brawlOpen(); } else if (UI.mode === 'defense') startDefense(); else startMatch(); } else if (UI.pb) startPlayback(UI.pb.e); else startWatch(); });
  $('cats').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.shopCat = b.dataset.c; renderShop(); });
  $('items').addEventListener('click', e => {
    const p = e.target.closest('button.pri'); if (p) { prioToggle(p.dataset.p); return; }
    const b = e.target.closest('.pt, .it'); if (!b) return; const k = b.dataset.k, card = b.classList.contains('it'), now = performance.now(), t2 = UI.tap2;
    if (card && !ITEMS[k].part && G.player.items.includes(k) && canBuy(G.player, k) && !againArmed(k)) { UI.again = { k, t: now }; UI.tap2 = null; snd('ui'); syncShop(); return; }       // one is held already: the first press asks, the second buys
    if (act(A_BUY, k)) { bought(k); snd('gold'); const y = $('items').closest('.body').scrollTop; renderShop(); $('items').closest('.body').scrollTop = y; }
    else if (card && t2 && t2.k === k && now - t2.t < 480) { UI.tap2 = null; prioToggle(k); }       // pressed twice and not to be bought yet: it is put first (or taken back)
    else { UI.tap2 = card ? { k, t: now } : null; snd('deny'); }
  });
  $('inv').addEventListener('click', e => { const b = e.target.closest('button.slot'); if (!b) return; if (b.classList.contains('sell')) { act(A_SELL, +b.dataset.i); snd('gold'); renderShop(); } else { document.querySelectorAll('#inv .sell').forEach(x => x.classList.remove('sell')); b.classList.add('sell'); } });
  let rz = 0; const onResize = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layoutApp(); viewResize(cv); if (UI.state !== 'menu') { mmInit($('mm')); fitTop(); } }); };
  try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => fitTop()); } catch (e) {}       // the real fonts are narrower or wider than the stand-ins: measure again once they are in
  window.addEventListener('resize', onResize); window.addEventListener('orientationchange', onResize); if (window.ResizeObserver) new ResizeObserver(onResize).observe(document.documentElement);
  bindTaps();
}
function readInput() {
  const I = G.input, K = UI.keys, J = UI.joy;
  let x = (K.d || K.ArrowRight ? 1 : 0) - (K.a || K.ArrowLeft ? 1 : 0), y = (K.s || K.ArrowDown ? 1 : 0) - (K.w || K.ArrowUp ? 1 : 0);
  if (J.x || J.y) { const q = camDir(J.x, J.y, true); x = q.x; y = q.y; } else if (x || y) { const q = camDir(x, y, false); x = q.x; y = q.y; }       // (the stick, or the keys: by where the camera looks)
  const me = G.player;
  I.atk = !!(UI.atkPtr || UI.mouseAtk || K[' '] || K.c || K.v);
  if (x || y || I.atk || I.fresh || me.dead || me.recallT > 0) UI.nav = null;
  V.showRange = I.atk;
  if (UI.nav && UI.nav.sg && !me.siege) UI.nav = null;
  if (UI.nav) {
    const N = UI.nav; N.i = pathStep(N.path, Math.min(N.i, N.path.length - 1), me.x, me.y, 40); const q = N.path[N.i];
    if (N.i >= N.path.length - 1 && hyp(q.x - me.x, q.y - me.y) < 14) UI.nav = null; else { x = q.x - me.x; y = q.y - me.y; }
  }
  const l = hyp(x, y); if (l > 0.01) { I.mx = x / l; I.my = y / l; } else { I.mx = I.my = 0; }
  if (UI.aimKey >= 0) { if (me.dead || !skillReady(UI.aimKey)) { UI.aimKey = -1; V.aim = null; } else { const w = s2w(UI.mouse.x, UI.mouse.y), s = skillOf(UI.aimKey); let ax = w.x, ay = w.y; if (s.cast === 'point' && s.range) { const d = hyp(ax - me.x, ay - me.y); if (d > s.range) { ax = me.x + (ax - me.x) / d * s.range; ay = me.y + (ay - me.y) / d * s.range; } } if (s.cast === 'self') { ax = myX(me); ay = myY(me); } V.aim = { s, x: ax, y: ay, cancel: false }; } }
  else if (UI.sk) { const p = UI.sk; if (p.drag) { p.s = skillOf(p.i); const D = dragDir(p), t = dragAim(p.s, D), d = (reachOf(p.s, me) || 300) * Math.max(0.12, D.k); V.aim = t ? { s: p.s, x: t.x, y: t.y, cancel: p.cancel } : { s: p.s, x: myX(me) + D.x * d, y: myY(me) + D.y * d, cancel: true }; } else if (p.s.cast === 'self') { V.aim = { s: p.s, x: myX(me), y: myY(me), cancel: p.cancel }; if (!p.shown && performance.now() - p.t0 > CANCEL_HOLD) { p.shown = true; $('cancel').hidden = false; } } else V.aim = null; }       // (held a moment, a skill that is not aimed shows where it can be called off)
  else V.aim = me.siege && G.kit >= 38 && (I.mx || I.my) && !me.dead ? { s: SG_AIM_S, x: me.x + I.mx * 200, y: me.y + I.my * 200, cancel: false } : null;       // Vance at anchor, the stick held: the wedge his guns are pointed into
}
const SG_AIM_S = { range: 1, reach: h => h.range, ind: { t: 'cone', a: SG_AIM } };

/* Aim camera. While a skill is aimed by dragging its button and its reach runs off the usable screen, the camera leans the way of the
   aim: just far enough to bring the end of the reach into view, and never so far that the hero himself leaves it. It works on the ground
   with the camera's own projection: how far the screen reaches from its middle along a direction (less a margin) is found by trying
   points, and that reach is the same wherever the camera stands. A skill that fits the screen moves nothing. */
const _ap = { x: 0, y: 0 }, _aps = { x: 0, y: 0 };
function screenReach(dx, dy, ml, mr, mt, mb) {       // sim units from the camera's target along (dx, dy) that stay on screen, less margins (fractions of the width at left and right, of the height above and below)
  let lo = 0, hi = 2400; const cx = V.cam.x, cy = V.cam.y, x0 = V.vw * ml, x1 = V.vw * (1 - mr), y0 = V.vh * mt, y1 = V.vh * (1 - mb);
  for (let i = 0; i < 10; i++) {
    const t = (lo + hi) / 2, ahead = 0.64 + V.dist - 0.6 * dy * t * S3 > 0.5;       // a point on the ground behind the camera projects to nonsense: it is simply off screen
    const on = ahead && w2s((cx + dx * t) * S3, 0, (cy + dy * t) * S3, _aps) && _aps.x >= x0 && _aps.x <= x1 && _aps.y >= y0 && _aps.y <= y1; if (on) lo = t; else hi = t;
  }
  return lo;
}
function aimPan(me, dt) {       // how far from the hero the camera should stand for the aim in hand (sim units); nothing unless a long aim is being dragged
  const a = V.aim, p = UI.sk; _ap.x = _ap.y = 0;
  if (!UI.aimCam || !a || !p || !p.drag || a.s.cast === 'self' || me.dead || !GX.ok) return _ap;
  p.at = (p.at || 0) + dt; const w = smooth(clamp((p.at - 0.06) / 0.24, 0, 1)); if (w <= 0) return _ap;       // a quick flick of a cast is over before the view has moved; an aim that is held gets the lean
  const vx = a.x - me.x, vy = a.y - me.y, len = hyp(vx, vy); if (len < 1) return _ap; const dx = vx / len, dy = vy / len;
  const need = len - screenReach(dx, dy, 0.09, 0.12, 0.15, 0.2); if (need <= 12) return _ap;       // the end of the reach is on screen already
  const d = Math.min(need, screenReach(-dx, -dy, 0.14, 0.25, 0.3, 0.2)) * w; _ap.x = dx * d; _ap.y = dy * d; return _ap;       // ...but he stays on it too, and clear of the buttons at the right
}


/* ---------------- watching a match between two teams of bots ----------------
   The same match, sim and renderer, with nobody at the controls and both sides in sight. The view is led by a director that follows
   whatever is most worth seeing (a fight, a great beast being taken, a team gathering on a call, a base under attack). Tapping a
   portrait or a hero follows that hero instead; dragging the battlefield or pressing the minimap looks around freely; Auto hands the
   view back. UI.w: mode 'auto' | 'hero' | 'free', focus (the hero followed), x,y (where a free view looks), speed. */
const WATCH_SPEEDS = [1, 2, 4], PB_SPEEDS = [1, 2, 4, 8];
function watchEnter(me) {       // the screen side of starting to watch: me is the player's hero when it is a recording of his match, null for bots
  netAway(); loadOff();
  V.team = -1; V.me = me; V.aim = null; V.peek = null; V.focus = me; V.showRange = false; V.cam.x = me ? me.x : W / 2; V.cam.y = me ? me.y : W / 2; if (GX.ok) worldSide(false);
  UI.state = 'watch'; UI.paused = false; UI.ended = false; UI.last = {}; UI.banners = []; UI.bannerT = 0; UI.hints = {}; UI.sk = null; UI.q = null; UI.aimKey = -1; UI.keys = {}; UI.nav = null; UI.pan = null; UI.mouseAtk = false;
  UI.w = { mode: me ? 'hero' : 'auto', focus: me, x: V.cam.x, y: V.cam.y, speed: me ? 1 : UI.w && WATCH_SPEEDS.includes(UI.w.speed) ? UI.w.speed : 1, pickT: 0, heldT: 0, hold: 0, diffs: null };
  endReplay(); const cl = $('app').classList; cl.add('watch'); cl.toggle('pb', !!me); cl.remove('seek');
  $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = false; $('feed').innerHTML = ''; $('announce').innerHTML = ''; $('hint').hidden = true; $('vig').className = '';
  for (const id of ['shop', 'board', 'pause', 'prac', 'recap', 'reps', 'news']) $(id).hidden = true;
  for (const id of ['btnAuto', 'btnSpeed', 'wCalls', 'wInfo']) $(id).hidden = false; $('pbBar').hidden = !me; $('pbWait').hidden = true;
  $('btnPause').innerHTML = icon('pause'); document.querySelectorAll('.x').forEach(b => b.innerHTML = icon('x'));
  $('btnAuto').innerHTML = icon('eye') + '<span>Auto</span>'; $('stItems').innerHTML = '<div class="slot"></div>'.repeat(6);
  buildTeams(); watchButtons(); wdTags(); viewResize($('cv')); mmInit($('mm')); fitTop();
}
/* The bots' skill, a level for each side. UI.wd: the levels chosen for watched matches, [blue, red] (nothing until one is picked: both
   sides then play at the menu's Enemy skill). UI.w.diffs: the levels the two sides of the match on the screen are at. A pick while
   bots are being watched changes their heads there and then: how fast they think, how well they aim and use their skills, how
   much they play as a team (the team's own level follows from its members). A recording of a played match is not to be changed. */
function wdGet() { return UI.wd ? UI.wd.slice() : [UI.diff, UI.diff]; }
function wdHtml() { return [BLUE, RED].map(T => `<div class="wd ${T === BLUE ? 'a' : 'e'}" role="group" aria-label="${T === BLUE ? 'Blue' : 'Red'} bots"><b>${T === BLUE ? 'Blue' : 'Red'}</b>${DIFFS.map((d, i) => `<button class="chip plain" data-t="${T}" data-d="${i}" aria-pressed="false">${d.name}</button>`).join('')}</div>`).join(''); }
function wdShow() { const live = UI.state === 'watch' && UI.w && UI.w.diffs, cur = live || wdGet(); document.querySelectorAll('.wdr .chip').forEach(b => b.setAttribute('aria-pressed', String(cur[+b.dataset.t] === +b.dataset.d))); }
function wdSay(d, sep) { return d[BLUE] === d[RED] ? DIFFS[d[BLUE]].name + ' bots' : `Blue ${DIFFS[d[BLUE]].name}${sep || ', '}Red ${DIFFS[d[RED]].name}`; }
function wdTags() { const d = UI.w && UI.w.diffs; for (const [id, T] of [['wcA', BLUE], ['wcE', RED]]) { const el = $(id).querySelector('.lv'); el.textContent = d ? DIFFS[d[T]].name : ''; el.hidden = !d; } }
function wdApply(T, d) { for (const h of G.heroes) if (h.team === T && h.ai) { h.ai.P = aiP(h, d); h.ai.org = DIFFS[d].org || 0; } UI.w.diffs[T] = d; wdTags(); }
function wdPick(T, d) {
  const live = UI.state === 'watch' && !UI.pb && !UI.ended && !!G && !G.over && !!UI.w.diffs, cur = live ? UI.w.diffs.slice() : wdGet(); if (!DIFFS[d] || cur[T] === d) return;
  cur[T] = d; UI.wd = cur; prefs(true); snd('ui');
  if (live) { wdApply(T, d); banner((T === BLUE ? 'Blue' : 'Red') + ' bots: ' + DIFFS[d].name, 'from here on', T === BLUE ? '#46b4ff' : '#ff5d5d'); }
  wdShow();
}
function startWatch(md) {       // md: 'brawl' for a brawl between them, 'std' for five against five in three lanes; nothing: whichever was watched last (UI.wmode)
  const d = wdGet(), brawl = (md || UI.wmode) === 'brawl'; UI.wmode = brawl ? 'brawl' : 'std';
  newGame({ seed: (Math.random() * 1e9) | 0, fx: true, diff: d[RED], diffs: d, mode: brawl ? 'brawl' : undefined }); UI.pb = null;
  watchEnter(null); UI.w.diffs = d; wdTags();
  loadShow('Blue against Red', (brawl ? 'Brawl · One lane · ' : '5v5 · Three lanes · ') + wdSay(d, ' · '), () => {
    banner('Blue against Red', (brawl ? 'Brawl · everyone at level 4 · ' : '') + wdSay(d, ' · ') + ' · minions march in 10 seconds', '#f2c14e');
    hint((HAS_TOUCH ? 'The director follows the action. Tap a portrait or a hero to follow them, drag to look around, tap Auto to hand the view back.' : 'The director follows the action. Click a portrait or a hero to follow them, drag to look around, press A for Auto and Space to pause.') + ' The pause menu changes either side’s skill level.', 12);
    snd('horn'); annSay('welcome', true);
  });
}
function watchOff() { $('app').classList.remove('watch', 'pb', 'seek'); for (const id of ['btnAuto', 'btnSpeed', 'wCalls', 'wInfo', 'pbBar', 'pbWait']) $(id).hidden = true; $('status').classList.remove('e'); $('status').hidden = false; V.focus = null; UI.pb = null; }
function watchButtons() { const w = UI.w; $('btnAuto').setAttribute('aria-pressed', String(w.mode === 'auto')); const b = $('btnSpeed'); b.textContent = w.speed + '×'; b.classList.toggle('fast', w.speed > 1); b.setAttribute('aria-label', 'Match speed: ' + w.speed + ' times'); }
function watchFocus(h, byHand) {       // follow this hero; byHand: the viewer chose, so the director lets go
  const w = UI.w; if (!h) return; if (byHand) { w.mode = 'hero'; w.side = h.team; watchButtons(); }       // (and the announcer speaks from his side from here on)
  if (w.focus !== h) { w.focus = h; w.heldT = 0; V.focus = h; }
  if (hyp(h.x - V.cam.x, h.y - V.cam.y) > 2000) { V.cam.x = h.x; V.cam.y = h.y; }       // far away: a cut, not a flight across the map
}
function watchAuto(on) { const w = UI.w; w.mode = on ? 'auto' : w.focus ? 'hero' : 'free'; w.pickT = 0; if (on) w.heldT = 99; watchButtons(); }
function watchSpeed(d) { const w = UI.w, S = UI.pb ? PB_SPEEDS : WATCH_SPEEDS, i = S.indexOf(w.speed); w.speed = S[d == null ? (i + 1) % S.length : clamp(i + d, 0, S.length - 1)]; watchButtons(); }
/* how much there is to see around a hero right now */
function watchScore(h) {
  if (h.dead) return -1e9;
  let s = 0; const since = G.t - h.lastCombatT; if (since < 1.2) s += 2.2; else if (since < 4) s += 1;
  let foes = 0, mates = 0, low = 0;
  for (const o of G.heroes) { if (o === h || o.dead) continue; const d = hyp(o.x - h.x, o.y - h.y); if (d > 950) continue; if (o.team !== h.team) { foes++; if (o.hp / o.maxHp < 0.4) low++; } else mates++; }
  s += Math.min(foes, 4) * 1.1 + Math.min(mates, 4) * 0.35 + low * 0.5; if (foes && h.hp / h.maxHp < 0.4) s += 0.6;
  for (const k of ['lord', 'turtle']) { const m = G.epic[k]; if (m && !m.dead && m.aggro && hyp(m.x - h.x, m.y - h.y) < 800) s += k === 'lord' ? 3 : 1.8; }
  const t = h.atkTarget; if (t && !t.dead) { if (t.kind === 'crystal') s += 4; else if (t.kind === 'turret') s += 1.2 + (t.hp < t.maxHp * 0.35 ? 0.8 : 0); }
  const tm = G.team && G.team[h.team], c = tm && tm.call;
  if (c && c.members.includes(h)) s += c.type === 'gank' && c.gankers.includes(h) ? 1.6 : 0.8;
  if (tm && tm.escortU && hyp(tm.escortU.x - h.x, tm.escortU.y - h.y) < 800) s += 1.4;
  if (h.recallT > 0) s -= 1.5;
  return s;
}
function watchDirect(dt) {
  const w = UI.w; w.heldT += dt; if (w.hold > 0) w.hold -= dt;
  if (w.mode !== 'auto' || w.hold > 0) return;
  const f = w.focus; w.pickT -= dt; if (w.pickT > 0 && f && !f.dead) return; w.pickT = 0.6;
  let best = null, bs = -1e9, next = null, ns = -1e9;
  for (const h of G.heroes) { if (h.fk) continue; const sc = watchScore(h); if (sc > bs) { bs = sc; best = h; } if (h !== f && sc > ns) { ns = sc; next = h; } }
  const cur = f && !f.dead ? watchScore(f) : -1e9;
  if (!f || f.dead || (best !== f && (bs > cur + 2.4 || (w.heldT > 5 && bs > cur + 0.9)))) watchFocus(best);       // something clearly better, or a little better after a while
  else if (w.heldT > 14 && cur < 2.5 && next) watchFocus(next);       // nothing much anywhere: move on, so every lane gets its turn
}
function watchPick(px, py, maxPx) {       // the hero under a tap
  let best = null, bd = maxPx;
  for (const h of G.heroes) { if (h.dead || h.fk || !w2s(h.x * S3, 1.0, h.y * S3, _aps)) continue; const d = Math.hypot(_aps.x - px, (_aps.y - py) * 0.7) - h.r * V.z * 0.7; if (d < bd) { bd = d; best = h; } }
  return best;
}
function watchFrame(dt) {
  const w = UI.w, B = UI.pb, t0 = performance.now();
  if (B) pbWant(dt);
  if (B && B.seek) { pbSeekSlice(); drawMinimap(); watchHud(dt); return; }       // jumping to another moment of a recording: nothing is drawn until it is there
  const sp = UI.paused || LD.hold || (B && B.held) ? 0 : w.speed;       // (held too while the sheet bots begin under is up: see loadShow)
  if (sp) { if (B) pbAdvance(dt * sp); else simulate(dt * sp); }
  if (!UI.ended) {
    watchDirect(dt);
    const K = UI.keys, kx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), ky = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0);
    if ((kx || ky) && !UI.paused) { if (w.mode !== 'free') { w.mode = 'free'; w.x = V.cam.x; w.y = V.cam.y; watchButtons(); } const v = 1500 * (V.zoomK || 1) * dt; w.x = clamp(w.x + kx * v, 0, W); w.y = clamp(w.y + ky * v / TILT, 0, W); }       // the arrow keys move the view
  }
  let tx = w.x, ty = w.y, rate = 12; const f = w.focus;
  if (V.peek) { tx = V.peek.x; ty = V.peek.y; rate = 10; }       // the match is over: the crystal that fell
  else if (w.mode !== 'free' && f) {
    if (f.dead) { tx = V.cam.x; ty = V.cam.y; if (w.mode === 'auto' && !w.deadSeen) { w.deadSeen = 1; w.hold = 1.3; } }       // he fell: stay on the spot a moment
    else { w.deadSeen = 0; let cx = f.x, cy = f.y, n = 1; for (const o of G.heroes) if (o !== f && !o.dead && o.team !== f.team && hyp(o.x - f.x, o.y - f.y) < 850) { cx += o.x; cy += o.y; n++; }       // him, leaning towards whoever he is fighting
      tx = f.x + (cx / n - f.x) * 0.4; ty = f.y + (cy / n - f.y) * 0.4; rate = 5; w.x = tx; w.y = ty; if (hyp(tx - V.cam.x, ty - V.cam.y) > 2600) { V.cam.x = tx; V.cam.y = ty; } }       // (back from the dead at the far end of the map: a cut)
  }
  const k = Math.min(1, dt * rate); V.cam.x += (tx - V.cam.x) * k; V.cam.y += (ty - V.cam.y) * k;
  renderFrame(dt * sp);
  drawMinimap(); watchHud(dt); drainWatch(); playWorldSfx(); loadTick(dt);
  if (G.over && !UI.ended) endMatch();
  else if (B && !UI.ended && G.pb.i >= B.rec.steps) { UI.ended = true; UI.endT = 0.9; }       // the recording stops where the match was left
  if (UI.ended && UI.endT > 0) { UI.endT -= dt; if (UI.endT <= 0) showEnd(); }
  if (B && UI.pb === B) { B.spareT -= dt; pbSpares(clamp(13 - (performance.now() - t0), 2, sp ? 8 : 12)); }       // the spare runs get what this frame has left of its time
}
function watchHud(dt) {
  const w = UI.w, f = w.focus;
  if (!dfnHud()) { setTxt('scA', G.kills[BLUE]); setTxt('scE', G.kills[RED]); } setTxt('clock', fmtTime(G.t)); boonChip(null);
  const tk = G.wd ? $('scA').textContent.length * 10 + $('scE').textContent.length : ('' + G.kills[BLUE]).length * 10 + ('' + G.kills[RED]).length; if (UI.last.tk !== tk) { UI.last.tk = tk; fitTop(); }
  for (const p of UI.tps) {
    const h = p.h, tx = h.dead ? String(Math.ceil(h.respawnT)) : '', fr = h.dead ? 0 : Math.round(h.hp / h.maxHp * 25) / 25, on = h === f;
    if (p.hp !== fr) { p.hp = fr; p.el.style.setProperty('--h', fr); }
    if (p.tx !== tx) { p.tx = tx; p.el.lastChild.textContent = tx; p.el.classList.toggle('dead', h.dead); }
    if (p.foc !== on) { p.foc = on; p.el.classList.toggle('foc', on); }
  }
  if (UI.last.wOn !== !!f) { UI.last.wOn = !!f; $('status').hidden = !f; $('wInfo').hidden = !f; }
  if (f) {       // the plate at the bottom is whoever is being followed
    if (UI.last.wf !== f.id) { UI.last.wf = f.id; $('stImg').src = portrait(f.key, f.skin); $('status').classList.toggle('e', f.team === RED); const n = $('wName'); n.textContent = f === G.player ? f.name + ' · you' : f.name; n.className = f.team === BLUE ? 'a' : 'e'; delete UI.last.ik; delete UI.last.hs; delete UI.last.ms; }
    setTxt('stLv', f.level); moodTag(f);
    const hp = f.dead ? 0 : Math.max(0, f.hp), mp = f.dead ? 0 : f.mp;
    $('stHp').firstChild.style.transform = `scaleX(${(hp / f.maxHp).toFixed(3)})`; $('stMp').firstChild.style.transform = `scaleX(${(mp / f.maxMp).toFixed(3)})`;
    $('stXp').firstChild.style.transform = `scaleX(${f.level >= 15 ? 1 : (f.xp / xpNeed(f.level)).toFixed(3)})`; gaugeBar(f);
    const hs = Math.ceil(hp) + ' / ' + Math.round(f.maxHp), ms = Math.floor(mp) + ' / ' + Math.round(f.maxMp);
    if (UI.last.hs !== hs) { UI.last.hs = hs; $('stHp').lastChild.textContent = hs; } if (UI.last.ms !== ms) { UI.last.ms = ms; $('stMp').lastChild.textContent = ms; }
    const ik = f.items.join(',');
    if (UI.last.ik !== ik) { UI.last.ik = ik; $('stItems').innerHTML = Array.from({ length: 6 }, (_, i) => f.items[i] ? `<div class="slot ii${ITEMS[f.items[i]].part ? ' part' : ''}" title="${esc(ITEMS[f.items[i]].name)}">${sign(ITEMS[f.items[i]], ITEMS[f.items[i]].c)}</div>` : '<div class="slot"></div>').join(''); }
    setTxt('wStat', (G.wd ? `${f.stats.cs} slain · ${f.deaths} ${f.deaths === 1 ? 'death' : 'deaths'}` : `${f.kills} / ${f.deaths} / ${f.assists}`) + ` · ${(f.goldEarned / 1000).toFixed(1)}k`);
    setTxt('wPlan', f.dead ? 'Back in ' + Math.ceil(f.respawnT) : f.ai ? f.ai.plan || '' : f === G.player && G.pb ? pbDid() : '');
  }
  for (const [id, T] of [['wcA', BLUE], ['wcE', RED]]) {       // what each team is up to
    const tm = G.team && G.team[T], c = !G.wd && tm && tm.call, S = G.wd, tx = S ? (T === BLUE ? 'Holding their lanes' : S.phase === 'rest' ? 'Gathering beyond the rifts' : S.left + (S.left === 1 ? ' foe' : ' foes') + ' on the way') : c ? callText(c) : tm && tm.escort ? 'Marching ' + LANE_SAY[tm.escort] + ' with the Shardlord' : tm && tm.pushAll ? 'All in' : 'In their lanes';
    if (UI.last[id] !== tx) { UI.last[id] = tx; const el = $(id); el.lastChild.textContent = tx; el.classList.toggle('idle', S ? T === BLUE || S.phase === 'rest' : !c && !(tm && (tm.escort || tm.pushAll))); }
  }
  if (UI.pb) pbHud();
  tickBanners(dt);
  UI.refreshT -= dt; if (UI.refreshT <= 0) { UI.refreshT = 0.5; if (!$('board').hidden) $('boardT').innerHTML = boardHtml(false); }
}
const TEAM_SAY = ['Blue', 'Red'], TEAM_HEX = ['#46b4ff', '#ff5d5d'];
function drainWatch() {
  const byId = id => G.heroes.find(h => h.id === id), ln = l => (l === 'mid' ? 'Mid' : l === 'top' ? 'Top' : 'Bottom') + ' lane';
  for (const e of G.events) {
    try { annEv(e); } catch (x) { /* the match goes on without it */ }
    if (e.t === 'kill') {
      const v = byId(e.victim), k = byId(e.killer), col = TEAM_HEX[1 - v.team];
      feedLine((k ? `<span class="${k.team === BLUE ? 'a' : 'e'}" style="display:flex;align-items:center;gap:5px"><img src="${portrait(k.key, k.skin)}" alt="">${k.name}</span>` : `<span style="color:var(--mute)">${esc(slainBy(e))}</span>`) + icon('sword') + `<span class="${v.team === BLUE ? 'a' : 'e'}" style="display:flex;align-items:center;gap:5px">${v.name}<img src="${portrait(v.key, v.skin)}" alt=""></span>`);
      if (e.first) banner('First blood', k ? k.name + ' drew first blood' : '', col, k, v);
      else if (e.multi >= 2 && k) banner(MULTI[Math.min(e.multi, 5)], k.name, col, k, v);
      else if (e.shutdown) banner('Shut down', v.name + "'s streak is over", col, k, v);
      else if (k && (e.streak === 3 || e.streak === 5 || e.streak >= 7)) banner(e.streak >= 7 ? 'Unstoppable' : e.streak === 5 ? 'Rampage' : 'Killing spree', k.name, col, k, v);
      if (UI.w.mode === 'auto' && k && !k.dead && v === UI.w.focus) { UI.w.hold = 1.2; UI.w.pickT = 0; }
    } else if (dfnEv(e) || gildEv(e)) { /* told */ }
    else if (e.t === 'turret') banner(G.wd ? 'Turret lost' : 'Turret destroyed', (G.wd ? '' : TEAM_SAY[1 - e.team] + ' takes it · ') + ln(e.lane) + (e.tier === 3 ? ' · base exposed' : ''), TEAM_HEX[1 - e.team]);
    else if (e.t === 'spawn' && e.kind != null) { const d = TURTLES[e.kind]; banner(d.name + ' has surfaced', 'Upper river · slay it for ' + d.say, d.c); }
    else if (e.t === 'epic' && e.kind != null) { const d = TURTLES[e.kind]; banner(d.name + ' slain', TEAM_SAY[e.team] + ' gains ' + d.say, TEAM_HEX[e.team]); }
    else if (e.t === 'spawn') banner(e.which === 'lord' ? 'The Shardlord wakes' : 'Riverback has surfaced', e.which === 'lord' ? 'Lower river · it marches for whoever slays it' : 'Upper river · gold and experience for a whole team', '#c070ff');
    else if (e.t === 'epic') banner(e.which === 'lord' ? 'Shardlord slain' : 'Riverback slain', TEAM_SAY[e.team] + ' claims the reward', TEAM_HEX[e.team]);
    else if (e.t === 'lordSummon') banner('The Shardlord marches for ' + TEAM_SAY[e.team], ln(e.lane), TEAM_HEX[e.team]);
    else if (e.t === 'plateOff') { if (e.n) banner('The gold plating is gone', 'Outer turrets stand bare from here on', '#f2c14e'); }
    else if (e.t === 'ace') banner(TEAM_SAY[1 - e.team] + ' team wiped out', '', TEAM_HEX[e.team]);
    else if (e.t === 'night') banner('Night falls on ' + TEAM_SAY[e.team], 'Its heroes see only what is near them', '#a99bf0');
    else if (e.t === 'call') { const tx = callText(e); if (tx) feedLine(`<span class="${e.team === BLUE ? 'a' : 'e'}" style="display:flex;align-items:center;gap:5px">${icon('flag')}${TEAM_SAY[e.team]}</span><span>${esc(tx)}</span>`, 5000); }
  }
  G.events.length = 0;
}
function watchKey(e, k) {       // the keyboard while watching
  if (loading()) { if (k === 'Tab') e.preventDefault(); if (k === 'Escape') loadTip(-1); return; }       // (under the sheet bots begin under, nothing but putting away the spell it is telling)
  if (k === 'Tab') { e.preventDefault(); if (!UI.boardHold && !UI.ended) { UI.boardHold = true; openModal('board'); } return; }
  if (k === 'Escape') { for (const m of ['board', 'pause']) if (!$(m).hidden) { closeModal(m); return; } if (!UI.ended) openModal('pause'); return; }
  if (UI.ended) return;
  if (k === 'o' && !e.repeat) { cineToggle(); return; }
  const B = UI.pb;
  if (B && !UI.paused && !e.repeat && (k === ' ' || k === 'k')) { e.preventDefault(); pbHold(); snd('ui'); return; }       // a recording: Space stops it where it is, to look around
  if (k === ' ') { e.preventDefault(); if (e.repeat) return; if (UI.paused) closeModal('pause'); else openModal('pause'); return; }
  if (UI.paused) return;
  if (B && (k === 'j' || k === 'l' || k === 'Home')) { e.preventDefault(); if (k === 'Home') { if (!e.repeat) pbSeek(0); } else pbJump(k === 'j' ? -PB_JUMP : PB_JUMP); return; }
  if (k.startsWith('Arrow')) { e.preventDefault(); UI.keys[k] = true; return; }
  if (e.repeat) return;
  if (k === 'a') { watchAuto(UI.w.mode !== 'auto'); snd('ui'); return; }
  if (k === '+' || k === '=') { watchSpeed(1); snd('ui'); return; } if (k === '-' || k === '_') { watchSpeed(-1); snd('ui'); return; }
  if (k >= '0' && k <= '9') { const i = k === '0' ? 9 : +k - 1, h = G.heroes.filter(q => !q.fk && q.team === (i < 5 ? BLUE : RED))[i % 5]; if (h) { watchFocus(h, true); snd('ui'); } }
}

/* ---------------- recordings of the player's own matches ----------------
   Every match the player plays is recorded by the sim (what went into it, nothing else: see "recording a match" there) and kept: the
   last six, on this device, in the browser's database for this page where it will have one (a private window may not: then they
   last until the page is closed). REPS.list, newest first: { id, when, hero, skin, diff, win (true, false, or null for a match that
   was left), t, k, d, a, sim, rec }. A recording only plays on the build of the sim that made it (sim). */
const REPS = { list: [], db: null, max: 6, state: 0, asked: false };       // state: 0 the database has not answered yet, 1 kept in it, 2 this session only
function repOk(e) { return !!(e && e.id && e.rec && e.rec.dt && e.rec.ev && e.rec.chk && e.rec.steps > 0 && e.rec.opts && HEROES[e.hero]); }
function repsWrite(e) { if (!REPS.db) return; try { REPS.db.transaction('reps', 'readwrite').objectStore('reps').put(e); } catch (_) { /* not kept: it is still there until the page closes */ } }
function repsTrim() { while (REPS.list.length > REPS.max) { const o = REPS.list.pop(); if (REPS.db) try { REPS.db.transaction('reps', 'readwrite').objectStore('reps').delete(o.id); } catch (_) { /* fine */ } } }
function repsOpen() {
  if (REPS.asked) return; REPS.asked = true;
  const no = () => { if (!REPS.state) { REPS.state = 2; repsShow(); } };
  setTimeout(no, 4000);       // (some private windows never answer)
  try {
    const rq = indexedDB.open('shardfall-arena', 1);
    rq.onupgradeneeded = () => { try { rq.result.createObjectStore('reps', { keyPath: 'id' }); } catch (_) { /* there already */ } };
    rq.onerror = e => { if (e && e.preventDefault) e.preventDefault(); no(); };
    rq.onsuccess = () => {
      try {
        const db = rq.result, all = db.transaction('reps', 'readonly').objectStore('reps').getAll();
        all.onsuccess = () => {
          const mine = REPS.list.slice(), have = new Set(mine.map(e => e.id));       // matches finished before the database answered
          for (const e of all.result || []) if (repOk(e) && !have.has(e.id)) REPS.list.push(e);
          REPS.list.sort((a, b) => b.id - a.id); REPS.db = db; REPS.state = 1; repsTrim(); for (const e of mine) if (REPS.list.includes(e)) repsWrite(e); repsShow();
        };
        all.onerror = e => { if (e && e.preventDefault) e.preventDefault(); no(); };
      } catch (_) { no(); }
    };
  } catch (_) { no(); }
}
function repsPut(e) { REPS.list.unshift(e); repsTrim(); repsWrite(e); repsShow(); }
function repsDel(id) { const i = REPS.list.findIndex(e => e.id === id); if (i < 0) return; REPS.list.splice(i, 1); if (REPS.db) try { REPS.db.transaction('reps', 'readwrite').objectStore('reps').delete(id); } catch (_) { /* fine */ } if (UI.lastRep && UI.lastRep.id === id) { UI.lastRep = null; $('btnRep').hidden = true; } repsShow(); }
/* the match that has just ended, or is being left, goes on the list */
function keepMatch(left) {
  const rec = recTake(); if (!rec) return null; G.rec = null;
  if (rec.steps < 600 || (left && G.t < 45)) return null;       // nothing worth keeping
  const me = G.player, now = Date.now(), e = { id: REPS.list.some(q => q.id === now) ? now + 1 : now, when: now, hero: me.key, skin: me.skin, role: me.role, duel: G.duel ? 1 : undefined, brawl: G.brawl ? 1 : undefined, def: G.wd ? 1 : undefined, wave: G.wd ? G.wd.cleared : undefined, of: G.wd ? G.wd.of : undefined, diff: G.diff, win: left ? null : G.winner === BLUE, t: G.t, k: me.kills, d: me.deaths, a: me.assists, sim: rec.sim, rec };
  repsPut(e); return e;
}
function repWhen(t) { try { const d = new Date(t); return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } }
function repsShow() {
  if ($('reps').hidden) return;
  $('repList').innerHTML = REPS.list.length ? REPS.list.map(e => {
    const d = HEROES[e.hero], can = simPlays(e.sim, e.def), ro = d.roles && d.roles[e.role | 0], res = e.win == null ? 'Left at ' + fmtTime(e.t) : e.win ? 'Victory' : 'Defeat';
    return `<div class="rep${can ? '' : ' old'}" data-id="${e.id}"><img src="${portrait(e.hero, e.skin)}" alt=""><div class="rt"><b class="${e.win == null ? '' : e.win ? 'w' : 'l'}">${res}</b><span>${e.duel ? '1v1 · ' : e.brawl ? 'Brawl · ' : e.def ? 'Wave Defense · ' : ''}${esc(d.name)}${ro ? ' (' + (ro.as || ro.cls) + ')' : ''} · ${e.def ? `${e.wave | 0} of ${e.of || WD_WAVES.length} waves` : `${e.k} / ${e.d} / ${e.a}`} · ${fmtTime(e.t)} · ${DIFFS[e.diff] ? DIFFS[e.diff].name : ''}</span><small>${esc(repWhen(e.when))}${can ? '' : ' · from an older version of the game: it cannot be played any more'}</small></div><button class="btn sm" data-w="${e.id}"${can ? '' : ' disabled'}>Watch</button><button class="del" data-x="${e.id}" aria-label="Delete this recording">${icon('x')}</button></div>`;
  }).join('') : '<div class="repempty">No matches yet. Play one and it is kept here to watch again: where you went, what the enemy was doing where you could not see, how each fight went.</div>';
  $('repNote').textContent = REPS.list.length ? `The last ${REPS.max} matches are kept${REPS.state === 1 ? ', on this device only' : REPS.state === 2 ? ' until this page is closed (this browser is not letting the page keep anything)' : ''}.` : '';
  $('repBots').textContent = 'Five against five in three lanes, or a Brawl in one: each side at the level given it here. A director follows the action.'; wdShow();
}
function openReps() { repsOpen(); $('reps').hidden = false; document.querySelectorAll('.x').forEach(b => b.innerHTML = icon('x')); repsShow(); }

/* ---------------- watching a recording ----------------
   The sim runs the match again from its recording (pbOpen, pbStep) and the watching view shows it: the view starts on the player's own
   hero, both sides are in sight, the director and the free view are there as for bots. UI.pb: e (the list entry), rec, acc (match
   time owed to the sim), held (stopped where it is, to look around), seek ({ to, from }: on its way to another moment), drag (the
   time under a finger on the bar, or -1).
   Going forward is running the sim without drawing it. There is no going back in a sim, and a match cannot be copied (it is full of
   functions that hold on to its units), so two more runs of the same recording are kept going behind the one on the screen
   (B.spare: G objects, about half a minute and two minutes behind). Going back a little is taking over the nearest of them that has
   not passed the moment and running it on to it, which takes no time to speak of; the one taken is replaced by a new run from the
   start, brought up in the time each frame has to spare. Going back further than they reach is a new run from the start, with a
   plate saying how far it has got. The run that was on the screen before a jump back is not thrown away either (B.ahead): it
   waits where it is, and going forward again to that moment or past it takes it up again, the run left behind becoming a spare.
   B.want: where the 15-second buttons have asked to go (presses in quick succession add up). */
const PB_JUMP = 15, PB_LAG = [32, 110], PB_LEAD = 8;
function bindWd() { for (const id of ['wdSheet', 'wdPause']) { const el = $(id); el.innerHTML = wdHtml(); el.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) wdPick(+b.dataset.t, +b.dataset.d); }); } wdShow(); }
function startPlayback(e) {
  if (!e || !simPlays(e.sim, e.def)) return;
  pbOpen(e.rec); const me = G.player;
  watchEnter(me); UI.w.diffs = [1, G.diff]; wdTags();
  UI.pb = { e, rec: e.rec, acc: 0, held: false, seek: null, drag: -1, drift: false, spare: [], spareT: 1.5, ahead: null, want: -1, wantT: 0 };
  $('pbBack').textContent = '−' + PB_JUMP; $('pbFwd').textContent = '+' + PB_JUMP; pbMarks();
  const tr = $('pbTrack'); tr.setAttribute('aria-valuemax', Math.round(e.rec.t)); tr.setAttribute('aria-valuenow', 0);
  banner('Replay', `${me.name} · ${e.win == null ? 'left at ' + fmtTime(e.t) : e.win ? 'victory' : 'defeat'} in ${fmtTime(e.t)}`, '#f2c14e');
  hint((HAS_TOUCH ? 'Your match again, from anywhere. The view starts on you: tap another hero to follow them, or Auto for the director. ' : 'Your match again, from anywhere. The view starts on you: click another hero to follow them, or press A for the director. ') + 'Drag the bar to jump, or use −15 and +15. A long jump takes a few seconds.', 12);
  snd('horn'); annSay('welcome', true);
}
function pbMarks() {       // kills (the player's own stand taller), turrets, the great beasts
  const B = UI.pb, T = B.rec.t || 1, me = G.player.id;
  $('pbMarks').innerHTML = B.rec.marks.map(m => `<i class="${m.k === 'kill' ? 'k' + (m.by === me || m.on === me ? ' me' : '') : m.k === 'turret' ? 't' : m.k === 'lord' ? 'l' : 'r'}${m.team === BLUE ? '' : ' e'}" style="left:${(clamp(m.t / T, 0, 1) * 100).toFixed(2)}%"></i>`).join('');
}
function pbHold(on) { const B = UI.pb; if (!B) return; B.held = on == null ? !B.held : !!on; }
function pbAdvance(dt) {       // dt seconds of the match, as near as its own steps allow: a step is taken once half of it is owed
  const B = UI.pb, P = G.pb, r = B.rec, t0 = performance.now(); B.acc = Math.min(B.acc + dt, 0.5); let n = 0;
  while (P.i < r.steps && !G.over) { const s = r.dt[P.i] / DT_Q; if (B.acc < s * 0.5) break; if (!pbStep()) break; B.acc -= s; if (++n >= 48 || (n >= 8 && performance.now() - t0 > 14)) { if (B.acc > 0) B.acc = 0; break; } }       // (what a slow device cannot run in a frame is let go: the match slows down)
}
function pbTake(g) {       // another run of the recording takes the screen (a new one from its first step if none is given); whoever was being followed still is
  const B = UI.pb, w = UI.w, fid = w.focus ? w.focus.id : 0;
  if (g) G = g; else pbOpen(B.rec);
  B.acc = 0; UI.ended = false; UI.endT = 0; V.peek = null; $('end').hidden = true;
  V.me = G.player; w.focus = G.heroes.find(h => h.id === fid) || G.player; V.focus = w.focus; w.hold = 0; w.pickT = 0; w.deadSeen = 0;
  UI.last = {}; buildTeams(); watchButtons();
}
function pbQuiet(g) { g.fx.length = 0; g.sfx.length = 0; g.events.length = 0; }
function pbSpareNew() { const m = G; let g = null; try { g = pbOpen(UI.pb.rec); g.fxOn = false; } finally { G = m; } return g; }       // (a run nobody sees makes no effects)
function pbSpareRun(g, to, ms) {       // a spare run brought on towards match time `to`, for ms of this frame at most
  const m = G, t0 = performance.now(); G = g;
  try { let n = 0; while (g.t < to && pbStep()) if ((++n & 7) === 0 && performance.now() - t0 >= ms) break; } finally { pbQuiet(g); G = m; }
}
function pbSpares(ms) {       // every frame: the spare runs kept at their distances behind, the nearest first
  const B = UI.pb, S = B.spare, t0 = performance.now();
  if (B.ahead && B.ahead.t <= G.t) B.ahead = null;       // the screen has come to where the old run waited: it is of no more use
  if (S.length < PB_LAG.length && B.spareT <= 0) { B.spareT = 0.5; S.push(pbSpareNew()); return; }       // (setting up a match is a frame's work by itself)
  if (S.length > 1 && S[0].t < S[1].t) S.reverse();
  for (let i = 0; i < S.length; i++) { const to = G.t - PB_LAG[i], left = ms - (performance.now() - t0); if (left < 0.3) break; if (S[i].t < to) pbSpareRun(S[i], to, left); }
}
function pbShelve(g) { pbQuiet(g); g.fxOn = false; return g; }       // a run that leaves the screen: it makes no more effects
function pbSeek(t) {
  const B = UI.pb; if (!B) return; t = clamp(t, 0, B.rec.t); B.want = -1;
  const from = B.seek ? B.seek.from : G.t, S = B.spare, old = G;
  if (t < G.t - 0.25) {       // back: the nearest spare run that has not passed the moment, or a new start
    let k = -1; for (let i = 0; i < S.length; i++) if (S[i].t <= t && (k < 0 || S[i].t > S[k].t)) k = i;
    pbTake(k < 0 ? null : S.splice(k, 1)[0]); B.spareT = 0.3;
    if (!B.ahead || old.t > B.ahead.t) B.ahead = pbShelve(old);       // the run that was on the screen waits where it is, in case the way leads back there
    for (let i = S.length - 1; i >= 0; i--) if (S[i].t > t) S.splice(i, 1);       // a spare that is ahead of the screen now is no spare: new ones are started behind it
  } else {
    if (UI.ended) return;
    const a = B.ahead;
    if (a && a.t > G.t && a.t <= t) {       // forward to where the old run waits, or past it: it takes the screen again, and this one falls in behind
      B.ahead = null; pbTake(a); S.push(pbShelve(old));
      if (S.length > PB_LAG.length) { let m = 0; for (let i = 1; i < S.length; i++) if (S[i].t < S[m].t) m = i; S.splice(m, 1); }
    }
  }
  G.fxOn = false; B.seek = { to: t, from, base: G.t, t0: performance.now() }; $('app').classList.add('seek');
}
function pbSeekSlice() {       // a frame's worth of the way there (more of the frame once the plate is up: nothing else is being drawn)
  const B = UI.pb, S = B.seek, t0 = performance.now(), ms = t0 - S.t0 > 150 ? 30 : 13; let more = true;
  while (more && G.t < S.to && performance.now() - t0 < ms) { for (let k = 0; k < 16 && more && G.t < S.to; k++) more = pbStep(); pbQuiet(G); }
  if (more && G.t < S.to) {
    if (performance.now() - S.t0 > 150) { $('pbWait').hidden = false; setTxt('pbWaitT', (S.to < S.from - 0.25 ? 'Back to ' : 'On to ') + fmtTime(S.to)); $('pbWaitP').style.transform = `scaleX(${clamp((G.t - S.base) / Math.max(0.1, S.to - S.base), 0, 1).toFixed(3)})`; }
    return;
  }
  B.seek = null; B.acc = 0; G.fxOn = true; $('app').classList.remove('seek'); $('pbWait').hidden = true;
  V.cut = true; fxClear(); $('feed').innerHTML = ''; $('announce').innerHTML = ''; UI.banners.length = 0; UI.bannerT = 0;       // nothing of where it was is carried over
  const f = UI.w.focus; if (f && UI.w.mode !== 'free') { V.cam.x = f.x; V.cam.y = f.y; }
}
function pbJump(d) {       // the 15-second buttons and keys: presses in quick succession add up, and the jump is made once they stop
  const B = UI.pb; if (!B) return; const from = B.want >= 0 ? B.want : B.seek ? B.seek.to : G.t;
  if (UI.ended && d > 0) return;
  B.want = clamp(from + d, 0, B.rec.t); B.wantT = 0.24; B.drag = -1; pbTipAt(B.want);
}
function pbWant(dt) { const B = UI.pb; if (B.want < 0) return; B.wantT -= dt; if (B.wantT > 0) return; const t = B.want; B.want = -1; $('pbTip').hidden = true; UI.last.pbp = -1; if (Math.abs(t - G.t) > 0.3 || B.seek) pbSeek(t); }
const PB_ACT = { [A_MEND]: 'Heal', [A_RECALL]: 'Recalling', [A_SELL]: 'Sold an item', [A_MOOD]: 'Changed temper' };
function pbDid() {       // what the player last did, for a moment, on his plate
  const d = G.pb.did, me = G.player; if (!d || !d.ok || G.t - d.t > 1.6) return '';
  if (d.k === A_CAST) return d.a === 3 ? SPELLS[me.spell].name : skDef(me, d.a).name;
  if (d.k === A_LEVEL) return 'Learned ' + skDef(me, d.a).name;
  if (d.k === A_BUY) return 'Bought ' + ITEMS[d.a].name;
  if (d.k === A_ITEM) { const k = activeItem(me); return k ? ITEMS[k].act.name : 'Item'; }
  return PB_ACT[d.k] || '';
}
function pbHud() {
  const B = UI.pb, T = B.rec.t || 1, p = clamp(G.t / T, 0, 1), q = Math.round(p * 2000);
  if (UI.last.pbp !== q) { UI.last.pbp = q; $('pbFill').style.transform = `scaleX(${p.toFixed(4)})`; if (B.drag < 0 && B.want < 0) $('pbThumb').style.left = (p * 100).toFixed(2) + '%'; }
  setTxt('pbTime', fmtTime(G.t) + ' / ' + fmtTime(T));
  const sec = Math.floor(G.t); if (UI.last.pbs !== sec) { UI.last.pbs = sec; const tr = $('pbTrack'); tr.setAttribute('aria-valuenow', sec); tr.setAttribute('aria-valuetext', fmtTime(G.t) + ' of ' + fmtTime(T)); }
  const held = B.held ? 1 : 0; if (UI.last.pbh !== held) { UI.last.pbh = held; const b = $('pbPlay'); b.innerHTML = icon(held ? 'play' : 'pause'); b.setAttribute('aria-label', held ? 'Play' : 'Pause'); }
  if (G.pb.desync >= 0 && !B.drift) { B.drift = true; hint('This replay has drifted from what was recorded (a browser update can do that): from here on it may not be what happened.', 10); }
}
function pbAt(p) { const r = lrect($('pbTrack')); return clamp((p.x - r.left) / Math.max(1, r.width), 0, 1) * UI.pb.rec.t; }
function pbSnap(t) {       // a tap on a mark, or next to one, goes to a few seconds before it: what led to it is the thing to see (the player's own marks first)
  const B = UI.pb, tol = 9 / Math.max(1, lrect($('pbTrack')).width) * B.rec.t, me = G.player.id; let best = null, bd = tol;
  for (const m of B.rec.marks) { const d = Math.abs(m.t - t) * (m.k === 'kill' && (m.by === me || m.on === me) ? 0.6 : 1); if (d < bd) { bd = d; best = m; } }
  return best ? Math.max(0, best.t - PB_LEAD) : t;
}
function pbTipAt(t) { const k = clamp(t / (UI.pb.rec.t || 1), 0, 1) * 100, tip = $('pbTip'); $('pbThumb').style.left = k.toFixed(2) + '%'; tip.hidden = false; tip.textContent = fmtTime(t); tip.style.left = clamp(k, 4, 96).toFixed(2) + '%'; }
function pbDragShow() { pbTipAt(UI.pb.drag); }
function bindPlayback() {
  $('pbPlay').addEventListener('click', () => { if (UI.pb && !UI.ended) { pbHold(); snd('ui'); } });
  $('pbBack').addEventListener('click', () => { if (UI.pb) { snd('ui'); pbJump(-PB_JUMP); } });
  $('pbFwd').addEventListener('click', () => { if (UI.pb) { snd('ui'); pbJump(PB_JUMP); } });
  press($('pbTrack'), {
    down(p) { const B = UI.pb; if (!B || B.drag >= 0 || UI.paused) return false; if (p.type !== 'mouse' && !UI.touch) { UI.touch = true; document.body.classList.add('touch'); } B.want = -1; B.drag = pbAt(p); B.dragX = p.x; B.tap = true; pbDragShow(); },
    move(p) { const B = UI.pb; if (B && B.drag >= 0) { if (Math.abs(p.x - B.dragX) > 7) B.tap = false; B.drag = pbAt(p); pbDragShow(); } },
    up(p, cancelled) { const B = UI.pb; if (!B || B.drag < 0) return; const t = B.tap ? pbSnap(B.drag) : B.drag; B.drag = -1; $('pbTip').hidden = true; UI.last.pbp = -1; if (!cancelled) pbSeek(t); },
  });
  $('pbTrack').addEventListener('keydown', e => { const B = UI.pb; if (!B) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); pbJump(e.key === 'ArrowLeft' ? -PB_JUMP : PB_JUMP); } });
}

/* ---------------- loop ---------------- */
/* The sim, in steps that are whole counts of 1/7200 s (so that a match can be recorded as a byte a step): 1/30 s at most and four to a
   frame. What is left of a frame is carried to the next; what four steps cannot hold is let go, as before (the game slows down
   rather than skipping). */
function simulate(dt) {
  let acc = (UI.simAcc || 0) + dt, n = 0;
  while (n++ < 4) { const du = Math.min(DU_MAX, Math.floor(acc * DT_Q + 1e-6)); if (du < 4) break; tick(du); acc -= du / DT_Q; }
  UI.simAcc = acc < 1 / 30 ? acc : 0;
  if (UI.state === 'play') recTick(dt);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - UI.lastT) / 1000 || 0.016, 0.001, 0.1); UI.lastT = now;
  const t0 = performance.now(); frameStep(dt); try { keepUp(t0); } catch (e) { /* drawn as it is, then */ }
}
function frameStep(dt) {       // one turn of the game, dt seconds long: the sim, then whatever is on screen (the live game or a recording), then the HUD
  UI.fdt = dt;       // (the length of this frame, for what moves on the screen while what it shows is held: the showcase camera)
  try { muFrame(); sayWatch(); sfxWatch(); annTick(); } catch (e) { /* the match goes on without them */ }       // the music, and what the heroes have to say
  AH.on = false;       // (only a networked match in progress has a forecast of the player's hero: see netAhead, below)
  if (UI.state === 'play') {
    const me = G.player;
    if (NET.M) { if (!UI.ended && !RP.on && !UI.paused && !loading()) { readInput(); runQueue(); } else { const I = G.input; I.mx = I.my = 0; I.atk = false; } netFrame(dt); if (!NET.M) return; netAhead(); }       // a networked match does not stop for a menu: the hero stands still while one is open
    else if (!UI.paused && !LD.hold) { if (!UI.ended && !RP.on) { readInput(); runQueue(); } simulate(dt); }       // (held while the sheet it begins under is up: see loadShow)
    if (RP.on && (UI.ended || G.over || (!G.practice && !me.dead))) endReplay();       // back on his feet, or the match is over: the live game takes the screen again
    if (RP.on) { if (!replayFrame(UI.paused && !NET.M ? 0 : dt)) endReplay(); }
    if (!RP.on) {
      let tx = myX(me), ty = myY(me), rate = 9; const P = UI.pan;
      if (V.peek) { tx = V.peek.x; ty = V.peek.y; rate = 10; }       // the minimap is held, or the match is over
      else if (P && P.on) { tx = clamp(myX(me) + P.ox, 0, W); ty = clamp(myY(me) + P.oy, 0, W); rate = 22; }       // the battlefield is being dragged
      else { const a = aimPan(me, dt); if (a.x || a.y) { tx = clamp(tx + a.x, 0, W); ty = clamp(ty + a.y, 0, W); rate = 7; } }       // a long aim: lean after it
      const k = Math.min(1, dt * rate); V.cam.x += (tx - V.cam.x) * k; V.cam.y += (ty - V.cam.y) * k;
      renderFrame((UI.paused && !NET.M) || LD.hold ? 0 : dt);
    }
    drawMinimap(); updateHud(dt); drainEvents(); playWorldSfx(); loadTick(dt);
    if (G.over && !UI.ended) endMatch();
    if (UI.ended && UI.endT > 0) { UI.endT -= dt; if (UI.endT <= 0) showEnd(); }
  } else if (UI.state === 'watch') watchFrame(dt);
  else {
    if (SCV.on) { scaseFrame(); renderFrame(dt); return; }       // the Heroes view: the match behind the menu waits for it
    simulate(dt);
    UI.demoT -= dt;
    if (UI.demoT <= 0 || !UI.demoFocus || UI.demoFocus.dead) { let b = null; for (const h of G.heroes) if (!h.dead && (!b || h.lastCombatT > b.lastCombatT)) b = h; UI.demoFocus = b || G.heroes[0]; UI.demoT = 7; }
    const f = UI.demoFocus, k = Math.min(1, dt * 2.5); V.cam.x += (f.x + V.vw * 0.12 / V.z - V.cam.x) * k; V.cam.y += (f.y - V.cam.y) * k;
    renderFrame(dt); G.events.length = 0; G.sfx.length = 0;
    if (G.over || G.t > 1500) startDemo();
  }
}
function boot() {
  prefs(false);
  UI.touch = isPhone(); document.body.classList.toggle('touch', UI.touch); layoutApp();
  let ok = false; try { ok = viewInit($('cv')); } catch (e) { ok = false; if (window.console) console.error(e); }
  $('loading').hidden = true;
  if (!ok) { $('nogl').hidden = false; return; }
  { const A = UI.aq, q = UI.gfx != null ? UI.gfx : A ? Math.min(V.q, A[0]) : V.q; if (A && A[0] === q) { PACE.ec = A[1]; PACE.ri = A[2]; } else if (weakDevice()) PACE.ec = 1; for (let i = 0; i < Math.max(PACE.ec, PACE.ri); i++) { if (i < PACE.ec) PACE.st.push('ec'); if (i < PACE.ri) PACE.st.push('ri'); } setQuality(q, UI.gfx != null); econ(); }       // (found by itself within the last week)
  viewResize($('cv')); buildMenu(); bindInput(); bindPractice(); bindPlayback(); bindWd(); bindNet(); repsOpen(); startDemo(); $('menu').hidden = false; if (!netHash()) newsOpen(true);       // what is new, over the lobby
  UI.lastT = performance.now(); requestAnimationFrame(frame);
  setTimeout(netFromLink, 200);       // (opened by a table's invite link: straight to that table)
  tiltBind(); setTimeout(netBoot, 1200);       // (and the room taken up, to say that this page is here and to hear how many are)
}
prefs(false); layoutApp();      // turn the frame before anything is drawn, so the loading screen is already the right way round
const bootSoon = () => requestAnimationFrame(() => setTimeout(() => Promise.all([facesGet(), picsGet()]).then(boot), 30));       // (the heroes' faces first: they are on the page from its first moment)
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(bootSoon); else bootSoon();
