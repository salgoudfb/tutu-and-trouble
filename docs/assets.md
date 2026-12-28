# Asset specification

What the prototype uses today. **Agreed** comes from the [implementation brief](first-playable.md). **Proposed** is engineering's working value and needs a yes or a better number from art. Sizes are pixels on the 1920 × 1080 stage unless they say source.

## Tutu's clips

| Topic | Value | Status |
| --- | --- | --- |
| Files | `assets/tutu/walk/000.png` onward, same for `idle` | Agreed |
| Frame | 512 × 512 source, untrimmed, transparent, root at (256, 464) | Agreed |
| Alpha | 8-bit RGBA PNG, sRGB, straight alpha, no baked shadow | Proposed |
| Size on stage | 0.8 of source, so a 512 frame is 410 tall | Proposed |
| Walk frames per stride | **24** | Proposed, brief says 12 |
| Stride length | 240 source, or 192 on stage | Proposed, replace with the measured value |
| Walking speed | 1.25 strides per second, 240 on stage | Proposed |
| Idle | 12 frames at 8 per second, a 1.5 second loop | Proposed |
| Facing left | Mirrored, which swaps the bow | Agreed for the prototype |

**Why 24 frames.** She moves smoothly but her pose changes in steps, so a planted shoe creeps forward until the next frame puts it back. The creep is stride length divided by frame count: 16 pixels at 12 frames, 8 at 24. Compare `/tv` with `/tv?frames=24`. The cost is about 25 MB of graphics memory for the clip instead of 13.

**Stride length.** Pick one shoe. Measure how far it slides back, in source pixels, from touching down to lifting off. Divide by the share of the loop it spends on the ground. While it is down it should slide at an even speed, or no walking speed will fit. The number goes in `STRIDE_SOURCE_PX` in `src/tv/world.ts`.

**Slopes.** Draw her on flat ground. Code tilts her by 60% of the bridge's slope, 7 degrees at most.

To try a clip, copy the frames in, run `npm run check:assets` and reload the TV. A clip that breaks the format is ignored and the placeholder stays. `assets/` is not ignored by Git, so commit frames only once they are cleared for a public repository.

## Scene

The world is 4000 wide and the walking line on the banks is at y 800. These have no loader yet. Code will add one when the first layer arrives.

| Piece | Size | Placement |
| --- | --- | --- |
| Sky | 1920 × 1080 | Fixed |
| Hills and cottages | 2440 × 430 | Top at y 370, moves at 0.25 of the camera |
| Trees | 3064 × 590 | Top at y 230, moves at 0.55 |
| Left bank, right bank | 1160 × 320, 1260 × 320 | Walking line 40 below the top edge |
| Far shore and stream | 1740 × 270 | Top at y 810 |
| Bridge deck with far railing | 1760 × 410 | World x 1070 to 2830 |
| Near railing | 1760 × 410 | Same canvas as the deck |
| Log | 620 × 300 | Ground line at y 250 in the image, centred at world x 3500 |
| Moss | 620 × 130 | In front of the baby and tuft |
| Yellow baby with tuft | 260 × 300 | Feet at the bottom centre |
| Tuft alone | 180 × 130 | Joins the head at the bottom centre |
| Hedgehog, apple | 210 × 200, 80 × 90 | Separate, so the apple can be offered |
| Gold track | 80 × 56 | One print, pointing right |
| Fern | 420 × 300 | Moves at 1.2, in front of everything |

- No single image wider than 4096. Some TVs cannot load more.
- **Bridge arch.** Code and art must share one curve or her shoes will float. Today: `y = 800 − 110 × (1 − cos(2π × (x − 1100) / 1700)) / 2`, for x from 1100 to 2800. It is level at both ends and 110 high in the middle. If art prefers another arch, send the walking line as points every 50 pixels.
- **Near railing.** Keep the shoes visible. Today the posts are 18 wide and 270 apart, with one 10-pixel rail 52 above the walking line.
- **Ducked tuft.** About 75 of the tuft stays above the moss, so there is something to find.

## Reactions

The reveal currently moves still images: Tutu and the baby hop, the tuft trembles, hearts rise. If Tutu should have her own joyful hop, propose a `hop` clip in the same frame format, once through in 0.55 seconds.
