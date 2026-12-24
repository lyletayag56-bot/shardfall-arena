# Shardfall Arena 3D

A 5v5 arena battle that runs in the browser: twenty-seven heroes, three lanes and a jungle. Play against bots, fight a 1v1, hold three lanes
against fifteen waves of monsters and fallen heroes in Wave Defense, or sit down at a table with friends by sending them a link.

**Play it: https://lyletayag56-bot.github.io/shardfall-arena/**

Nothing to install and no account needed. Press **Friends** to host a table; the table shows an invite link to send.

## What is here

- `index.html` is the whole game, one page (it loads three.js r128 and two fonts from public CDNs).
- `models/` holds the painted figures, one file for each hero, soldier and beast, and `art/` what the map, the towers, the hall of the heroes and the
  signs of skills and items are painted with. The page asks for a hero's file when the hero is needed. How they are made is in
  `source/figures/README.md`.
- `voice/` holds what the heroes say aloud: one file for each hero that has lines (so far Halvar, Odile and Vance), and one for the announcer, fetched when
  he is first met. The music is not a file: like every other sound it is made in the page as it plays.
- `cover.jpg`, the icons and `manifest.webmanifest` are what a link to the page shows elsewhere, and what a phone uses when the
  page is added to its home screen.
- `source/` holds what `index.html` is built from: `source/src/` in the order `source/build.js` lists, joined into one script.
  `source/tools/` holds the map editor (a page fragment that writes a layout of the map as a short string of edits) and the
  tools that check such a layout with the game's own rules before it goes into the game. `voice_build.js` makes a hero's voice
  file out of the lines written in `source/src/06v_voice.js`. `source/voice_src/` holds the recordings of a hero whose lines
  were spoken elsewhere (Odile, Vance), one for each line. `sfx/` and `source/sfx_src/` are the same for a hero's recorded sound effects
  (`tools/sfx_build.js`).

The heroes' bodies are shaped from [MakeHuman](https://github.com/makehumancommunity/makehuman)'s base mesh (CC0). All the paint was made with
[FLUX.2 [klein] 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) (Apache License 2.0) over this project's own guide pictures.

Playing together needs no server of the game's own: pages find each other through public MQTT relays and, where two devices
can reach each other, talk directly over WebRTC.
