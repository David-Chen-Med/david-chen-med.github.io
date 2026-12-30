# Xinyu Chen · 陈信宇

[中文主页](https://david-chen-med.github.io/)　[English](https://david-chen-med.github.io/en.html)　[ORCID](https://orcid.org/0009-0008-0255-5997)

Personal academic website for Xinyu Chen, a BSc Clinical Sciences student at the University of Leicester who also studies Clinical Medicine at CQMU.

## Site

The site uses plain HTML, CSS and JavaScript. Open `index.html` or `en.html` locally. GitHub Pages serves the root directory of the main branch.

- Both languages use the same portrait in `assets/xinyu-chen.webp`.
- The Chinese and English pages link to `Xinyu-Chen-CV-ZH.pdf` and `Xinyu-Chen-CV.pdf` respectively.
- Both pages share one style sheet, one script and the same WeChat QR image. The language switch preserves the current section.
- All styles, icons and graphics are local. The site stores the selected theme in the browser.

## Preview and validation

Open either HTML file directly for a local preview. To test links over HTTP, run `python3 -m http.server 8000 --bind 127.0.0.1` in the repository and open [localhost](http://127.0.0.1:8000/).

The maintenance scripts run on Node.js 22 or later using built-in modules. After editing the pages or replacing a CV, run the following before committing.

```sh
node scripts/refresh-links.mjs
node --test tests/rendered-html.test.mjs
```

The first command updates version parameters from file contents. The tests check both documents, the CV destinations, local files, navigation, contact links, QR image and published research values. Review the two pages at desktop and phone widths.

After GitHub Pages finishes publishing the main branch, run `node scripts/verify-live.mjs` to compare the live pages and linked files, including both PDFs, with the local versions.

## Research figures

Figure 2 is reproduced unchanged from the published PDF of [Chen, Zhou & Cheng (2026), *Food Science & Nutrition*](https://doi.org/10.1002/fsn3.72573), page 9. © 2026 The Author(s). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Patent drawings 1 and 3 show the device assembly and the serpentine microchannel. Both are original JPEGs from pages 19 and 21 of the [published application CN 121762646 A](https://patents.google.com/patent/CN121762646A/zh).

Selected interface icons are adapted from [Lucide](https://lucide.dev/). See [the icon license](assets/icons-license.txt).

## Contact lettering

The contact block uses local WOFF2 subsets of [Alex Brush](https://fonts.google.com/specimen/Alex+Brush), [Ma Shan Zheng](https://fonts.google.com/specimen/Ma+Shan+Zheng) and [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) from Google Fonts. The SIL Open Font License files are included in [assets/fonts](assets/fonts/). If the headings change, regenerate the subsets for the new text.
