# Shardfall Arena 3D

A 5v5 arena battle that runs in the browser: twenty-six heroes, three lanes and a jungle. Play against bots, fight a 1v1, hold three lanes
against fifteen waves of monsters and fallen heroes in Wave Defense, or sit down at a table with friends by sending them a link.

**Play it: https://lyletayag56-bot.github.io/shardfall-arena/**

Nothing to install and no account needed. Press **Friends** to host a table; the table shows an invite link to send.

## What is here

- `index.html` is the whole game, one page (it loads three.js r128 and two fonts from public CDNs).
- `voice/` holds what the heroes say aloud: one file for each hero that has lines (so far Halvar, Odile and Vance), and one for the announcer, fetched when
  he is first met. The music is not a file: like every other sound it is made in the page as it plays.
- `cover.jpg`, the icons and `manifest.webmanifest` are what a link to the page shows elsewhere, and what a phone uses when the
  page is added to its home screen.
- `source/` holds what `index.html` is built from: `source/src/` in the order `source/build.js` lists, joined into one script.
  `source/tools/` holds the map editor (a page fragment that writes a layout of the map as a short string of edits) and the
  tools that check such a layout with the game's own rules before it goes into the game. `voice_build.js` makes a hero's voice
  file out of the lines written in `source/src/06v_voice.js`. `source/voice_src/` holds the recordings of a hero whose lines
  were spoken elsewhere (Odile, Vance), one for each line. `sfx/` and `source/sfx_src/` are the same for a hero's recorded sound effects
  (`tools/sfx_build.js`). `tools/eleven_make.js` makes the recordings of the other heroes with ElevenLabs, from the lines in
  `06v_voice.js` and the voices and sounds listed in `tools/eleven_cast.js`, and packs each hero that has all of his.

Playing together needs no server of the game's own: pages find each other through public MQTT relays and, where two devices
can reach each other, talk directly over WebRTC.
