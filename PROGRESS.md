# Progress

Mark tasks complete only after checking the result. Add a commit, test result or review note. Keep private media and device details out of public notes.

## 01 • Whispering Woods

- [x] Choose the visual direction. Title, nursery, forest and tablet concepts reviewed in the design chat.
- [x] Prepare Tutu's four-view turnaround and individual idle, walk and run source poses. Still images held separately.
- [x] Agree a starting format for the prototype in the [coding brief](docs/first-playable.md).

### Art • next

- [ ] Produce one transparent walking loop. Review ten repeats for foot contact, silhouette and seams.
- [ ] Prepare an idle loop and test switching between idle and walk.
- [ ] Separate the forest layers and supply the log, yellow baby and foreground railing.

### To agree • art and code

Details and current values are in the [asset specification](docs/assets.md).

- [ ] Walk frames per stride: 24 instead of 12.
- [ ] Stride length, measured on the chosen walk clip.
- [ ] Idle frame count and speed.
- [ ] Bridge arch, layer sizes and the split between baby, tuft, log and moss.
- [ ] Whether Tutu needs her own joyful hop clip.
- [ ] Which art is cleared for this public repository.
- [ ] Whether the first playable needs sound. The brief does not mention any.

### Code • next

- [x] Launch TV and controller locally with placeholders. `npm run e2e` pairs an emulated touch phone from a screenshot of the TV's QR code.
- [ ] Verify QR pairing from a real phone and a real tablet on the home network.
- [x] Test movement, reversal, lost input and reconnection. 29 unit and server tests, plus `npm run e2e` with two browsers.
- [x] Cross the bridge and replay the baby reveal. Played twice in a row by `npm run e2e` at 1080p and 720p.
- [ ] Integrate the walk loop and compare planted feet against the deck.
- [ ] Record one minute of frame timings on the target TV and test from the sofa. Open `/tv?stats`. Only software-rendered desktop runs exist so far, and they say nothing about a TV.
- [x] Build the container image and start it. Healthy in the [first CI run](https://github.com/salgoudfb/tutu-and-trouble/actions/runs/51586609687).
- [ ] Check the container on the home network from a phone and the TV.

## 02 • First adventure

- [ ] Catch five apples and count aloud in German.
- [ ] Choose an object by its initial sound and complete a footprint pattern.
- [ ] Bring the baby home and persist the rescue locally.
- [ ] Playtest without adult instructions and note where the player pauses.
