# Shardfall Arena 3D

A 5v5 arena battle that runs in the browser: twenty-two heroes, three lanes and a jungle. Play against bots, fight a 1v1, queue
for a quick match with whoever is online, or sit down at a table with friends by sending them a link.

**Play it: https://lyletayag56-bot.github.io/shardfall-arena/**

Nothing to install and no account needed. Press **Quick match** to queue for a 5v5, a Brawl or a 1v1 with whoever else is
looking: a full match starts at once, and a 5v5 or a Brawl that is not full after half a minute starts with those who are
there, bots taking the places left. Press **Friends** to host a table; the table shows an invite link to send.

## What is here

- `index.html` is the whole game, one page (it loads three.js r128 and two fonts from public CDNs).
- `cover.jpg`, the icons and `manifest.webmanifest` are what a link to the page shows elsewhere, and what a phone uses when the
  page is added to its home screen.
- `source/` holds what `index.html` is built from: `source/src/` in the order `source/build.js` lists, joined into one script.
  `source/tools/` holds the map editor (a page fragment that writes a layout of the map as a short string of edits) and the
  tools that check such a layout with the game's own rules before it goes into the game.

Playing together needs no server of the game's own: pages find each other through public MQTT relays and, where two devices
can reach each other, talk directly over WebRTC.
