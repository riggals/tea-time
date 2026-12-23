# TEA Time — logo usage

The mark **is** the word TEA: a cup marked T, a heart marked E, a cup marked A.
"TIME" is set in Poppins Medium at the same cap height as those three letters,
so all seven characters share one optical line. That's what makes it read as a
single wordmark rather than an icon with a caption.

## The files

| File | Use |
|---|---|
| `logo-horizontal-ondark.png` | Wide spaces on the teal ground — website header, email signature, dark slides |
| `logo-horizontal-onlight.png` | Wide spaces on mist/white |
| `logo-stacked-ondark.png` | Square-ish spaces on teal — social avatars, merch |
| `logo-stacked-onlight.png` | Square-ish spaces on mist/white |
| `splash.png` | App launch screen — stacked lockup on the teal ground |
| `icon.png` | App Store icon. **Mark only, no "TIME"** |

All lockups are transparent PNGs at ~1600px wide with built-in clear space.

## Why "TIME" is not in the app icon

iOS displays the app's name directly beneath the icon on the home screen, so
putting "TEA TIME" inside the icon prints the word twice. Adding a fourth
element would also shrink the cups and heart to the point where the T, E and A
stop reading at small sizes — they already soften below about 76px. The icon
carries the mark; the system carries the name.

## Tuning the letterspacing

The stacked lockup's tracking is one number: `word_width` in `lockup()`
(`assets/mkicons.py`), currently **0.55**. It sets how wide "TIME" runs as a
fraction of the mark's width. Raise it to open the letters up, lower it to
close them. Re-run `python3 mkicons.py` after changing it.

## Clear space and minimum size

Keep clear space equal to the height of one cup on all sides (already baked
into the exported PNGs). Minimum widths:

- Horizontal lockup: 220px — below that "TIME" starts to fill in
- Stacked lockup: 160px

## Don'ts

- Don't retype "TEA" next to the mark — the cups already say it
- Don't recolor the heart; the rose is the only warm note in the palette
- Don't add a drop shadow or gradient; the palette is flat by design

## The splash screen

`splash.png` is the stacked lockup in porcelain on the teal ground: the mark reads TEA,
"TIME" sits beneath it in porcelain. `app.json` sets `backgroundColor` to the same teal
so there's no light flash before the image loads.

Note: while developing in Expo Go you won't see this. Expo Go shows its own launch
screen with the app icon and name in black text. The real splash appears only in a
built app.

## Regenerating

Every lockup is generated from `assets/mkicons.py`. Change a color or dimension
there and re-run `python3 mkicons.py` to rebuild the icon, adaptive icon,
favicon, splash and all four lockups at once.
