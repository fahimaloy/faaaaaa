# Faaaaaa Error Sound

![faaaaaa logo](media/faaaaaa.svg)

Faaaaaa is the meme sound effect that highlights every blunder—especially in the Bangladeshi political meme scene. This extension plays the same faaaaaaa whenever your editor hits an error so that every crash gets cinematic punctuation.


## Features

- Automatically plays the iconic meme when a saved file has diagnostics severity `Error` or when a debug session terminates with problems.
-- Debounces rapid error bursts so you hear just one faaaaaaa per blunder.
- Adds a custom status bar button that shows the original svg logo tooltip when hovered and opens the extensions settings when clicked.
-- Bundles `media/faaaaaa.mp3` as the default and allows you to override it with any absolute or workspace MP3, including your own meme mashups.
- Default volume is intentionally set to `90` to make the meme loud and proud.

## Get started

```bash
npm install
npm run compile
```

Then open this folder in VS Code and launch the Extension Development Host (`Run → Start Debugging` or `F5`).

## Configuration (`faaaaaa` namespace)

| Setting | Description |
| --- | --- |
| `faaaaaa.enabledOnSave` | Play the meme when saving a file with errors. |
| `faaaaaa.enabledOnDebug` | Play after a debug session ends with errors. |
| `faaaaaa.volume` | Playback volume (0-100, default `90`). |
| `faaaaaa.soundFile` | Absolute/workspace mp3 to use instead of the default. |
| `faaaaaa.debounceMs` | Milliseconds to coalesce multiple triggers into a single faaaaaa. |
| `faaaaaa.includeGlobs` / `excludeGlobs` | Control which files trigger the sound on save. |
| `faaaaaa.languagesExcluded` | Skip the meme for certain languages. |
| `faaaaaa.playWhenWindowVisible` | Prevent playback if VS Code is hidden. |

## Testing & publishing

1. `npm run compile`
2. Run the extension (`F5`) inside the Extension Development Host, then produce a syntax/runtime error and confirm the faaaaaaa plays.
3. Confirm the status bar button appears next to the system tray with the svg tooltip and that clicking it opens Settings.

When you are ready to publish, `vsce package` or `vsce publish` will include the compiled `out/`, `media/`, README, LICENSE, and CHANGELOG thanks to the `files` entry in `package.json` and `.vscodeignore`.

## Creator

- **Name:** Fahim Ahmed
- **LinkedIn:** [linkedin.com/in/fahimaloy](https://linkedin.com/in/fahimaloy)
- **GitHub:** [github.com/fahimaloy](https://github.com/fahimaloy)

_Designed to remind you of the viral faaaaaaa meme whenever your code takes a wrong turn._
