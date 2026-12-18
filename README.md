# Explorey

## Publish on GitHub Pages

Extract this archive into the folder served by GitHub Pages. Keep index.html at the top of that folder, alongside art, explorations and modules. All paths are relative. The project runs as static files and needs no build step or server code.

The first visit opens The Starlit Loom. Select Explorations to switch to The Glass Moon, Tide Mirror or Pocket Garden. The browser stores progress for each exploration on the device. Use the speaker to toggle sound. The menu includes reduced motion, restart and export controls. If Chrome offers installation, the menu also includes Install Explorey.

## Play

Try turning, pulling, holding and joining the pieces. For guidance on a particular movement, choose Hint, then Show me how. On the keyboard, use H for a hint. Focus the dial and use the arrow keys to adjust a control or Enter and Space to perform a movement. Reduce motion keeps timed gates open in The Starlit Loom. Use Replay ending after the ninth layer to see the binding animation again.

## Author a puzzle or book

Open Explorations and select Create your own. Choose a three-, five- or nine-layer puzzle template or create a storybook of up to 64 pages. The studio lets you add words and audio after each puzzle layer. A storybook can also have an illustration per page. Brush through the words to turn the page.

Attach audio or record a clip with a microphone. Review the recording and select Use recording. When a clip is absent, you can select a voice for live reading. Dictate is available in browsers with speech recognition. Device voices and speech features depend on the browser and permissions.

To edit any built-in puzzle, tap the outer margin twice at the top right, twice at the bottom left, then three times at the top left. Stay clear of the buttons. The studio slider previews each layer and the ending. Play from here uses a separate preview session. Saving edits to an existing project preserves its play progress.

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

The scripts in explorations contain the dial artwork and interaction states. New puzzle types register a factory in Explorey.modules. Follow explorations/moon.js for the mount, state snapshot, checkpoint, draw and input functions. Add each script in index.html before modules/projects.js. Include title, glyph, count, finishedStage, mount and preview on the registered module. The creator lists registered modules automatically. Add the new kind and a stable id to collection in catalog.js to show a default edition. The exporter bundles deferred scripts in document order. Its asset discovery covers literal paths for WOFF, WebP and SVG files in art.

The modules directory contains shared controls, sound synthesis, scenery, reading, project storage and the studio. Font licence files are included in art.
