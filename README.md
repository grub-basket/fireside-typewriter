# Fireside Typewriter

A typewriter desk around Obsidian's own editor. Your note sits on a sheet of paper above a moving carriage, with a fireplace or a rainy window behind it, key sounds under your fingers and a bell near the end of each line.

![A Christmas Eve letter on typewriter paper above a brass rail and a walnut carriage, with lit candles on both sides, a fireplace on the left and bookshelves on the right](screenshot.webp)

It is a port of the look and sound of [Inkrail](https://github.com/Aaryanverma/inkrail), an open-source typewriter app by Aaryan Verma. This plugin is independent of Inkrail and isn't made or endorsed by its author.

You are still typing in Obsidian. Links, Live Preview, hotkeys, Vim mode, spellcheck, undo and your other plugins belong to the editor, and the plugin never changes how a note is saved.

## Using it

1. Select the campfire icon in the ribbon, or run the command **Toggle the desk**.
2. Write. The line you are on stays at the carriage and the page moves up.
3. Use the buttons at the bottom of the page for key sounds, background sound, night writing, page size, focus, full screen and settings. The last one leaves the desk.

Selecting the carriage also turns night writing on and off.

| Command | What it does |
| --- | --- |
| Toggle the desk | Puts the desk around every open note, or takes it away |
| Toggle key sounds | Turns typing sounds and the bell on or off |
| Toggle background sound | Plays or stops the fire, rain or other loop |
| Toggle night writing | Darkens the page around the carriage lamp |
| Toggle focus on the page | Hides the scenery and widens the paper |
| Make the page bigger | Widens the page one step, up to the width of the window |
| Make the page smaller | Narrows the page one step |
| Toggle full screen | Fills the screen with the desk. Press Escape to come back; it closes an open menu, dialog or find bar first |

No command has a hotkey until you set one.

### Page size

The paper is always as tall as the window. **Page width** in the settings decides how wide it is:

- **Centered, at the size below**: your own size. The two page buttons, the commands and the **Size** slider all change it.
- **Same as Obsidian**: follows Obsidian's **Readable line length** setting. When that is on, lines are as long as your theme makes them. When it is off, the page fills the window.
- **Full width**: the page fills the window, with a sliver of desk at each side.

Using a page button in the last two switches to your own size, starting from what you see. The desk's scenery shows when there is room beside the page.

## Installing

The plugin needs Obsidian 1.13 or later on a computer. It doesn't run on phones or tablets.

It isn't in Obsidian's community plugin list yet. There are two ways to install it.

**With BRAT**, which also keeps it updated:

1. Install the BRAT plugin from the community plugin list and turn it on.
2. Run the command **BRAT: Add a beta plugin for testing** and enter `grub-basket/fireside-typewriter`.

**By hand:** download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/grub-basket/fireside-typewriter/releases/latest). Put them in a folder named `fireside-typewriter` inside your vault's `.obsidian/plugins` folder, then turn the plugin on in **Settings → Community plugins**. `main.js` is about 5 MB because the pictures and sounds are inside it. Nothing is downloaded while you write.

## What was kept from Inkrail

- Eight desks: fireplace, rainy window, charcoal, walnut, honey oak, felt, linen and leather
- Bronze and linen lamps, a paperclip, an envelope and a sprig for the desk
- Three paper colors, four textures, four margin designs and two pressed stamps
- Twelve carriages, on steel, brass or charcoal rails
- Carbon, midnight blue and oxblood ink, with worn, uneven letters
- Six typewriter sound sets, with the margin bell
- Six background sounds: fire, rain, rain on a roof, ocean, a train and a quiet night
- Night writing by lamplight, and a focus mode

Full screen, page sizes and the candles are not from Inkrail. They were added here, mostly because readers asked.

## What was dropped, and why

| Dropped | Why |
| --- | --- |
| Letter library, search, trash, saving | Obsidian has its own |
| App updates | Obsidian updates plugins |
| Word count, text formatting controls | Obsidian has its own |
| PDF, RTF and plain text export | Obsidian exports PDF, and notes are already text |
| Separate pages and the paper roll | A note is one continuous page |
| Letterhead, header and footer text | They belong to separate pages |
| Four handwriting fonts | Left out to keep the download smaller |
| Monogram and maker's mark stamps, Inkrail nameplates | They are Inkrail's own branding |
| Wax-sealed letters | Not included yet. It would be a separate feature that exports a note as a web page the reader unseals |

## Similar plugins, which may suit you better

Two other plugins turn Obsidian into a typewriter. This comparison comes from reading their pages in December 2026, not from testing them, so check their current pages before you choose.

- **[Typewriter Prelude](https://github.com/l3v1usss/obsidian-typewriter-prelude)** also works around Obsidian's real editor. It has a 3D carriage, six papers, lamp light and five sound profiles. **Choose it** if the machine itself matters most to you.
- **[Typist](https://github.com/rishisidhu/typist)** has its own writing surface that edits your Markdown notes. It has a full typewriter you can see, separate pages, correction fluid, a holder for a linked note and screen reader support. **Choose it** if you want the most complete typewriter, want pages, or use a screen reader.
- **Choose Fireside Typewriter** if you want the room around the page: the fire, the rainy window, the lamps and the background sounds. Neither of the other pages mentioned those when I read them.

Use one at a time. They all restyle the same editor.

## Known limits

- In Vim mode, Escape stays with the editor, so leave full screen with the button or the command.
- Full screen: if parts of the window go blank after switching in and out several times, run the command **Reload app without saving**. This has happened on a Mac with its screen locked.
- Desktop only. It has been tested on a Mac, but not yet on Windows or Linux.
- Not yet tested with community themes, or with input methods for languages such as Chinese and Japanese.
- Notes in the sidebars keep their normal look.
- Reading view gets the paper and the desk, but no carriage.
- Themes that restyle the editor heavily may show through the paper.
- Line numbers are hidden while you are at the desk.
- Background sound doesn't start by itself when Obsidian opens.

## Building

```sh
pnpm install
pnpm run test
pnpm run build
```

`scripts/build-assets.sh` rebuilds the compressed pictures and sounds from a copy of the Inkrail repository. It needs `ffmpeg` and `cwebp`.

## Credits and license

MIT. Desk drawing, pictures, sounds and much of the styling are from Inkrail, © 2026 Aaryan Verma, also MIT. The Courier Prime typeface is under the SIL Open Font License. Full notices, including the sound recordings, are in [THIRD-PARTY.md](THIRD-PARTY.md).
