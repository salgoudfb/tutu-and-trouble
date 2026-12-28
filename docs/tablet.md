# The tablet is where we can get really clever

Section 4 of the original adventure plan, kept here as a design backlog. The TV shows the world. The tablet can become an object inside that world. Introduce one new gesture at a time, show it in action and let the player try without a countdown.

## One player

- [x] Steer Tutu and use the glowing paw. Reuse the arrows to catch apples.
- [x] Trace a letter. Drawing an A unlocks an enchanted door.
- [x] Pick a fruit plate to complete a birthday order on the TV.
- [ ] Sweep a magical torch around a dark cave.
- [ ] Arrange shapes to repair a coral reef.
- [x] Tap four mushroom singers to echo a growing pattern.
- [x] Spell a spoken word on an alphabet keyboard.
- [ ] Tilt a watering can to help a plant grow.
- [x] Finger-paint a butterfly and watch it flutter onto Tutu’s nose on the TV.
- [ ] Follow clues on a treasure map.
- [ ] Rock the tablet gently to put a rescued baby to sleep.
- [ ] Blow into the microphone to sail a boat.
- [ ] Look through an X-ray window to spot hidden monsters.

## Two players

- [ ] One catches ingredients while the other moves the mixing bowl.
- [ ] One lights the cave while the other explores.
- [ ] One describes an object on the TV while the other picks it on the tablet.
- [ ] Dance together to wake a sleeping mushroom.

## Implementation notes

The current room admits one controller. Add paired roles and independent reconnection before building two-controller activities. For motion and microphone games, offer a touch alternative and check browser permissions and secure-context support first. Keep raw microphone input on the controller. Send only game actions to the TV.

See the [seven chapters and nursery](../README.md#where-the-adventure-goes) and [progress board](../PROGRESS.md).
