# Turath تراث

Ten thousand years of Algeria in twenty-four works, from the painted rocks of the Tassili to the Martyrs' Memorial.
A small online museum in Arabic, French and English.

**Site:** https://brinis-aya.github.io/turath/

![A round mosaic of coloured stones, with the name Turath](og.jpg)

## What you can do

- **Follow a visit.** Six short routes, with the place kept if you stop on the way.
- **Look closely.** Zoom on each work, with three details to find.
- **Look slowly.** The guide zooms on each detail in turn and reads it, then shows the whole work again.
- **Listen.** The guide reads every page with the voice of your browser, an Algerian one when it exists.
- **Ask the guide.** Type or say a question. An AI writes the answer from the texts of the site only, and shows the works it used. Without internet, the texts themselves answer.
- **Search.** A few words find the works, in any of the three languages, with or without accents or Arabic vowels.
- **Make your own visit.** Add works as you go, then follow them in your order or send the link to a friend.
- **See time.** One stone is twenty-five years: ten thousand years fit on one wall.
- **Find a place.** A map of Algeria laid in stones, and the works nearest to you. Your position stays on your device.
- **Play.** Ten true or false questions a day, the same for everyone.
- **Build your own mosaic.** Each work you open lays its stones, in its own colours. Save the picture at the end.
- **Use it in a real room.** Print the labels: a phone camera opens the right page, or type the number.
- **Go without internet.** Keep a visit on your phone before you leave.

## How it is made

Plain HTML, CSS and JavaScript modules: no framework, no build step, no analytics.
Google's scripts are loaded only on the page of the guide, when the visitor reaches for the question box.

| File | Role |
| --- | --- |
| `text/ar.js`, `text/fr.js`, `text/en.js` | every word of the site, in the same order in the three languages |
| `js/data.js` | the works: photo, credit, dates, coordinates, colours, sources |
| `js/wall.js` | the mosaic of the first screen, a WebGL 2 shader that draws only when something moves |
| `js/mosaic.js`, `js/time.js`, `js/map.js` | the visitor's rosette, the time wall, the map, all in SVG or plain elements |
| `js/qr.js` | the codes on the labels, written from the QR standard |
| `js/find.js` | the search: a small ranking (BM25) over the texts, that forgets accents and Arabic letter forms and accepts one wrong letter |
| `js/guide.js` | the guide: Gemini through Firebase AI Logic, given the texts of the closest works and asked to cite them |
| `sw.js` | the site without internet |

To run it, serve the folder with any web server:

```
python -m http.server 8794
```

The guide answers on `localhost` and on the published site only. The Firebase settings in `js/guide.js` are public by design:
App Check, with reCAPTCHA Enterprise, keeps other sites and robots from using them. Each browser can ask 40 questions a day.

To run the tests (Node 20 or later, nothing to install):

```
npm test
```

## Where things come from

- **Photos:** Wikimedia Commons. The author and the licence are on the page of each work.
- **Texts:** written for this site. The sources are linked at the end of each page.
- **Border of Algeria:** Natural Earth, public domain.
- **Fonts:** El Messiri and Readex Pro, from Google Fonts.
- **Ideas:** the short routes of the Rijksmuseum and the Louvre, the pen of the Cooper Hewitt, the timeline of The Museum of the World, the number lookup of Bloomberg Connects,
  the zoom of Google Arts & Culture, the museum chat guides of Ask Mona, and Slow Art Day.

## History

Turath began in 2025 as the final project of a bachelor's degree: a museum guide app for phones, by Fatima Zohra Abdelmalek and Aya Brinis.
The dates of that project are kept in [turath-2025](https://github.com/brinis-aya/turath-2025). This website is a new version, written in December 2026.
