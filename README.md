# Explorey

## Publish on GitHub Pages

Extract this archive into the folder served by GitHub Pages. Keep index.html at the top of that folder, alongside art, explorations and modules. All paths are relative. The project runs as static files and needs no build step or server code.

The first visit opens The Glass Moon. The browser stores progress for each exploration on the device. Use the speaker to toggle sound. The menu includes reduced motion, restart and export controls. The manifest and icons are included for phone installation where supported.

## Author a puzzle or book

Open Explorations and select Create your own. The Glass Moon template provides three puzzle layers. Storybooks support up to 64 pages. Each page can include an illustration, text and an audio clip. A device voice can read the text if a clip is absent.

For the opening puzzle, tap the outer margin twice at the top right, twice at the bottom left, then three times at the top left. Stay clear of the buttons. The studio slider previews each layer and the ending. Play from here uses a separate preview session. Saving edits to an existing project preserves its play progress.

Export project saves the current design and embedded media to an editable .explorey file. Save standalone HTML embeds the player too. To add either format to a browser, use Explorations and Import exploration. Import creates a new copy. A standalone file plays without the hosted site. The availability of a device reading voice varies, so attach audio for a consistent recorded performance.

## Add work to the hosted chooser

Place an exported .explorey file in a folder such as stories in your published directory. In catalog.js, add an entry to the additions array using a unique stable id and a relative path.

```js
additions: [
  { id: 'lake-story', file: 'stories/lake.explorey' }
]
```

Publish the changed files. Imports and studio changes stay in the current browser until included in the published files.

## Add a mechanic

The scripts in explorations contain the dial artwork and interaction states. New puzzle types register a factory in Explorey.modules. Follow explorations/moon.js for the mount, state snapshot, checkpoint, draw and input functions. Add each script in index.html before modules/projects.js. Register a creation option in app.js. The exporter bundles deferred scripts in document order. Its asset discovery covers literal paths for WOFF, WebP and SVG files in art.

The modules directory contains shared controls, sound synthesis, scenery, reading, project storage and the studio. Font licence files are included in art.
