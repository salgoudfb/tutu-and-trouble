# Tutu & Trouble

A plush monster ballerina, fourteen mischievous babies and a tablet that can send a crayon butterfly into the TV.

A cooperative adventure for early learners. A phone or tablet joins the TV by scanning a QR code. Children can play without reading. A wrong guess should earn a funny reaction and another go.

**Two islands and eleven games.** Choose the Whispering Woods or explore the five shops in the Kingdom of Cake.

Start with the [progress board](PROGRESS.md), the [implementation brief](docs/first-playable.md) and the [asset specification](docs/assets.md). The game opens on the island map. The longer adventure in the brief is still in development.

![Choose an island](docs/islands.jpg)

## First play

Choose **Flüsterwald** on the left or **Tortenreich** on the right. Move Tutu with the arrows and press the paw (Space or Enter). On desktop, click either island. The house button or Escape backs out one level. In the woods, the small map at bottom left also returns to the islands.

### Kingdom of Cake

Choose a picture in the plaza. Stars for Patterns and Pairs move with those games when you update on the same TV and site.

![Five games in the plaza](docs/torten.jpg)

- **Patterns** — Pick the next fruit in three sequences. A wrong guess wiggles and leaves the same puzzle open.
- **Pairs** — Study six cards for three seconds, then turn over two at a time. Found pairs stay visible. Take as many turns as you like.

**Royal bakery** — The chef says the totals in German, in the same order as the fruit on the card. You can pick a plate while he speaks. Count the fruit already on the icing and tap the plate that completes the order. The phone becomes three plates. Desktop players can click a plate or use arrows and Space. The first order uses one fruit, the second introduces another and the third starts with both on the cake. Wrong plates wiggle without revealing the solution. A replay starts with a different fruit.

![The final birthday order](docs/bakery.jpg)

**Eisdiele** — Build five orders from the bottom up, starting with two scoops and ending with four and a cherry. The cone grows on both screens. From the second order, the picture hides when you start building. The curved arrow or Space brings it back and repeats the German order. Tap the ingredients or use keys 1–4. Backspace removes the last topping. Serve with the green tick or Enter. A mistake keeps the correct part of the cone and repeats the order without a time limit.

![The fifth ice cream order](docs/parlour.jpg)

**Schokowaage** — Balance five orders of chocolate. Add one, two or three squares at a time with the matching buttons or number keys. The green tick or Enter checks the weight. The scale celebrates a match automatically. Undo the last piece if the pan gets too heavy.

![Chocolate scales](docs/scales.jpg)

### Whispering Woods

All six woodland games are open. Choose a picture with the arrows and paw or click it directly.

**Mushroom Orchestra** is the fifth path. Listen to the two singing mushrooms and tap their pictures in order. Play ten levels, two each at lengths two through six. Every second level introduces a fresh sequence. A mistake repeats the phrase without a time limit. Press the curved arrow to hear it again. Desktop players can use 1–4 and Space.

**Zauberwörter** is the ABC path. Spell five different words you hear with the big alphabet keys. The curved arrow repeats it, backspace erases one letter and the tick checks an attempt. A correct word celebrates automatically. A physical keyboard also works. The game stores completion stars only. The public prompts are generic German words. Keep personal word lists and recordings outside version control.

After the celebration, press the paw for another round (Nochmal), or move right and press it for home (Zurück). You can also click either symbol. Gold stars mark completed paths and stay visible on repeat visits. Only the completed path names are saved, in the TV browser's local storage for this site. A different preview URL or browser starts fresh. If storage is unavailable, stars last until reload.

Press a key on the TV or select **Enable sound** if the browser blocks audio. A gesture on the phone cannot unlock the TV speakers.

- **Apple** — The first catch demonstrates the basket. Collect groups of one to three towards a target from 5 to 10. The hedgehog says the new total in German. Near the end choose between two groups. Extra apples bounce back, a smaller catch still counts and there is no timeout.
- **Oak** — Three different questions per visit from A, B, E, K, M, N and Z. The oak waits after his question. Press left or right for the first or last item, move toward the centre to hear the middle one and press the paw to feed him. The next visit uses three other letters. Each menu has exactly one match.
- **Letter door** — Trace the illuminated guide on the phone or tablet. On the static preview, drag a mouse or finger directly on the TV canvas. Start with A, then try E, K, M, N and Z on later visits. Cover most of each stroke in any order to open the door.

- **Butterfly Painter** — Choose the fourth picture. Paint either wing with a finger on the tablet or a mouse on the TV canvas. Both wings change together. Choose a colour, undo with the curved arrow, then tap the green tick to release it. Any mark on a wing is enough. The butterfly flies through the meadow and lands on Tutu’s nose.

![Painting the wings](docs/butterfly.jpg)

The phone and TV exchange a mirrored colour grid while playing. A phone reload restores the current painting from the TV. Leaving the activity or reloading the TV loses the design. Only the star is saved.

![Tracing an A in the lantern clearing](docs/door.jpg)

The phone and TV exchange a bounded string of lit guide points. A controller reload during the game restores the trace from the TV. No handwriting or pointer coordinates are stored.

## Run it

Needs Node 22.18 or newer.

```bash
npm ci
```

```bash
npm run dev
```

The terminal prints the TV address. Open it on the TV, or in a desktop browser, then scan the code with a phone or tablet on the same network. Arrows and space work on both pages for testing without a phone.

If the code leads nowhere, the wrong network address was picked. Set it yourself, and allow Node through the computer's firewall:

```bash
PUBLIC_ORIGIN=http://192.168.1.50:8080 npm run dev
```

Open the TV page at that same address or at `localhost`. Other addresses are refused.

| Add to /tv | Effect |
| --- | --- |
| `?res=720` or `?res=540` | Lower resolution for slow TVs |
| `?stats` | Frame timings on screen, with a summary of the last full minute |
| `?classic&frames=24` | Placeholder walk with 24 frames per stride instead of 12 |

## Test

| Command | Checks |
| --- | --- |
| `npm run check` | Types, unit and server tests, build |
| `npm run check:assets` | Tutu's frames against the agreed format |
| `npm run e2e` | Plays the encounter with an emulated TV and touch phone, reading the QR code from a screenshot. Needs Playwright with Chromium |

## How it fits together

- `src/tv` owns the game. `world.ts` tracks movement and the reveal. `apples.ts` handles catches and assistance. `paths.ts` tracks choices and stars. `clearing.ts`, `woods.ts`, `glade.ts` and `river.ts` paint the activities. The original placeholder scene remains available with `?classic`.
- `src/pad` reports buttons, plate choices, wing colours and lit letter points.
- `src/server` serves the pages, pairs one pad with one TV and passes input on. It keeps nothing on disk.
- A code works once and for at most two minutes. After a Wi-Fi blip or reload the same pad returns by itself until another pad is paired.

## Android TV

The APK is a fullscreen launcher. Deploy the game on Ghostwater first (see below). Test the server from your phone by opening `http://<LAN-IP>:8090/tv` and checking for a QR code. The static `/tv.html` preview only supports solo play. Pairing needs the Node server for the TV, controller and WebSocket on one origin.

Sideload the APK on Android TV with an up-to-date System WebView. Open Tutu & Trouble, enter the same private IPv4 address without a scheme or path, and choose Play. Include `:port` only if you changed the default 8090. The TV remembers the address. Scan the code with the phone camera on the same home network. Back returns through the maps to setup, then exits. The 720p game loads from the server at launch, so game updates only require rebuilding the container.

To build the launcher on Linux, install JDK 17, zip, Android platform 35 and Build Tools 35.0.1. Set `ANDROID_HOME`, `TUTU_KEYSTORE` (absolute path to a private single-key keystore) and `TUTU_PASSWORD` (same password for key and store). Run `android-tv/build.sh`. Keep the key outside the repo and reuse it for upgrades. The signed APK is written to `out/`.

## Ghostwater

`Dockerfile` and `compose.yaml` follow the household host's conventions. **Nothing is deployed yet.** Before the first deployment:

1. Give the host a fixed LAN address and confirm phones can reach a container port on it.
2. Set `TUTU_LAN_IP`, and `TUTU_PORT` if 8090 is taken, as stack variables. The game must listen on the LAN, unlike the other household services.
3. Build the image once and check that it becomes healthy.

Do not forward the port on the router. The game has no login beyond the pairing code.

## Where the adventure goes

[Section 4 • Tablet activities and co-op ideas](docs/tablet.md) keeps the original controller ideas together.

| Chapter | Play | Learning |
| --- | --- | --- |
| Whispering Woods | Count apples, feed the oak, trace letters, paint butterflies, echo mushrooms and spell spoken words | Counting and German initial sounds |
| Kingdom of Cake | Complete patterns, match fruit cards, decorate cakes, serve ice cream and balance chocolate | Memory, sequencing, addition and subtraction |
| Rainbow Isles | Repair colourful trails | Patterns |
| Tick-Tock Town | Route little trains | Sequencing |
| The Bubble Below | Fit shapes into a reef | Spatial reasoning |
| Upside-Down Mountains | Dress a yeti | Weather and cause and effect |
| Land of Lost Dreams | Piece together a dream | Memory and storytelling |

Each pair of rescued babies moves into a living treehouse nursery. The butterfly activity is already available in the woods.

## Public repository

Keep personal recordings, drawings, saves, device identifiers, real pairing codes and deployment settings outside version control. Use synthetic fixtures in tests and example configuration. Only publish art cleared for public distribution.
