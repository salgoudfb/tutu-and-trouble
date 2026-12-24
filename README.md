# Tutu & Trouble

A plush monster ballerina, fourteen mischievous babies and a tablet that can send a crayon butterfly into the TV.

A cooperative adventure for early learners. A phone or tablet joins the TV by scanning a QR code. Children can play without reading. A wrong guess should earn a funny reaction and another go.

**Current milestone — The Whispering Woods.** Help a hedgehog catch five apples, cross the wooden bridge, feed a hungry oak and find a yellow baby trying very hard to hide an enormous orange tuft behind some moss.

Start with the [progress board](PROGRESS.md), the [implementation brief](docs/first-playable.md) and the [asset specification](docs/assets.md). The illustrated woods are the default. The longer adventure in the brief is still in development.

![Three paths through Whispering Woods](docs/paths.jpg)

## First play

Use left and right to move the glowing trail between destinations. Press the pink paw (space or Enter on a keyboard) to set off. All three paths are open from the start. Use the small house on the controller or Escape to leave an activity early.

Finishing returns Tutu to the clearing. Gold stars mark completed paths and stay visible on repeat visits. Only the completed path names are saved, in the TV browser's local storage for this site. A different preview URL or browser starts fresh. If storage is unavailable, stars last until reload.

Press a key on the TV or select **Enable sound** if the browser blocks audio. A gesture on the phone cannot unlock the TV speakers.

- **Apple** — The first catch demonstrates the basket. Use the arrows to catch the rest and hear the hedgehog count in German. After an attempt, the water helps bring a missed apple within reach.
- **Oak** — Listen for M wie Maus, B wie Bär and N wie Nase in varying order. When the paw lights, tap an arrow to hear a food name, then press the paw to feed the oak. The pictures have no answer labels. A sneeze returns a wrong choice and adds a hint.
- **Baby** — Follow glowing tracks across the bridge, jump with the paw and press it beside the hollow to find the baby.

![The hungry oak asking for M](docs/hungry-tree.jpg)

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

- `src/tv` owns the game. `world.ts` tracks movement and the reveal. `apples.ts` handles catches and assistance. `paths.ts` tracks choices and stars. `clearing.ts`, `woods.ts`, `glade.ts` and `river.ts` paint the four views. The original placeholder scene remains available with `?classic`.
- `src/pad` reports which buttons are held, and nothing else.
- `src/server` serves the pages, pairs one pad with one TV and passes input on. It keeps nothing on disk.
- A code works once and for at most two minutes. After a Wi-Fi blip or reload the same pad returns by itself until another pad is paired.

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
| Whispering Woods | Rescue apples and wake a hungry tree | Counting and German initial sounds |
| Kingdom of Cake | Feed a royal birthday party | Quantities and addition |
| Rainbow Isles | Repair colourful trails | Patterns |
| Tick-Tock Town | Route little trains | Sequencing |
| The Bubble Below | Fit shapes into a reef | Spatial reasoning |
| Upside-Down Mountains | Dress a yeti | Weather and cause and effect |
| Land of Lost Dreams | Piece together a dream | Memory and storytelling |

Each pair of rescued babies moves into a living treehouse nursery. A later drawing activity lets a child's own butterfly flutter onto Tutu's nose.

## Public repository

Keep personal recordings, drawings, saves, device identifiers, real pairing codes and deployment settings outside version control. Use synthetic fixtures in tests and example configuration. Only publish art cleared for public distribution.
