# Lifeng Wang

Drive from my radar laboratory to the travel pier, then cross the bridge to my trading studio. The three stops contain research notes and an array experiment, photographs from Japan, Vietnam and Hong Kong, and a snapshot of my personal holdings.

## Run locally

Run the command below from this directory, then open [the local site](http://127.0.0.1:8000/).

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

Use the arrow keys or WASD to drive, Space to brake and E to explore a stop. Touch controls are available on mobile. The three stop names above the map also open each exhibit directly. Browsers without WebGL show a static panorama.

The site uses plain HTML, CSS and JavaScript modules, with Three.js bundled locally. GitHub Pages serves the root of the `main` branch at [lifengwang666.github.io](https://lifengwang666.github.io/).

## Credits

- The driveable portfolio takes inspiration from [Bruno Simon’s portfolio](https://bruno-simon.com/).
- The whiteboard and travel photographs are by Lifeng Wang. The WebP copies contain no camera metadata.
- The Sigmoid label plot is from the public [Sigmoid DOA repository](https://github.com/LIfengWang666/sigmoid-doa/blob/main/figures/fig1_label.png).
- Three.js is distributed under its [MIT license](vendor/three-LICENSE.txt).
- Bricolage Grotesque and Instrument Sans are distributed under their bundled SIL Open Font Licenses.
