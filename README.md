# Lifeng Wang

Drive from my radar laboratory to the travel pier, then cross the bridge to my trading studio. The three stops contain research notes and an array experiment, photographs from Japan, Vietnam and Hong Kong, and a snapshot of my personal holdings.

## Run locally

Run the command below from this directory, then open [the local site](http://127.0.0.1:8000/).

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

The homepage opens on Lifeng Wang’s title screen. Press a key or tap the screen to enter the game outside the radar lab. Use the arrow keys or WASD to drive, Space to brake and E, Enter or 1 to open a stop when parked. Press M to switch between driving and the island map. The [map link](https://lifengwang666.github.io/?view=map) opens the full route directly.

On a phone, hold the accelerator with your right thumb and use the left or right arrow with your left thumb to steer. Release the accelerator to slow down or hold Brake to stop. Tap the station’s Open button to enter its exhibit. The Stops menu also opens any of the three exhibits directly.

The route menu opens each exhibit individually. Browsers without WebGL show a still of the laboratory arrival with the exhibits accessible through the menu.

The site uses plain HTML, CSS and JavaScript modules, with Three.js bundled locally. GitHub Pages serves the root of the `main` branch at [lifengwang666.github.io](https://lifengwang666.github.io/).

## Credits

- The driveable portfolio takes inspiration from [Bruno Simon’s portfolio](https://bruno-simon.com/).
- The whiteboard and travel photographs are by Lifeng Wang. The WebP copies contain no camera metadata.
- The Sigmoid label plot is from the public [Sigmoid DOA repository](https://github.com/LIfengWang666/sigmoid-doa/blob/main/figures/fig1_label.png).
- Three.js is distributed under its [MIT license](vendor/three-LICENSE.txt).
- The title and cockpit use Bricolage Grotesque and Instrument Sans. The exhibit signs use Barlow Semi Condensed by Jeremy Tribby. All three fonts are bundled locally with their SIL Open Font Licenses.
