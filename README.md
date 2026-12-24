# Movie Finder

Name a movie and flip through the results one at a time. Each one gets its own full-screen cut-paper scene, inspired by classic film title sequences and Polish movie posters. Built with Vite, React and Tailwind, using the [OMDb API](https://www.omdbapi.com/).

## Run it

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run demo
```

`npm run demo` uses a few sample titles and needs no key. For live search:

1. Get a key at https://www.omdbapi.com/apikey.aspx
2. Copy `.env.example` to `.env` and paste the key after `OMDB_API_KEY=`
3. Run `npm run dev`

## Put it online (Netlify)

1. In Netlify, choose **Add new project > Import an existing project** and pick this repo. The build settings come from `netlify.toml`.
2. Under **Project configuration > Environment variables**, add `OMDB_API_KEY`.
3. Deploy. If you add the key after the first deploy, trigger a new one.

Dragging `dist/` onto Netlify won't work for this app: it leaves out the function that holds the key, so search would fail.

## How it's put together

- `netlify/functions/omdb.js`: the only code that talks to OMDb. It keeps the key private, turns OMDb's errors into clear ones, and caches repeat searches to save the daily allowance.
- `src/App.jsx`: the screens: one at a time, see all, and the movie page
- `src/look.js`: the color palettes, and the words in a title that pick a scene ("sea", "night", "city")
- `src/Scene.jsx`: the eight cut-paper scenes, drawn in code to fit any screen
- `src/Cut.jsx`: the cut-out title lettering
- `src/Poster.jsx`: movie posters, and the paper one used when OMDb has none
- `src/api.js`: browser side of the search, and the error messages
- `src/router.js`: page addresses. Old links like `#/movie/tt0078748` still work.
- `src/index.css`: colors and styling
- `src/demo.js`: the sample titles

`npm test` checks the function. OMDb data is licensed CC BY-NC 4.0, which means non-commercial use.
