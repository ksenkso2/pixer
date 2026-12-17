# Pixer — noise and detail plan

The previous approach drew a uniform noise texture over the whole scene — it made
everything look equally grainy, including the features. The fix is per-surface
noise: each surface gets its own texture, drawn only on that surface.

## Approach

Each surface gets its own noise pattern, drawn only on that surface:

- [x] Sky — subtle horizontal banding noise, not uniform grain; fainter at night so it doesn't compete with stars
- [x] Ground — per-pixel noise in the green, darker and lighter speckles
- [x] Hills — per-pixel noise in the green, matching the hill color
- [x] Dirt path — per-pixel noise in the brown, darker and lighter speckles
- [x] Features — texture on each feature: house walls, well stone base, garden dirt, tree foliage, rock, fountain basin/spout, pond water, grass tufts, cat stripes, snail spiral, flag highlight, duck wing, butterfly antennae, NPC hair/shoes, lamp texture, flower petals, fence rails, bench texture, lantern texture, mushroom cap, bush highlights, sunflower petals, bird beak, cloud shading, sun disc, stars varied

## How

- A deterministic noise function (stable per position, doesn't flicker)
- Each surface draws its own noise speckles, not a shared texture
- The noise is subtle — not grainy, just textured
- Features get their own texture speckles on top of the sprite

## Iterate

After each change, take a screenshot and assess:
- Is the noise visible but not overwhelming?
- Does each surface feel different from the others?
- Do the features still look clean?

## Assessment (2026-12-17)

Screenshots taken at dawn, dusk and noon. The noise is visible but subtle — not grainy. Each surface feels different: the sky is a stepped gradient with faint noise, the hills are green with speckles, the ground is green with more speckles and varied grass tufts, the path is brown with speckles. Features are clean and textured. The sun is a proper stepped circle with rays and texture. Stars have varied sizes and brightness. The fountain has water particles and basin speckles. The pond has ripples and water speckles. The cat has stripes and a nose. The snail has a spiral shell. The flag has a highlight stripe. The duck has a wing. The butterfly has antennae. The NPC has hair, mouth and shoes. The lamp has texture. The flower has petals and texture. The fence has rail highlights. The bench has texture. The lantern has texture. The mushroom has a cap highlight. The bush has highlights and darker spots. The sunflower has petal highlights. The bird has a beak. The cloud has shading. The house has a darker spot in the roof. The well has a darker spot in the roof. The garden has darker spots. The rock has light spots. The sign has darker spots. The tree and tree2 have light spots.
