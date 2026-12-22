# Post-End design

Media about the end of the world. The metaphor is mold: what grows on what we leave behind.
All values live as variables in `css/main.css`; pages use the names, never raw values.

## Colour

| Token | Value | Role |
|---|---|---|
| `--paper` | #F2FDFA | light pages, long text |
| `--ink` | #121410 | dark screens, text on light, 4px strokes |
| `--lime` | #D6F24A | live mold: display type on Ink and one call to action per screen |
| `--sage` | #B9C9C0 | quiet middle surface (Tests stage), muted text on Ink |
| `--mint` | #B1E7B2 | knowledge tests |
| `--blue` | #95C6FF | personality tests; every active state: buttons under the cursor, pressed or selected, highlighted rows |
| `--grey` | #D3D8D6 | photo placeholders |
| `--muted` | #4A524E | captions, credits and placeholder labels on light |

- Screens alternate dark and light. Long reading sits on Paper.
- One Lime action per screen. If the header button is on screen, other buttons there are Paper or Ink outlines.
- Canvas scripts read colours from these variables.

## Type

- **Zhirok** for headings, always uppercase. Line height `--leading: 1.25`; below that the lines touch.
- **Geist Mono** for everything else.
- Headings have no full stops, dashes or quotation marks: a second sentence starts on a new line.
- Cyrillic in Zhirok is wide (about 1.65em a letter). Check the longest word of a heading at 390px.

| Token | Desktop | ≤900px | ≤600px | Used for |
|---|---|---|---|---|
| `--title-1` | 6vw | 8vw | 9vw | page titles: Статьи, Тесты, Новое |
| `--title-2` | 4vw | 5.5vw | 5.6vw | article and About titles, the dark-band line, quiz result |
| `--title-3` | 3vw | 4.4vw | 5.2vw | section headings, quiz question, featured article |
| `--title-4` | 1.8vw | 3.2vw | 4.6vw | list items, article subheadings |
| `--title-5` | 1.4vw | 2.6vw | 3.8vw | small headings: source groups, authors |

Body text: `--text-xs` 13px, `--text-s` 15px, `--text-m` 17px, `--text-l` 18px; reading width `--measure` 600px.
Labels inside colonies and blobs are sized to their shape, not to this scale.

## Space

| Token | Desktop | ≤900px | ≤600px | Used for |
|---|---|---|---|---|
| `--edge` | 3vw | 24px | 16px | page side padding |
| `--section` | 8vw | 12vw | 16vw | between sections and article bands |
| `--block` | 4vw | 4vw | 4vw | between blocks inside a section, and under the header |

`--gap-s/m/l/xl` 8/16/24/40px: small gaps inside components.
Change these in `main.css` only; page stylesheets don't repeat them at breakpoints.

## Shapes and components

- `--stroke` 4px Ink outline on shapes; `--line` 2px for rules and buttons.
- `.pill`: rounded outline button. Lime on dark, Ink on light; fills with Lime on hover.
- `.crop`: photos cut into a colony shape with the `colony-live.png` mask.
- `.placeholder`: grey block with the word Фото, until real photos arrive.
- The Articles list shows a small vector colony (`mold.svg`) next to the cursor instead of a photo preview.
- On touch screens there is no hover: the row, card or test in the middle of the screen gets the `.in-view` highlight instead (`js/highlight.js`).
- Mold dot texture lives inside shapes only.

## Imagery

- Photos cropped into colony shapes, or full rectangles in articles at their own size, never upscaled.
- Game covers in articles share one 3:4 frame.
- Every image has a credit line under it and a row in the article's image sources.

## Header and footer

- The header is pinned to the top: Ink on dark pages, Paper on light ones. On phones (≤600px) the links fold behind a "Меню" button.
- The wordmark reads ПОСТ-ЭНД and is one size everywhere: `--wordmark` 22px, `--logo` 36px. On phones the header drops the small cloud so the title and "Меню" fit one row.
- The footer is the ПОСТ-ЭНД artwork (`assets/footer.jpg`) on Ink, with a slim row of links, © and a back-to-top button.

## Covers, quarantine and signs

- `.cover-art`: article covers. Lime bites into the top of the photo with one of three masks (`cover-1/2/3.svg`); neighbouring cards use different ones.
- `.infected` + `.quarantine`: a closed or unfinished piece. Blurred, not clickable, with the mold warning sign and the note "Карантин".
- `sign-mold.svg`: warning sign for quarantine. `sign-radiation.png`: tab icon and avatar.

The full visual guide is `src/styleguide.html`.

## Breakpoints

1200, 900 and 600px.
