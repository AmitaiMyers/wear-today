# Wear Today design system

The app stays black, white and warm stone so the clothes carry the colour. One coral action per screen.
Tokens live in `src/styles/app.css`; this file explains them for anyone porting the app.

## Colour (light / dark)

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | #FAFAF7 | #0E0E10 | Page background |
| `--ink` | #141317 | #F2F0EC | Text, selected chips, tab icons |
| `--soft` | #5D5A63 | #A9A5AE | Secondary text |
| `--stone` | #ECE8E2 | #222126 | Tiles, chips, the outfit stage |
| `--card` | #FFFFFF | #18171B | Cards in Me |
| `--line` | #E4E1DB | #2A292E | Borders, dividers |
| `--coral` | #D93A1E | #FF6A4D | The one primary action, progress, the Scan button |
| `--ok` / `--err` | #1F7A4D / #B42318 | #4FD08F / #FF7A6B | Saved / problems (always with text or an icon) |

## Type

- Display: Instrument Serif, 40px page titles, 26–30px section titles, 21px for the outfit's reason line.
- Interface: Inter 16px body, 15px buttons (600), 13px captions, 11px piece labels. Nothing smaller than 11px.

## Spacing and shape

8-point grid with a 4-point half step (`--s1` 4 … `--s7` 48). Corners: tiles 10px, buttons 14px, cards and the stage 18px.
Touch targets 44px minimum; the floating Scan button is 56px.

## Components

- **Buttons:** primary (coral), secondary (stone), ghost (outlined), danger (red text). States: hover brighten, press scale .97, loading spinner replaces the label, disabled at 40% opacity.
- **Chips:** stone pills; selected chips invert to ink.
- **Sheet:** full-screen layer for item, scan and edit, entering with a 280 ms rise; Escape and the back button close it.
- **Outfit stage:** the dressed avatar large on a stone stage (56% of the screen height), the pieces in one row of 4:5 thumbnails under it, then the reason line in the display face, then Swap and Wearing it.
- **Floating Scan button:** bottom right above the tab bar on the closet, so it never covers the grid's last row.
- **Toasts:** ink pill above the tab bar; delete shows Undo for 5 seconds.

## Motion

Rise 280 ms for sheets, fade 300 ms for images, pieces arrive 60 ms apart, `cubic-bezier(.2,.8,.2,1)`.
All motion turns off under prefers-reduced-motion.

## The drawn figure (Dec 20)

The photo avatar and photo try-on were dropped. Outfits are drawn on a fashion-illustration figure the user sets up in Me. Everything is plain TypeScript that returns an SVG string (`src/drawing/`), so it ports to any framework.

**Canvas.** viewBox 240 × 560, centre line x = 120, about eight heads tall, facing front, arms relaxed. Heights live in `Y` (`body.ts`): head top 28, chin 88, shoulder 118, armpit 152, waist 222, hip 262, crotch 294, knee 392, calf 436, ankle 496, ground 526.

**Look** (`domain/look.ts`, saved as `settings.look`, null until set): skin (6 tones), hair colour (6), hair style (buzz, short, curly, medium, long, bun), build (slim, regular, broad). Build only changes `PROPORTIONS` (half-widths for neck, shoulder, chest, waist, hip; leg and arm widths). Faceless on purpose, like a croquis. Each choice in Me saves on tap.

**Garment kinds** (`domain/garment.ts`), read from category plus words in the type and name:
- Tops: tee, shirt (collar, placket, buttons), sweater (rib neck, hem band, cuffs), hoodie (hood, drawstrings, pocket).
- Bottoms: trousers, jeans (twill, mustard topstitch), cropped (ankle), wide, shorts, skirt.
- Outerwear: jacket (open, small collar), blazer (lapels, one button), coat (knee length, lapels, three buttons, overlapping fronts).
- Dress; shoes: sneakers (white sole, laces), boots, smart (shine), sandals (bare feet plus straps).
- One item per category is drawn; accessories are only listed. Empty top or bottom slots get plain basics (off-white tee, charcoal trousers).

**Colour and pattern.** Fill is the item's first colour; the second colour is the accent for stripes, checks and prints (`paintFor` in `svg.ts`). Seams use the fill darkened 32% on light colours or lightened 24% on dark ones. Patterns are SVG `<pattern>` fills clipped to the garment: striped, checked, printed (dots), textured (fine diagonal; jeans always get it).

**Layering, back to front:** long hair behind, skin (torso, legs, arms, neck), bare feet when needed, shoes, bottom, top or dress, outerwear, hands, head and ears, hair.

**Shading.** Each layer's shapes are filled, then one shared left-to-right light gradient (white 16% to black 24%) is painted through a clip path made of the same shapes, so overlapping pieces of one garment shade as one surface. A soft radial shadow sits under the feet.

**Geometry helpers** (`geometry.ts`): `symmetric` builds a left-right shape from its left half's runs (smooth inside a run, sharp between runs); `tube` builds sleeves, arms and hands along joints with a width per joint; `tubeEdge` gives seam lines along them.

**On screen.** Today's stage shows the figure (fades on Swap) with the real item photos in a row underneath. Until a look is saved the figure uses the default look and the stage shows a "Make it look like you" button at the top right that opens Me. The ready screen shows the figure in basics.
