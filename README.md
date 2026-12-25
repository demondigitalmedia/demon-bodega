# Demon Bodega

The Demon Digital building: a scroll-driven 3D website by Demon Digital Media LLC, and the first world of the DDM experiential site template.

Scroll to ride from the rooftop down the building to the street and through the manhole into the basement. Click any lit window to go inside.

Live: https://demondigitalmedia.github.io/demon-bodega/

## Run it

It needs a small local server (opening `index.html` by double-click will not work, browsers block modules that way):

```
npm start
```

Then open http://localhost:4173. No build step.

## How it is laid out

- `engine/`: the ride itself. Track and camera, picking, warp zoom, tags, audio and mixer, baskets, room kit. Knows nothing about this building.
- `worlds/demon-digital/`: this world. The building, the neighborhood, the basement, the floors, the camera keys, the labels, the city sound.
- `engine/world.js`: the seam. A world hands its parts to `defineWorld()`.
- `tests/original/index.html`: the single-file prototype (version 25), kept to compare against. Published at `/original/`.

## Test it

- `npm test`: takes the ride, visits floors and zooms into a piece, in Chromium and Firefox. First time: `npm install`, then `npx playwright install chromium firefox`.
- `npm run compare`: checks the split version against the original, pixel by pixel. Add `phone` or `tablet` for those sizes.

Demon Digital Media, Making real experiences in virtual spaces.
