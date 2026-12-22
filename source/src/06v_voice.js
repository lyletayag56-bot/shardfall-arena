/* ============================================================
   What a hero says.

   A hero with lines (SAY_LINES: all of them, Vance with only a few) talks: as a match begins, at his casts, at some of his blows, over a
   kill, as he falls and when he is back, when he is nearly spent, when he goes home, when the match is won or lost, and now
   and then to himself (or to what he carries) when nothing else is going on. A line is his voice and nothing else: nothing
   is written on the screen in a match. Under his name in the menu stands the line he greets the player with.

   He speaks to the one who plays him and to nobody else: a line belongs to the screen and not to the game, and on a
   screen where he is somebody else's hero, or the game's, he is silent. The sim
   knows nothing of any of this. Lines are found in what the sim already tells the view (the effect of a cast, or another
   effect of the hero's own, as Odile's reflection striking; the events of a kill: sayFx, sayEv) and in what can be read off
   the hero each frame (sayWatch). One line at a time for each hero: a
   weightier one (SAY_PRI) cuts in on a lighter, and some kinds are left out now and then (SAY_CH), so that a blow struck
   twice a second is not a word twice a second.

   The voice is one file for each hero, every line in it one after another with a silence between (made by
   tools/voice_build.js, which also writes where each line lies in it: SAY_AT). It is fetched when the hero is first met and
   is not waited for: until it is here, and wherever it cannot be had, he is silent.

   Most heroes name their casts the same way: one, two and four are the skills by their place in his list, ult the third,
   again a second press or what the skill is in his other form. Their recordings are made by tools/eleven_make.js.
   ============================================================ */
const SAY_LINES = /*LINES<*/{
  halvar: {
    voice: 'bm_george', speed: 0.9, pitch: 0.94, warm: 2.5, under: ['sov', 'collapse'],       // (for tools/voice_build.js: whose voice it is made with, how fast, how much lower, how much weight it is given, and which kinds the thing in the lantern says with him)
    cast: { 0: 'gyre', 7: 'disc', 4: 'palm', 1: 'echoes', 5: 'vault', 2: 'sov', 6: 'collapse' },       // which line goes with which cast (h.castI)
    pick: ['The road goes on. So do I.', 'A lantern and two hands. It is enough.'],
    start: ['Easy now. We only just got here.', 'Another road. Another fight.'],
    gyre: ['Turn with me.', 'Mind the fist.', 'Here it comes.'],
    palm: ['Breathe out.', 'Up you go.'],
    disc: ['Catch.', 'Sunfire.'],
    echoes: ['Stand up, old friends.', 'Smoke remembers.', 'With me, all of you.'],
    vault: ['Lend me your shoulder.', 'Over we go.'],
    sov: ['The lantern is open.', 'Come out, then. Stretch.', 'Enough. Let it burn.'],
    collapse: ['All of it. At once.', 'Back into the dark with you.'],
    atk: ['Again.', 'Stay down.', 'Too slow.', 'Feel that?', 'Stand still.', 'Not done yet.', 'And another.'],
    kill: ['You fought well. Rest now.', 'It was hungry. I am sorry.', 'One less on the road.', 'The lantern is fed.'],
    multi: ['Slow down. Leave some for me.'],
    death: ['Keep the light... burning.', 'So this is where the road ends.'],
    respawn: ['Not yet, it seems.', 'The wick still holds.'],
    low: ['Hold, heart. Hold.'],
    recall: ['A moment. Only a moment.'],
    roam: ['Patience. We will eat soon.', 'Quiet in there.', 'The road is long. Good.', 'I hear you. Not yet.', 'One step, then the next.', 'Somewhere ahead, a fight.', 'Still warm, old friend?', 'Keep walking.'],
    win: ['A good road. Let us walk another.'],
    lose: ['A long road. No shame in it.'],
  },
  odile: {
    takes: 'voice_src/odile', under: ['twin'], underBy: 1.06, underLate: 0.11,       // (for tools/voice_build.js: her lines are recordings, one for each, in that folder; her reflection says its own lines with her, a little higher, a moment later)
    cast: { 0: 'walk', 1: 'anneal', 5: 'rise', 2: 'quick' },
    fx: { twin: 'twin' },       // which line goes with which other effect of hers (its k)
    pick: ['Like what you see? Look closer.', 'Oh, you chose well, darling.'],
    start: ['Shall we dance?', 'Well, well... who breaks first?'],
    walk: ['Catch me!', 'Behind you!', 'Now you see me...', 'Ooh, so many of you!'],
    anneal: ['Patience, darling... patience.', 'Hush now. Let the glass set.'],
    rise: ['Now... where were we?', 'Sharp again!'],
    quick: ['Try to keep up!', 'Faster... faster!', 'Oh, now it gets fun!'],
    twin: ['The two of us!', 'She wants a turn, too.', 'Say hello to my reflection.'],
    atk: ['Touché!', 'Ha! Too slow!', 'Sloppy!', 'Oh, hold still.', 'Again?', 'Did that hurt?', 'Is that all?', 'Mind the edge!'],
    kill: ['Shattered. What a pity.', 'Oh... you cracked first.', 'A clean break. How lovely!', 'Do sweep up the pieces.'],
    multi: ['Oh! Look how they all fall to pieces!'],
    death: ['Oh... I cracked.', 'Seven years of bad luck, darling... all yours.'],
    respawn: ['Miss me?', 'Good as new. Better, even!'],
    low: ['Careful! I chip easily.'],
    recall: ["Don't go anywhere, darling."],
    roam: ['Oh, I do like my reflection today.', "Who is the fairest? Don't answer that.", 'Stand closer together, do. It saves me walking.', 'A blade should be seen through... never seen coming.', 'Hush... I hear footsteps.', 'Is nobody going to ask me to dance?', 'So quiet. Come out and play!', 'The light loves me. It always has.'],
    win: ['Flawless! But you knew that.'],
    lose: ['Even the prettiest glass breaks...'],
  },
  vance: {
    takes: 'voice_src/vance',       // (recordings, one for each line)
    cast: { 2: 'siege' }, ch: { atk: 0.32 },       // (ch: how often he says a kind of line, where that is not as often as the others do: he has few words for a blow)
    pick: ["Pressure's up. Point me at something."],
    start: ["Boiler's hot. Let's go to work."],
    atk: ['Eat that!', 'Reloading!', 'Hold still...', 'Ha! Still smoking!'],
    siege: ['Braces down... now we lay siege!'],
    kill: ['Burnt to a cinder. Shame.'],
    death: ["Boiler's... gone cold..."],
    roam: ['Never trust a quiet lane.', 'Easy, old girl. Not yet.', 'Smells like rain. Bad for the powder.'],
  },
  bram: {
    takes: 'voice_src/bram', pitch: 0.96, warm: 2, cast: { 0: 'one', 4: 'again', 1: 'two', 2: 'ult' },
    pick: ['My shield is yours. So is my word.', 'Stand behind me. That is what I am for.'],
    start: ['Shields up. We hold together.', 'I swore an oath. Today I keep it.'],
    one: ['Make way!', 'Shield first!', 'Move, or be moved!'], again: ['Up with you!', 'Off your feet!'], two: ['Hold the line!', 'Not one step back!'], ult: ['The earth answers!', 'Break, and be still!'],
    atk: ['Stand down!', 'For the oath!', 'Yield!', 'Again!', 'Have at you!'],
    kill: ['Rest now. It is over.', 'You were warned.', 'The gate stays shut.'], multi: ['Let them come. I have not moved.'],
    death: ['My oath... is kept.', 'Hold... without me.'], respawn: ['The oath still stands. So do I.'], low: ['I have held worse than this.'], recall: ['A moment to mend the shield.'],
    roam: ['A wall is only as good as its watchman.', 'Keep close. I will take the first blow.', 'Quiet roads make me check my straps.', 'Steady on. No one falls today.'],
    win: ['We held. All of us.'], lose: ['The wall fell. The oath did not.'],
  },
  thorn: {
    takes: 'voice_src/thorn', pitch: 0.94, warm: 2, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['They put me in chains. I kept the chains.', 'Who needs dragging?'],
    start: ['No more cages.', 'Let us see who pulls harder.'],
    one: ['Get over here!', 'Come closer!', 'You are not leaving!'], two: ['Feel that in your bones!', 'Shake!'], ult: ['All of you! To me!', 'Nobody walks away!'],
    atk: ['Break!', 'Stay put!', 'Hah! Soft!', 'Go on, hit me!', 'Rattle, rattle.'],
    kill: ['End of your chain.', 'Dragged down.', 'Now you know the weight.'], multi: ['Plenty of chain for everyone!'],
    death: ['Free... at last.', 'The links... give out.'], respawn: ['Takes more than that to hold me.'], low: ['Hit harder. I dare you.'], recall: ['Back in a bit. Do not wander.'],
    roam: ['Every link was a year. I count them still.', 'Hear that rattle? So do they.', 'I do not like walls. I like breaking them.', 'Somebody out there needs a pull.'],
    win: ['No chain holds us!'], lose: ['I have been beaten before. I got up.'],
  },
  kaela: {
    takes: 'voice_src/kaela', cast: { 0: 'one', 10: 'again', 1: 'two', 2: 'ult' },
    pick: ['First blood is mine. So is the last.', 'Pick a blade. I will still win.'],
    start: ['Finally. I was getting bored.', 'Three beats, and you are done.'],
    one: ['One!', 'Keep up!', 'On my count!'], again: ['And three!', 'Down you go!'], two: ['Through you!', 'Too slow!'], ult: ['Now I am angry!', 'See red!'],
    atk: ['Ha!', 'Bleed!', 'Faster!', 'Is that your guard?', 'Again!'],
    kill: ['Lesson over.', 'You missed a beat.', 'Next!'], multi: ['Line up! I have all day!'],
    death: ['Not... like this.', 'Good... hit.'], respawn: ['That one did not count.'], low: ['A little blood never stopped me.'], recall: ['Do not start without me.'],
    roam: ['My blade is thirsty.', 'One, two, three. One, two, three.', 'I only lose when I stop moving.', 'Somebody give me a real fight.'],
    win: ['Was there ever any doubt?'], lose: ['Again. Right now. Again!'],
  },
  rook: {
    takes: 'voice_src/rook', pitch: 0.9, warm: 3, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Mountain in the way? Not for long.', 'Big hammer. Simple plan.'],
    start: ['Time to break something.', 'Point me at the biggest one.'],
    one: ['Crack!', 'Down!', 'Smash!'], two: ['Hear me roar!', 'Come on, then!'], ult: ['Round and round!', 'Everybody move!'],
    atk: ['Hrah!', 'Flat!', 'Bigger!', 'One more!', 'Oops.'],
    kill: ['Pebble.', 'Broke him. Did not mean to. Did a little.', 'Rocks hit back harder.'], multi: ['Ha ha! Rubble! All rubble!'],
    death: ['Timber...', 'Big man... falls loud.'], respawn: ['Who moved the ground?'], low: ['Just a scratch. A deep one.'], recall: ['Need a bite. Back soon.'],
    roam: ['I miss the mountain. It was quiet.', 'My hammer has a name. It is Hammer.', 'Walking makes me hungry.', 'Small trees here. Very small.'],
    win: ['Mountain broken! Now we eat!'], lose: ['Hm. Harder mountain.'],
  },
  vex: {
    takes: 'voice_src/vex', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['You will not see me. They never do.', 'Give me a name.'],
    start: ['The dusk is patient. I am not.', 'Someone here is already dead.'],
    one: ['Hush.', 'From the dark.', 'Caught you.'], two: ['Behind you.', 'Gone.'], ult: ['You are marked.', 'Your name is on my list.'],
    atk: ['Shh.', 'Quietly now.', 'Bleed slow.', 'Mm. There.'],
    kill: ['Crossed off.', 'No one heard.', 'They always look back. Too late.'], multi: ['A long list. A short night.'],
    death: ['Back... to the dusk.', 'So... you saw me.'], respawn: ['Shadows do not stay dead.'], low: ['Time to disappear.'], recall: ['I was never here.'],
    roam: ['Footsteps. Not mine.', 'Everyone has a shadow. I borrow them.', 'The dark tells me things.', 'Wait. Let them come alone.'],
    win: ['The list is finished.'], lose: ['I will remember every face.'],
  },
  tavi: {
    takes: 'voice_src/tavi', pitch: 1.04, ch: { again: 0.4 }, cast: { 0: 'one', 4: 'again', 5: 'again', 1: 'two', 2: 'ult' },
    pick: ['Fast hands, faster feet!', 'Bet you cannot catch me.'],
    start: ['Race you to the middle!', 'Sun is up. Rings are out.'],
    one: ['Tag!', 'Catch this!', 'Glint, glint!'], again: ['Surprise!', 'Come back to me!'], two: ['Rings for everyone!', 'Pick one!'], ult: ['Ride the sand!', 'And I am gone!'],
    atk: ['Hup!', 'Missed me!', 'Quick, quick!', 'Ha!', 'Over here!'],
    kill: ['Left you in the dust!', 'Blink, and it is over.', 'You owe me a drink.'], multi: ['Did you see that? Tell me you saw that!'],
    death: ['Too... slow...', 'Sand... in my eyes.'], respawn: ['Where were we? Running!'], low: ['Ow, ow! Time to dance away!'], recall: ['Water break!'],
    roam: ['My grandmother could outrun these fellows.', 'Never stand still. Dunes do not.', 'Is it me, or is everybody slow today?', 'I can smell gold from here.'],
    win: ['Fastest win in the desert!'], lose: ['Best of three?'],
  },
  kiri: {
    takes: 'voice_src/kiri', pitch: 1.04, ch: { ult: 0.4 }, cast: { 0: 'one', 1: 'two', 7: 'again', 8: 'again', 2: 'ult' },
    pick: ['Two faces. Which one do you trust?', 'The heron watches. The tiger waits.'],
    start: ['The moon and the sun, both hungry.', 'Paper first. Then claws.'],
    one: ['Sleep there, little ward.', 'Mind the paper.'], two: ['Fly far!', 'Find them.', 'Straight and true.'], again: ['Pounce!', 'Mine!', 'Run, run!'], ult: ['Turn the mask!', 'Now the tiger!', 'Come out and hunt!'],
    atk: ['There.', 'And there.', 'Tsk.', 'Do not blink.'],
    kill: ['Folded and put away.', 'Which face did you see last?', 'The spirits thank you.'], multi: ['Both of us are fed.'],
    death: ['The mask... cracks.', 'An eclipse... ends.'], respawn: ['A new mask. The same teeth.'], low: ['Careful. Paper tears.'], recall: ['One moment. My mask is crooked.'],
    roam: ['She wants to hunt. I say, not yet.', 'Every shrine has a door. I find the back one.', 'Hush, tiger. Soon.', 'The herons are restless tonight.'],
    win: ['Both faces are smiling.'], lose: ['Then we wear mourning white.'],
  },
  lyra: {
    takes: 'voice_src/lyra', air: 1.5, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['You may kneel. The cold will help.', 'Winter chooses well.'],
    start: ['My court is in session.', 'Let the frost settle.'],
    one: ['Shatter.', 'Begone.', 'Cold enough?'], two: ['Stay where you are.', 'Do not move.'], ult: ['Fall, stars of winter!', 'The sky obeys me!'],
    atk: ['Beneath me.', 'Bow.', 'Tiresome.', 'Freeze.'],
    kill: ['Another statue for the garden.', 'You were warm once.', 'Dismissed.'], multi: ['Winter takes them all.'],
    death: ['I... melt.', 'The throne... is empty.'], respawn: ['Winter always returns.'], low: ['You dare?'], recall: ['The queen withdraws. Briefly.'],
    roam: ['So much mud. So little marble.', 'I once froze a sea because it was loud.', 'Listen. That is snow, thinking.', 'A crown is only cold until you wear it.'],
    win: ['As decreed.'], lose: ['Spring comes, even for me.'],
  },
  zephyr: {
    takes: 'voice_src/zephyr', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Smell that? Rain is coming.', 'I do not chase storms. I call them.'],
    start: ['The wind is with us.', 'Pressure is dropping. Good.'],
    one: ['Blow through!', 'Straight on the wind!', 'Gale!'], two: ['Round you go!', 'Spin, spin!'], ult: ['Stand clear! Here it comes!', 'Sky, open!'],
    atk: ['Gust!', 'Whoosh!', 'Hold your hat!', 'Off you go!'],
    kill: ['Gone with the wind.', 'You should have checked the weather.', 'Blown out like a candle.'], multi: ['Now that is a proper storm!'],
    death: ['The air... goes still.', 'Just... a breeze.'], respawn: ['Every storm comes round again.'], low: ['Rough weather, this!'], recall: ['Drifting home a while.'],
    roam: ['Clouds have terrible manners, and I adore them.', 'North wind says there is trouble ahead.', 'A quiet sky is a sky holding its breath.', 'I left my umbrella. On purpose.'],
    win: ['Clear skies ahead!'], lose: ['Even storms blow out.'],
  },
  orin: {
    takes: 'voice_src/orin', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['The thornwood sends its regards.', 'Iron leaves fall in any season.'],
    start: ['Tread lightly. The roots are listening.', 'The wood wants its due.'],
    one: ['Rooted. Ready.', 'Steady now.'], two: ['Mind the barbs!', 'Cut deep!', 'There. Marked.'], ult: ['Bloom!', 'The brambles have you!'],
    atk: ['Fall.', 'Skip along.', 'One leaf, five cuts.', 'Hold still.'],
    kill: ['You will feed the roots.', 'The wood is patient. I am quick.', 'Leaf to earth.'], multi: ['Autumn comes all at once.'],
    death: ['Back... to the soil.', 'Plant something... over me.'], respawn: ['What is cut grows back.'], low: ['Bark is thin. Careful.'], recall: ['I need water and a little sun.'],
    roam: ['These trees have not been spoken to in years.', 'Somebody has been cutting green wood here.', 'Leave no trail. Follow every one.', 'Iron rusts. The forest waits.'],
    win: ['The wood stands. We stand.'], lose: ['Even a burnt forest has seeds.'],
  },
  mira: {
    takes: 'voice_src/mira', pitch: 1.03, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Watch your step. I mean it.', 'Three arrows. One of them is for you.'],
    start: ['Tracks everywhere. Easy hunting.', 'Nobody step on the leaves I moved.'],
    one: ['Three away!', 'Take your pick!', 'Loose!'], two: ['Snare is set.', 'Go on, take a step.'], ult: ['I see everything.', 'Eyes open!'],
    atk: ['Got you.', 'Bullseye!', 'Next arrow.', 'Limp for me.', 'Clean shot.'],
    kill: ['Good hunt.', 'Bagged one!', 'Should have watched your feet.'], multi: ['The whole herd!'],
    death: ['Caught... in my own woods.', 'Missed... one.'], respawn: ['Back on the trail.'], low: ['I am the one bleeding? Not good.'], recall: ['Restocking arrows.'],
    roam: ['Fox went by here. Smart fox.', 'Downwind. Always downwind.', 'I count traps to fall asleep.', 'Shh. Something is breathing.'],
    win: ['Dinner is on me!'], lose: ['Every hunter goes home empty some days.'],
  },
  sera: {
    takes: 'voice_src/sera', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Every dawn begins with one voice.', 'I will sing you home.'],
    start: ['Take heart. The light is up.', 'Together, on my breath.'],
    one: ['Be mended.', 'Light, find them.', 'Up again, dear one.'], two: ['Be still!', 'The light holds you.'], ult: ['Sing with me!', 'No one falls while I sing!'],
    atk: ['Forgive me.', 'Shine.', 'Enough of this.', 'Away from them!'],
    kill: ['Go gently.', 'May you wake somewhere kinder.', 'I am sorry it was me.'], multi: ['The dawn does not ask twice.'],
    death: ['Keep... singing.', 'The last note... is soft.'], respawn: ['Morning again.'], low: ['My voice is shaking. Not my hands.'], recall: ['A breath between verses.'],
    roam: ['Do you hear it? The birds are early.', 'I hum when I am frightened. Do not tell them.', 'There is always light. Sometimes you carry it.', 'Is anyone hurt? Tell me honestly.'],
    win: ['Hear that? That is all of us!'], lose: ['We will sing it better tomorrow.'],
  },
  miel: {
    takes: 'voice_src/miel', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Sweet as honey. Mostly.', 'The girls like you. That is rare.'],
    start: ['Everyone fed? Good. Off we go.', 'Wake up, my darlings.'],
    one: ['Go on, girls!', 'Sting them!', 'Fly, fly!'], two: ['Come and sit in the honey.', 'Fresh comb!'], ult: ['The queen is out!', 'All of you, swarm!'],
    atk: ['Shoo!', 'Buzz off!', 'Sticky, is it?', 'Mind the bees!'],
    kill: ['They did ask nicely first.', 'Oh dear. Allergic?', 'Back to the hive, girls.'], multi: ['Goodness! Hungry today, are we?'],
    death: ['Look after... the hive.', 'Oh... so sleepy.'], respawn: ['They would not stop buzzing until I got up.'], low: ['Somebody pass the honey, quick!'], recall: ['Popping home for a jar.'],
    roam: ['Clover to the left. Lovely.', 'Never lie to a bee. They remember.', 'You look thin. Have some honey.', 'The queen says hello. She is being polite.'],
    win: ['Honey cakes for everyone!'], lose: ['There, there. Honey helps.'],
  },
  hesta: {
    takes: 'voice_src/hesta', pitch: 0.92, warm: 2, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['They will hear us coming. Good.', 'I am the loudest thing on this field.'],
    start: ['Sound the advance!', 'Let them know we are here!'],
    one: ['Coming through!', 'Onward!', 'Clear the road!'], two: ['Look at me!', 'Your quarrel is with me!', 'Hear that? Come here!'], ult: ['Stand as one!', 'Under the bronze, all of you!'],
    atk: ['Ring!', 'Louder!', 'Dong!', 'Is that all you have?'],
    kill: ['Silence, at last.', 'That one rang hollow.', 'Announce that!'], multi: ['Hear the bells! They toll for all of you!'],
    death: ['The gong... goes quiet.', 'Sound... the retreat.'], respawn: ['Second verse! Louder!'], low: ['Dented! Not broken!'], recall: ['Hold them. I need a polish.'],
    roam: ['My ears have been ringing since I was nine.', 'Chin up. We are a parade.', 'Too quiet. I can fix that.', 'Bronze remembers every blow. So do I.'],
    win: ['Ring it out! We have won!'], lose: ['Then we march home with our heads high.'],
  },
  sorrel: {
    takes: 'voice_src/sorrel', pitch: 0.95, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['One breath. One shot.', 'I will be a long way off. You will not.'],
    start: ['Wind from the west. Noted.', 'Finding a perch.'],
    one: ['Fading.', 'You did not see me.'], two: ['Too close!', 'Back off!'], ult: ['Four rounds. Count them.', 'I have you.'],
    atk: ['Breathe out.', 'Hit.', 'Reloading.', 'On target.', 'Steady.'],
    kill: ['Dropped.', 'Never heard it, did you?', 'One shell. One fool.'], multi: ['I brought enough for everyone.'],
    death: ['Missed... the last one.', 'Cold... on the moor.'], respawn: ['Right. New perch.'], low: ['Hit. I need distance.'], recall: ['Falling back to reload.'],
    roam: ['The moor teaches you to lie still.', 'Grouse are harder than this.', 'Mist would be nice.', 'Somebody is whistling. Bad habit.'],
    win: ['Clean work. Tea?'], lose: ['Wind changed. It happens.'],
  },
  senka: {
    takes: 'voice_src/senka', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Hold still. I am taking your measure.', 'I sew best in the dark.'],
    start: ['Such poor stitching over there.', 'Put out the lamps, and we begin.'],
    one: ['Needles.', 'Pins and needles!', 'A little stitch.'], two: ['You are tied to this spot.', 'Stay for the fitting.'], ult: ['Lights out.', 'Good night, everyone.'],
    atk: ['Snip.', 'A tuck here.', 'Hold still, please.', 'Loose thread.'],
    kill: ['Finished to measure.', 'It suited you.', 'A shroud. My finest work.'], multi: ['A matching set!'],
    death: ['Too close... to the flame.', 'Undone... at the seam.'], respawn: ['Mended. You can hardly see the scar.'], low: ['Careful! This is silk!'], recall: ['I left my good thread at home.'],
    roam: ['Moths do not love the lamp. We resent it.', 'Who made that cloak? They should be ashamed.', 'The dark has such a lovely drape.', 'Soft wings. Sharp hands.'],
    win: ['A perfect fit.'], lose: ['Unpick it. Begin again.'],
  },
  zephyrus: {
    takes: 'voice_src/zephyrus', pitch: 0.95, warm: 1.5, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['The high eyries have sent their best.', 'Look up. That is where I will be.'],
    start: ['Wings wide! Into the wind!', 'The sky has already chosen a side.'],
    one: ['Follow my wind!', 'Skyward!', 'Cut through!'], two: ['Turn it back on them!', 'The wind guards me!'], ult: ['From the heights!', 'Thunder, with me!'],
    atk: ['Strike!', 'Swift!', 'Talons out!', 'Too low!'],
    kill: ['Grounded.', 'You were never meant to fly.', 'The storm has passed over you.'], multi: ['The whole sky falls on them!'],
    death: ['Lift me... once more.', 'My wings... are heavy.'], respawn: ['The wind has not finished with me.'], low: ['I have flown through worse!'], recall: ['Back to the nest. Briefly.'],
    roam: ['From up there, every war looks small.', 'I can hear a mouse at a thousand feet.', 'The ground is so slow.', 'Feathers itch before lightning.'],
    win: ['Let them hear it in the eyries!'], lose: ['A fallen feather is not a fallen bird.'],
  },
  caelen: {
    takes: 'voice_src/caelen', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Everything worth making can be broken.', 'Mind the edges. All of me is edges.'],
    start: ['Let us see how the light falls.', 'A clean canvas. For now.'],
    one: ['Splinter.', 'Sharp, is it not?', 'Hold this for me.'], two: ['Reflect on that.', 'Let the light through!'], ult: ['Shatter, all of it!', 'Every piece, now!'],
    atk: ['A shard.', 'Another facet.', 'Delicately.', 'Do not touch the glass.'],
    kill: ['You had a flaw. I found it.', 'Lovely. In pieces.', 'I will use the fragments.'], multi: ['A mosaic! At last!'],
    death: ['A crack... from end to end.', 'Sweep me up... gently.'], respawn: ['Melted down. Made again.'], low: ['I am rather fragile just now.'], recall: ['The furnace needs me.'],
    roam: ['My hand was flesh once. This one is steadier.', 'Glass is only sand that learned to hold still.', 'Every window wants to be looked through.', 'Listen. It sings before it breaks.'],
    win: ['Flawless. I shall sign it.'], lose: ['Then it was only a study.'],
  },
  sari: {
    takes: 'voice_src/sari', pitch: 0.96, cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['We have met before. You will remember later.', 'I am never late. Time is early.'],
    start: ['I have seen how this ends. Shall we?', 'The sand is running.'],
    one: ['Tick, tick!', 'Mind the gears!', 'Slow down!'], two: ['Back you go!', 'Let us try that again.'], ult: ['Time, stand still!', 'Hold that thought!'],
    atk: ['Tock.', 'I saw that coming.', 'A second too late.', 'Clockwork!'],
    kill: ['Out of time.', 'You did that last time, too.', 'Your hour is up.'], multi: ['All in the same minute! Tidy!'],
    death: ['Not yet... I was not... yet.', 'The last grain... falls.'], respawn: ['Let us call that a rehearsal.'], low: ['Rewind, rewind, rewind!'], recall: ['Back where I started. As usual.'],
    roam: ['This was all sea once. Will be again.', 'I buried a watch here. Or I am about to.', 'Do not ask me the time. I get emotional.', 'Sand in the gears. Sand in everything.'],
    win: ['Right on time!'], lose: ['In another hour, we won.'],
  },
  hana: {
    takes: 'voice_src/hana', pitch: 0.97, cast: { 0: 'one', 4: 'again', 1: 'two', 2: 'ult' },
    pick: ['My clan is gone. Their folds remain.', 'One sheet. A thousand cuts.'],
    start: ['A name is written on every crane.', 'No sound. No trace.'],
    one: ['Fly.', 'Three cranes.', 'Find them.'], again: ['Here.', 'Fold.'], two: ['Storm of paper!', 'Turn the page!'], ult: ['A thousand folds!', 'This is your last page!'],
    atk: ['Crease.', 'Cut.', 'Marked.', 'Thin, isn\'t it?'],
    kill: ['Folded.', 'Your story ends here.', 'Burn, and be forgotten.'], multi: ['The whole book, closed.'],
    death: ['Only... paper.', 'Let me... burn bright.'], respawn: ['Unfold. Begin again.'], low: ['I am coming apart.'], recall: ['I need clean paper.'],
    roam: ['Paper remembers every fold.', 'I fold one crane for each of them.', 'The mask is to the side. I am still myself.', 'Rain. I hate rain.'],
    win: ['The clan can rest tonight.'], lose: ['Crumpled. Not torn.'],
  },
  golgoth: {
    takes: 'voice_src/golgoth', pitch: 0.76, warm: 4, room: 'hall', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['All things rot. I am what comes after.', 'The forest... walks.'],
    start: ['We grow.', 'The ground is hungry.'],
    one: ['Roots!', 'Take hold.', 'Up from below.'], two: ['Breathe deep.', 'Spores.'], ult: ['The rot rises!', 'Bloom from their bones!'],
    atk: ['Crush.', 'Soft.', 'Feed me.', 'Hrrm.'],
    kill: ['Good soil.', 'Sleep under the moss.', 'You will be mushrooms.'], multi: ['A feast. For the roots.'],
    death: ['I go... to seed.', 'Rot... returns.'], respawn: ['Dead things grow best.'], low: ['Bark splits. Sap runs.'], recall: ['Back to the dark earth.'],
    roam: ['Slow is only another word for sure.', 'I had a name before the moss.', 'Little ones live on my back. They like the view.', 'Rain soon. Good.'],
    win: ['Now... everything grows.'], lose: ['We wait. We always wait.'],
  },
  zarek: {
    takes: 'voice_src/zarek', cast: { 0: 'one', 1: 'two', 13: 'four', 2: 'ult' },
    pick: ['Careful, I am live.', 'You bring the metal. I bring the storm.'],
    start: ['Circuit closed. Let\'s go!', 'Feel your hair standing up? That is me.'],
    one: ['Zap!', 'Catch the arc!', 'Discharge!'], two: ['Rods down!', 'Do not cross the line!'], four: ['Grounded!', 'Spire in!'], ult: ['Full voltage!', 'Everything I have got!'],
    atk: ['Spark!', 'Static!', 'Shocking, right?', 'Hot wire!'],
    kill: ['Short circuit.', 'Overloaded!', 'You should have been insulated.'], multi: ['Chain reaction! Yes!'],
    death: ['Power... out.', 'Lost... the current.'], respawn: ['And we are back on!'], low: ['Low charge! Very low charge!'], recall: ['Going to recharge.'],
    roam: ['Smells like copper. I love it.', 'Do not hug me. Learned that one the hard way.', 'I can hear the clouds humming.', 'Lightning does strike twice. I insist on it.'],
    win: ['Light it up! We won!'], lose: ['Blown fuse. We will fix it.'],
  },
  nerith: {
    takes: 'voice_src/nerith', room: 'hall', cast: { 0: 'one', 1: 'two', 2: 'ult' },
    pick: ['Do you hear the bell? It is for you.', 'Drift with me a while.'],
    start: ['The tide is coming in.', 'Hold your breath, little ones.'],
    one: ['Out, and home again.', 'Ebb and flow.', 'With the tide!'], two: ['Float away.', 'Such a pretty bubble.'], ult: ['The drowned hour strikes!', 'Come down to the deep!'],
    atk: ['Does it sting?', 'Hush.', 'Going numb?', 'Drift.'],
    kill: ['The sea keeps you now.', 'Sink softly.', 'Another pearl for my string.'], multi: ['The deep is wide enough for all of you.'],
    death: ['Dry... so dry.', 'The bell... goes under.'], respawn: ['The tide always turns.'], low: ['The water is leaving me.'], recall: ['Back to the salt.'],
    roam: ['Your moon pulls at me. It is very rude.', 'Nobody drowns in air. How strange.', 'I had legs once. I do not miss them.', 'Ships sing, too, on the way down.'],
    win: ['High water! And ours!'], lose: ['Low tide. Only low tide.'],
  },
  announcer: {       // (not a hero: the voice over the match, 06a_announce.js. One line of each kind)
    takes: 'voice_src/announcer', any: true, room: 'hall',       // (any: its kinds are its own · room: said in a hall, not a small room)
    welcome: ["Welcome to Shardfall."],
    first: ["First blood!"],
    slain_enemy: ["Enemy slain."],
    slain_you: ["You have been slain."],
    slain_ally: ["An ally has been slain."],
    multi2: ["Double kill!"],
    multi3: ["Triple kill!"],
    multi4: ["Quadra kill!"],
    multi5: ["Penta kill!"],
    spree3: ["Killing spree!"],
    spree5: ["Rampage!"],
    spree7: ["Unstoppable!"],
    shutdown: ["Shut down!"],
    ace_us: ["Enemy team wiped out!"],
    ace_them: ["Your team has been wiped out."],
    turret_win: ["Enemy turret destroyed!"],
    turret_lost: ["Your turret has been destroyed."],
    lord_spawn: ["The Shardlord wakes."],
    river_spawn: ["Riverback has surfaced."],
    lord_us: ["Your team has slain the Shardlord!"],
    lord_them: ["The enemy has slain the Shardlord."],
    march_us: ["The Shardlord marches for you!"],
    march_them: ["The Shardlord marches against you."],
    river_us: ["Your team has slain Riverback."],
    river_them: ["The enemy has slain Riverback."],
    rush: ["The walls weaken."],
    night: ["Night falls."],
    win: ["Victory!"],
    lose: ["Defeat."],
  },
}/*>LINES*/;
const SAY_AT = /*AT<*/{halvar: {file: 'voice/halvar.mp3', at: {pick0: [0.3,2.73], pick1: [3.33,3.23], start0: [6.87,2.73], start1: [9.9,2.44], gyre0: [12.63,1.38], gyre1: [14.32,1.5], gyre2: [16.12,1.46], palm0: [17.88,1.36], palm1: [19.54,1.38], disc0: [21.22,0.98], disc1: [22.5,1.34], echoes0: [24.13,2.06], echoes1: [26.49,1.72], echoes2: [28.51,1.93], vault0: [30.73,1.79], vault1: [32.82,1.52], sov0: [34.64,2.24], sov1: [37.18,2.14], sov2: [39.62,1.91], collapse0: [41.83,1.89], collapse1: [44.03,2.09], atk0: [46.41,1.1], atk1: [47.82,1.4], atk2: [49.52,1.36], atk3: [51.18,1.3], atk4: [52.78,1.53], atk5: [54.6,1.5], atk6: [56.4,1.25], kill0: [57.95,2.41], kill1: [60.66,2.6], kill2: [63.56,2.13], kill3: [65.98,2.13], multi0: [68.41,2.51], death0: [71.22,2.1], death1: [73.62,2.86], respawn0: [76.77,1.98], respawn1: [79.06,1.84], low0: [81.2,2.11], recall0: [83.61,2.3], roam0: [86.22,2.31], roam1: [88.82,1.57], roam2: [90.69,2.4], roam3: [93.39,2.18], roam4: [95.87,2.24], roam5: [98.41,2.21], roam6: [100.92,2.23], roam7: [103.45,1.5], win0: [105.25,2.69], lose0: [108.25,2.71]}}, odile: {file: 'voice/odile.mp3', at: {pick0: [0.3,2.64], pick1: [3.24,2.85], start0: [6.38,1.3], start1: [7.98,2.97], walk0: [11.25,0.91], walk1: [12.46,0.98], walk2: [13.74,1.63], walk3: [15.67,2.49], anneal0: [18.46,2.76], anneal1: [21.52,2.53], rise0: [24.35,1.95], rise1: [26.59,1.46], quick0: [28.36,1.27], quick1: [29.93,1.91], quick2: [32.14,2.26], twin0: [34.7,1.7], twin1: [36.7,1.62], twin2: [38.61,2.02], atk0: [40.93,1.01], atk1: [42.25,1.65], atk2: [44.2,1.39], atk3: [45.89,1.68], atk4: [47.88,1.1], atk5: [49.28,1.18], atk6: [50.76,1.19], atk7: [52.25,1.26], kill0: [53.81,1.94], kill1: [56.04,2.14], kill2: [58.48,2.91], kill3: [61.7,1.73], multi0: [63.72,2.98], death0: [67,1.86], death1: [69.15,3.24], respawn0: [72.69,0.83], respawn1: [73.82,2.12], low0: [76.24,2.14], recall0: [78.68,1.59], roam0: [80.57,2.82], roam1: [83.69,2.44], roam2: [86.42,3.16], roam3: [89.89,3.57], roam4: [93.76,1.98], roam5: [96.03,2.26], roam6: [98.59,2.95], roam7: [101.84,3.06], win0: [105.19,2.43], lose0: [107.92,2.34]}}, vance: {file: 'voice/vance.mp3', at: {pick0: [0.3,2.54], start0: [3.14,2.59], atk0: [6.03,0.98], atk1: [7.32,0.94], atk2: [8.56,1.53], atk3: [10.39,2.65], siege0: [13.34,3.51], kill0: [17.15,4.08], death0: [21.53,3.14], roam0: [24.97,2.36], roam1: [27.63,2.93], roam2: [30.86,4.1]}}, announcer: {file: 'voice/announcer.mp3', at: {welcome0: [0.3,2.56], first0: [3.16,1.86], slain_enemy0: [5.33,1.86], slain_you0: [7.48,2.07], slain_ally0: [9.85,2.45], multi20: [12.6,1.67], multi30: [14.57,1.87], multi40: [16.74,2.24], multi50: [19.28,2.2], spree30: [21.78,2.2], spree50: [24.27,2.21], spree70: [26.78,2.27], shutdown0: [29.36,1.86], ace_us0: [31.52,2.55], ace_them0: [34.37,2.68], turret_win0: [37.35,2.44], turret_lost0: [40.08,2.44], lord_spawn0: [42.82,2.44], river_spawn0: [45.55,2.21], lord_us0: [48.06,3.47], lord_them0: [51.84,3.17], march_us0: [55.3,2.95], march_them0: [58.55,3.07], river_us0: [61.92,2.97], river_them0: [65.19,2.9], rush0: [68.39,2.02], night0: [70.71,2.06], win0: [73.07,1.76], lose0: [75.13,1.4]}}}/*>AT*/;       // hero: { file, at: { 'kind' + n: [where it starts, how long it is], … } }, in seconds
const SAY_CH = { atk: 0.45, one: 0.55, two: 0.7, four: 0.55, again: 0.55, gyre: 0.7, palm: 0.7, disc: 0.8, echoes: 0.85, vault: 0.8, walk: 0.75, anneal: 0.85, rise: 0.7, twin: 0.4 };       // how often a line of a kind is said when it could be (not here: always)
const SAY_PRI = { one: 1, two: 1, four: 1, again: 1, ult: 3, twin: 0.5, start: 1, gyre: 1, palm: 1, disc: 1, echoes: 1, vault: 1, walk: 1, anneal: 1, rise: 1, respawn: 1, recall: 1, low: 2, sov: 3, collapse: 3, quick: 3, siege: 3, kill: 3, multi: 4, death: 5, win: 5, lose: 5 };       // what cuts in on what (not here: 0, which is a blow, or a word to himself; her reflection's blow comes right behind one of her own, and is heard over the word for that)
const SAY_GAP = 1500, SAY_VOL = 0.75, SAY_ROAM = [8000, 14000];       // ms of quiet after a line before a light one may follow · how loud a voice is · ms of quiet before he says something to himself: his own hero, somebody else's (and up to 6 seconds more)
const SAY = { by: new Map(), G: null, vox: {}, quote: {}, pend: null, endSaid: false, begun: false, menu: { src: null }, out: null, ctx: null };
const sayHas = k => !!SAY_LINES[k];
const SAY_FXK = {}; for (const k in SAY_LINES) for (const e in SAY_LINES[k].fx || {}) SAY_FXK[e] = 1;       // the effects, other than a cast, that some hero has a line for
/* ---- the voice ---- */
function voxLoad(k) {       // fetch a hero's voice, once: from beside the page, or (a copy of the page that lives elsewhere) from where the game itself lives
  const A = SAY_AT[k], c = AU.ctx; if (!A || !c || SAY.vox[k] || typeof fetch !== 'function') return; const X = SAY.vox[k] = { buf: null };
  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), far = SITE_URL && location.href.indexOf(SITE_URL) !== 0 ? SITE_URL + A.file : null;
  get(A.file).catch(e => { if (!far) throw e; return get(far); }).then(ab => new Promise((ok, no) => c.decodeAudioData(ab, ok, no))).then(b => { X.buf = b; const P = SAY.pend; SAY.pend = null; if (P && P.k === k && performance.now() < P.until) voxPlay(k, P.id, P.v, P.S); }).catch(() => { /* no voice here */ });
}
function voxCut(S) { const q = S && S.src; if (!q) return; S.src = null; try { const t = AU.ctx.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, 0.02); q.s.stop(t + 0.12); } catch (e) { /* done already */ } }       // what he was saying, broken off (quickly, not at a stroke)
function voxPlay(k, id, v, S) {
  const c = AU.ctx, A = SAY_AT[k], at = A && A.at[id]; if (!at || !c || c.state !== 'running' || UI.mute || !(v > 0.02)) return;
  const X = SAY.vox[k]; if (!X || !X.buf) { voxLoad(k); SAY.pend = { k, id, v, S, until: performance.now() + 1500 }; return; }
  if (!SAY.out || SAY.ctx !== c) { SAY.ctx = c; SAY.out = c.createGain(); SAY.out.gain.value = SAY_VOL; SAY.out.connect(c.destination); }
  const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime, t0 = Math.max(0, at[0] - 0.06), d = at[1] + 0.2;
  s.buffer = X.buf; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(SAY.out); s.start(t, t0, d);
  if (S) { voxCut(S); S.src = { s, g }; }
}
/* ---- saying ---- */
function sayRec(h) { let S = SAY.by.get(h.id); if (!S) SAY.by.set(h.id, S = { u: h, until: 0, pri: 0, last: {}, dead: h.dead, low: false, rc: false, lowT: -1e9, atk: h.atkAnim || 0, roamT: 0, src: null }); return S; }       // what is kept about one hero: until when he is speaking, and how he was a frame ago
function sayHears(h) { return h === V.me && h === G.player ? 1 : 0; }       // who hears him: the one who plays him, and nobody else (a hero played by another, or by the game, says nothing on this screen)
function sayLine(h, kind, sure) {
  const k = h.key; if (!sayHas(k) || h.kind !== 'hero') return false;
  const L = SAY_LINES[k][kind], A = SAY_AT[k], now = performance.now(), pri = SAY_PRI[kind] || 0, S = sayRec(h); if (!L || !L.length || !A) return false;
  if (now < S.until ? pri <= S.pri : !pri && now < S.until + SAY_GAP) return false;
  const ch = SAY_LINES[k].ch && SAY_LINES[k].ch[kind] != null ? SAY_LINES[k].ch[kind] : SAY_CH[kind]; if (!sure && ch != null && Math.random() > ch * (h === V.me ? 1 : 0.6)) return false;       // (a hero somebody else plays says less)
  const v = sayHears(h); if (!(v > 0) || (UI.state === 'watch' && UI.w && UI.w.speed >= 4)) return false;
  let n = (Math.random() * L.length) | 0; if (L.length > 1 && S.last[kind] === n) n = (n + 1 + ((Math.random() * (L.length - 1)) | 0)) % L.length; const at = A.at[kind + n]; if (!at) return false;       // (one of the lines of its kind, not the one said last)
  S.last[kind] = n; S.until = now + at[1] * 1000; S.pri = pri; S.roamT = S.until + SAY_ROAM[h === V.me ? 0 : 1] + Math.random() * 6000; voxPlay(k, kind + n, v, S);
  return true;
}
function sayReset() { for (const S of SAY.by.values()) voxCut(S); SAY.by.clear(); SAY.G = G; SAY.endSaid = false; SAY.begun = false; }
const sayOn = () => (UI.state === 'play' || UI.state === 'watch') && !RP.on;
function sayFx() {       // the effects the sim has just reported: a cast of his, or another effect he has a line for
  if (!sayOn() || !G.fx.length) return; if (SAY.G !== G) sayReset();
  for (const e of G.fx) { if (e.k !== 'cast' && !SAY_FXK[e.k]) continue; const h = heroById(e.id), L = h && SAY_LINES[h.key]; if (!L) continue; const kind = e.k === 'cast' ? L.cast[h.castI] : L.fx && L.fx[e.k]; if (kind) sayLine(h, kind); }
}
function sayEv() {       // the events: a kill of his, or his death
  if (!sayOn() || !G.events.length) return; if (SAY.G !== G) sayReset();
  for (const e of G.events) { if (e.t !== 'kill') continue; const v = heroById(e.victim), k = e.killer != null ? heroById(e.killer) : null; if (v && sayHas(v.key)) sayLine(v, 'death'); if (k && sayHas(k.key)) sayLine(k, e.multi >= 2 && SAY_LINES[k.key].multi ? 'multi' : 'kill'); }
}
function sayWatch() {       // each frame, off the heroes themselves: the match beginning, a blow, back from the dead, nearly spent, going home, a word to himself, and the end of it
  if (!sayOn() || !G || !G.heroes || (UI.paused && !NET.M)) return; if (SAY.G !== G) sayReset();
  const now = performance.now(), begin = !SAY.begun && G.t > 3.6 && G.t < 14 && !loading(), live = !UI.ended && !loading();
  for (const h of G.heroes) {
    if (!sayHas(h.key) || h !== G.player) continue; if (!SAY.vox[h.key]) voxLoad(h.key);
    const S = sayRec(h);
    if (begin) sayLine(h, 'start');
    if (S.dead && !h.dead && G.t > 5) sayLine(h, 'respawn'); S.dead = h.dead;
    const low = !h.dead && h.hp < h.maxHp * 0.25; if (low && !S.low && now - S.lowT > 40000 && sayLine(h, 'low')) S.lowT = now; S.low = low;
    const rc = h.recallT > 0; if (rc && !S.rc) sayLine(h, 'recall'); S.rc = rc;
    if (h.atkAnim > S.atk + 0.25 && live) sayLine(h, 'atk'); S.atk = h.atkAnim || 0;       // (a blow begun: the view starts its swing at the same sign)
    if (!S.roamT) S.roamT = now + 7000 + Math.random() * 6000; else if (now > S.roamT && live && !h.dead && G.t > 12 && !sayLine(h, 'roam')) S.roamT = now + 2500;       // nothing said for a while: a word to himself, wherever he is
  }
  if (begin) SAY.begun = true;
  if (UI.ended && !SAY.endSaid) { SAY.endSaid = true; const me = G.player; if (me && sayHas(me.key) && UI.state === 'play') { const g = G; setTimeout(() => { if (G !== g || !UI.ended) return; const S = sayRec(me); S.pri = 0; S.until = 0; sayLine(me, G.winner === me.team ? 'win' : 'lose', true); }, 1700); } }       // (after the announcer has said how it ended)
}
/* ---- in the menu: the line under his name, and his voice when he is chosen ---- */
function sayQuote(k) { if (!sayHas(k)) return ''; if (SAY.quote[k] == null) SAY.quote[k] = 0; return SAY_LINES[k].pick[SAY.quote[k]] || ''; }
function sayPick(k) {       // he has been chosen: his next line of greeting, aloud if the page may sound
  if (!sayHas(k)) return; const L = SAY_LINES[k].pick; SAY.quote[k] = SAY.quote[k] == null ? 0 : (SAY.quote[k] + 1) % L.length;
  if (UI.state === 'menu' && AU.ctx) { voxLoad(k); voxPlay(k, 'pick' + SAY.quote[k], 1, SAY.menu); }
}
