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

## Fill it with real media

Everything the visitor reads, sees and hears is listed in one file: `worlds/demon-digital/world.js`. Its sections follow the DDM intake: the world, the track, the spaces, the objects, the media, the labels, the sound.

1. Put the file in `worlds/demon-digital/media/`, for example `media/penthouse/poster-01.jpg`.
2. Find its slot in `world.js` and type the path: `'poster-01': 'penthouse/poster-01.jpg',`. A full `https://` address also works, if that host allows other sites to load its files.
3. Run `npm run slots`. It lists what is filled and flags missing files, wrong capitals and wrong file types.

An empty slot, or a file that will not load, shows the generated placeholder. Pictures: jpg, png, webp. Video: mp4 (H.264) or webm. Audio: mp3, m4a, ogg.

To change the pacing of the ride, change one `pace` number in the track section. 1 is as built, 0.5 is twice as quick, 2 is twice as slow. Only that stretch changes.

## How it is laid out

- `engine/`: the ride itself. Track and camera, picking, warp zoom, tags, audio and mixer, baskets, room kit. Knows nothing about this building.
- `worlds/demon-digital/`: this world. The building, the neighborhood, the basement, the floors, the camera keys, the city sound. `world.js` is the data, `build.js` hands it all to the engine.
- `engine/world.js`: the seam. A world hands its parts to `defineWorld()`.
- `tests/original/index.html`: the single-file prototype (version 25), kept to compare against. Published at `/original/`.

## The look test

`look/` is a separate page: the whole building in real materials, made in Blender to match the design picture. Scroll rides the camera from the roof down to the wet street while the sun sets. Click a window to step up to that floor, Back to return. The ride does not use it. Run `npm start`, then open http://localhost:4173/look/ (add `?stats` for speed and size numbers, `?t=0` to `?t=112` to hold one spot).

To rebuild it (Blender 5.2, Python with numpy and Pillow):

```
python look/source/textures.py
blender --background --factory-startup --python look/source/build_rooftop.py
```

The first script paints every texture, the lettering and both skies. The second builds the model, bakes the light and writes `look/media/`. Add `-- quick` to the second for a rough bake in under a minute. The camera move is the `TRACK` list at the top of `look/look.js`.

## The next version

`next/` is the new building around the ride's own rooms, on a page of its own. The published ride is not changed. Run `npm start`, then open http://localhost:4173/next/. The windows show each floor's real room, and a click steps inside as in the ride. Its files are in `next/world/`: `shell.js` (the Blender building from `look/media`, skies, wet road, light), `rooms-in-windows.js` (the rooms seen through the glass) and `build.js` (the camera track and the hand-off to the engine).

## Test it

- `npm test`: takes the ride, visits floors, zooms into a piece, and fills and breaks media slots, in Chromium and Firefox. First time: `npm install`, then `npx playwright install chromium firefox`.
- `npm run slots`: checks the media slots. Add `-- empty` to list the empty ones.
- `npm run compare`: checks the split version against the original, pixel by pixel. Add `phone` or `tablet` for those sizes.

Demon Digital Media, Making real experiences in virtual spaces.
