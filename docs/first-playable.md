# First playable • Crossing the bridge

Build one 30-second encounter from the latest main. Keep the prototype runnable without any private assets. Use clear placeholders until the art arrives. Document install, run, test and LAN setup commands in the README. Update [the board](../PROGRESS.md) with each verified change. Current sizes and open questions for art are in the [asset specification](assets.md).

## Coding brief

1. Serve /tv and /pad with TypeScript, Node and WebSockets. Start with Phaser 3 on the TV. Render at a logical 1920 × 1080 with letterboxing and a lower resolution option. Keep play on the local network.
2. On /tv show a QR code for /pad with a short-lived, single-use random join token. Use a configured LAN origin reachable from a phone. Keep credentials out of logs. Pair one controller per room. Let the TV issue a new QR after disconnect without resetting the scene.
3. On /pad use two oversized arrows and one contextual paw button. Support simultaneous touches and pointer cancellation. Send bounded input, never world positions. Example packet `{"seq":42,"x":1,"act":false}`. Repeat held state at 20 Hz. Ignore stale sequence numbers. Stop on release, blur, disconnect or 250 ms without fresh input. Trigger the paw on a rising edge. Offer arrows and space on desktop for testing.
4. The TV owns simulation. Integrate speed using elapsed time and sample the ground height along the arch. On the left bank a hedgehog holds an apple. Gold tracks lead across the bridge to a mossy log. A tuft ducks down as Tutu approaches. Within reach, light up the paw. Press it to reveal the yellow baby and trigger a joyful hop. Make it replayable. No timers or loss states for the player.
5. Layer distant cottages, bridge deck, actor, near railing and soft foreground ferns. Drift pollen in code. Keep the shoes visible enough to judge sliding. Separate the contact shadow from the sprite.

## Animation test

Start with the individual right-facing walking pose. Suggested image-to-video direction:

> Locked camera. The little ballerina walks cheerfully in place facing screen right for four identical one-second strides. Alternate left and right foot contacts, gently roll from heel to toe, swing opposite arms, add a small rhythmic bounce and secondary skirt motion. Keep her centred at constant scale. Preserve her face, bow, horns, shoes and star. Keep the entire figure inside frame. Keep the flat violet background unchanged. No camera movement, floor, shadows or cuts. End in the starting pose.

Select the cleanest complete stride between matching contacts of the same foot. Drop the repeated endpoint. Remove violet with a soft matte and check fur on both light and dark backgrounds. Reject sliding, changing limbs or a popping seam. Review ten repeats before making more clips.

- Initial interchange format is transparent PNG frames under assets/tutu/walk/000.png onward, 512 × 512 untrimmed. Keep a fixed root at (256, 464) under the hips on the ground plane. Preserve vertical bounce. Use the same registration for idle and run.
- Start at 12 frames per stride. Measure planted-foot travel to calibrate world speed and advance walk phase by distance. Mirror for left movement in the prototype only, as this swaps the bow. Load only active clips. Pack into atlases after review.
- Record actual frame times over a minute on Android TV. Aim for 60 fps, with 30 fps as the initial floor. Test repeated reversals and reconnection. Report measured results separately from desktop checks.

Defer Android packaging, accounts, saved progress, additional worlds and household integrations until this encounter plays well.
