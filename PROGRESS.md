# Progress

Mark tasks complete only after checking the result. Add a commit, test result or review note. Keep private media and device details out of public notes.

## 01 • Whispering Woods

- [x] Choose the visual direction. Title, nursery, forest and tablet concepts reviewed in the design chat.
- [x] Prepare Tutu's four-view turnaround and individual idle, walk and run source poses. Still images held separately.
- [x] Agree a starting format for the prototype in the [coding brief](docs/first-playable.md).

### Art and audio

- [x] Integrate the illustrated trail, foreground railing, hollow mask and yellow baby.
- [x] Use idle, walk, run and jump atlases. Walk and run advance with distance. Holding a direction starts the run ramp after 0.18 seconds.
- [x] Add brook ambience, separate dirt and wood footsteps, jump and reveal cues and seven German speech clips.
- [ ] Review foot contact, loop seams, volume and TV audio unlock on the target device.

### Code • next

- [x] Launch TV and controller locally with placeholders. `npm run e2e` pairs an emulated touch phone from a screenshot of the TV's QR code.
- [ ] Verify QR pairing from a real phone and a real tablet on the home network.
- [x] Test movement, reversal, lost input and reconnection. 29 unit and server tests, plus `npm run e2e` with two browsers.
- [x] Cross the bridge and replay the baby reveal. Played twice in a row by `npm run e2e` at 1080p and 720p.
- [ ] Record one minute of frame timings on the target TV and test from the sofa. Open `/tv?stats`. Only software-rendered desktop runs exist so far, and they say nothing about a TV.
- [x] Build the container image and start it. Healthy in the [first CI run](https://github.com/salgoudfb/tutu-and-trouble/actions/runs/51586609687).
- [ ] Check the container on the home network from a phone and the TV.

## 02 • First adventure

- [x] Choose between five visible activities. Replay or return home after each one. Save completed paths in the TV browser.
- [x] Remove food initials and drive the oak mouth from speech. Limit brook audio to the bridge and apple game.

- [x] Collect 1–3 apples per catch to reach a changing total from 5 to 10.
- [x] Choose from randomised foods for seven German initials. Tested selection, neutral retries, sneeze, recovery and all three bites.
- [x] Retire the bridge hunt from the activity menu. Keep the early prototype available under `?classic`.
- [x] Trace a letter on the controller to open the door. Desktop users can trace with a mouse.
- [ ] Complete a footprint pattern.
- [x] Wait for a direction before naming any food. Rotate all three questions for the next visit.
- [x] Complete a fruit pattern and play memory with three pairs. Verified all five activities with the QR browser test at 720p.
- [ ] Playtest without adult instructions and note where the player pauses.

## 03 • Tablet play

[Section 4 activity backlog](docs/tablet.md) tracks the original solo and two-player ideas, including drawing, light, tilt, sound, gestures and cooperative play.

## 04 • Kingdom of Cake

- [x] Travel between two islands and show completion stars for each.
- [x] Finish three birthday orders with one or two fruit types. Each choice set has one solution.
- [x] Give the pastry chef a German voice and animate his smile from the audio. Read totals in card order and interrupt the request on a choice or exit.
- [x] Choose a plate on the controller, reload mid-order, replay and return to the woods. Tested with emulated devices and desktop input.
- [ ] Check whether a first-time player understands that the order includes the fruit already on the cake.

## 05 • Butterfly Painter

- [x] Add a sixth woodland activity with a flower meadow, mirrored finger painting, seven colours, undo and a flight to Tutu’s nose.
- [x] Keep a 48 × 80 palette grid in the live room, with no disk storage. Restore the current colours on a controller reload. Undo history is local to the drawing device.
- [x] Check desktop drawing and simulated QR pairing, touch painting, undo, reconnect, launch and completion.
- [ ] Try the brush size, launch button and animation on the family tablet and TV.

## Android TV

- [x] Build and verify signed Leanback launcher with remembered server address, retry and Back navigation.
- [x] Scan a rendered QR in Chromium, pair a touch browser, return to islands and verify solo preview help.
- [ ] Test installation, remote input, audio, drawing and reconnect on a physical Android TV with Ghostwater.

## 06 • Mushroom Orchestra and Zauberwörter

- [x] Show all eight paths, including a four-singer echo game and a spoken spelling game.
- [x] Check QR pairing, retry, all three musical rounds, controller reload and doubled letters in Chromium.
- [ ] Check timing, audibility and finger reach on a physical tablet and TV.

## 07 • Longer sessions

- [x] Five distinct spelling words per game and ten orchestra levels, with progress stars on the TV.
- [x] Replace drawn-out spelling prompts with spoken German sentences. Optional numbered WAV recordings in assets/voices replace individual prompts on the LAN.

## 08 • Tortenreich

- [x] Give the island its own plaza. Move fruit patterns and pairs there with their existing stars.
- [x] Serve five German ice cream orders and balance five chocolate orders with touch or keyboard controls.
- [x] Test both games with a browser controller paired by QR, including a reload during play.
- [ ] Check the mix and controller layout on the living-room TV and tablet.
