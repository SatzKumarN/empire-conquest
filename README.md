# Empire Conquest

A 4×4 game of 2048 in an isometric view. Tiles are buildings. Two of the same building merge into the next. The 17th building is that culture's empire.

India is the first culture. Its buildings follow Chola and Pandya temples: a square vimana with a round crown, and a rectangular gopuram with a barrel vault. China, Mongolia, and later cultures can be added as new folders registered in `src/cultures/registry.js`. The board only stores a tier number.

## Play

```bash
npm install
npm run dev
```

Slide with the arrow keys, WASD, or a swipe. Matching buildings merge. The number on each plinth is the tile's value. Reaching the gopuram is the classic 2048 milestone. Reaching the empire is the final banner. One undo is available. The best score is remembered in the browser for each culture.

Every building is also lined up at `gallery.html`.

## Test

```bash
npm test
```

The suite plays a recorded game through the same move API as the page. With every new building a tier-1 house, the highest tile that can appear is the gopuram cluster: the total 131070 is the full court of values 2 through 65536 and has no legal move, so a tier-2 spawn is required before two of those clusters can merge into the empire. A second test makes that merge. The building tests check that each India model contains the parts that define it.

## Pages

Pushes to `main` run the tests, build the static page, and deploy `dist`. The site path is relative, so it works as a project page or a user page.
