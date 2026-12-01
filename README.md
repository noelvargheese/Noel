# Noel Vargheese — Portfolio Website

A standalone static portfolio made with HTML, CSS, and JavaScript. It includes project and experience sections, downloadable resume and CV PDFs, and a searchable certificate slideshow with an in-page PDF preview. The visual style uses a sharp-edged brutalist layout with dark navy, electric blue, gold, and restrained red accents, plus scroll-triggered card reveals, staggered word motion, and letter-by-letter heading animation.

## Preview locally

Open `index.html` in a browser, or start a local server from this folder:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Contents

- `index.html` — accessible page structure and portfolio content
- `style.css` — responsive dark brutalist theme with hard-edge cards, motion, and carousel styling
- `script.js` — mobile navigation, scroll effects, certificate search/filter/slideshow, and PDF preview dialog
- `assets/` — favicon and the resume/CV PDFs
- `certificates/` — the certificate PDFs displayed in the gallery

The site has no build step or external JavaScript dependencies. Certificate and PDF links use relative paths, so they continue to work when the whole folder is hosted together.

## Publish

Upload the contents of this folder to a public static host such as GitHub Pages. Keep the `assets/` and `certificates/` folders beside `index.html`. After publishing, update the “Current portfolio” link in `index.html` to the new public address.
