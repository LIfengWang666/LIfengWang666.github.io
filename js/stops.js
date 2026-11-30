import { holdings } from './holdings.js';

// A stop is a regular modal. The driving view and the location directory both use it.
const labels = {
  lab: 'Signal laboratory',
  pier: 'Travel pier',
  investing: 'Trading studio',
  about: 'About Lifeng Wang',
};

const photographs = [
  { place: 'Japan', subject: 'Tokyo Tower at night', file: 'japan-tokyo.webp', alt: 'Tokyo Tower lit up between dark buildings.' },
  { place: 'Vietnam', subject: 'Boats and limestone cliffs', file: 'vietnam-bay.webp', alt: 'Boats moving across a green bay beneath limestone cliffs in Vietnam.' },
  { place: 'Hong Kong', subject: 'A view from the water', file: 'hong-kong-harbour.webp', alt: 'Hong Kong’s harbour and skyline seen from a boat.' },
];

const labPages = [
  ['board', 'Whiteboard'],
  ['paper', 'Manuscript'],
  ['array', 'Array experiment'],
];

const profileUrl = 'https://github.com/LIfengWang666';
const dialog = document.getElementById('stop-dialog') || document.createElement('dialog');
dialog.id = 'stop-dialog';
dialog.setAttribute('aria-labelledby', 'stop-title');
if (!dialog.isConnected) document.body.append(dialog);

dialog.innerHTML = `
  <header class="ex-head">
    <div class="ex-heading"><span class="coast-mark" aria-hidden="true"><i></i></span>
      <div><span class="ex-mast">Coastal Drive</span><h2 id="stop-title"></h2></div></div>
    <nav class="ex-route" aria-label="Visit another stop">
      <button type="button" data-visit="lab"><i class="station lab" aria-hidden="true"></i>Radar lab</button>
      <button type="button" data-visit="pier"><i class="station pier" aria-hidden="true"></i>Travel pier</button>
      <button type="button" data-visit="investing"><i class="station investing" aria-hidden="true"></i>Trading studio</button>
    </nav>
    <button class="ex-close" type="button" data-action="close" aria-label="Close and return to the map" autofocus>Back to map <span aria-hidden="true">×</span></button>
  </header>
  <nav class="ex-tabs" aria-label="Laboratory exhibits" hidden>${labPages.map(([id, name]) =>
    `<button type="button" data-lab="${id}" aria-pressed="false">${name}</button>`
  ).join('')}</nav>
  <div class="ex-body"></div>`;

const body = dialog.querySelector('.ex-body');
const labMenu = dialog.querySelector('.ex-tabs');
let stop = null;
let opener = null;
let labPage = 'board';
let photoIndex = -1;
let holdingsExpanded = false;
let plotObserver = null;

function disconnectPlot() {
  if (plotObserver) plotObserver.disconnect();
  plotObserver = null;
}

function lab() {
  if (labPage === 'board') return `
    <section class="ex-exhibit">
      <button class="ex-media ex-board" type="button" data-action="board-full" aria-label="Inspect the full research whiteboard photograph">
        <img src="assets/research-whiteboard.webp" width="960" height="1280" alt="Lifeng Wang’s research whiteboard with handwritten array-processing equations and a spatial spectrum.">
        <span class="ex-image-action">Inspect full photograph</span>
      </button>
      <div class="ex-story"><h3>At the whiteboard</h3>
        <p>I sketch antenna models and spectra before I turn them into code. My undergraduate projects have used FMCW radar for ranging and for non-contact respiration and heartbeat sensing.</p>
        <div class="ex-lab-shelf">
          <button type="button" data-lab="paper"><img src="assets/doa-sigmoid-label.png" width="3600" height="1440" alt=""><span>Read the manuscript</span></button>
          <button type="button" data-lab="array"><img src="assets/array-response.png" width="1416" height="764" alt=""><span>Try the array experiment</span></button>
        </div>
      </div>
    </section>`;

  if (labPage === 'paper') return `
    <section class="ex-exhibit">
      <button class="ex-media ex-paper" type="button" data-action="paper-full" aria-label="Open the full research figure">
        <img src="assets/doa-sigmoid-label.png" width="3600" height="1440" alt="A two-step sigmoid label next to its derivative, with peaks at the two source angles.">
        <span class="ex-plot-key"><span><i></i>Sigmoid label</span><span><i></i>Angular derivative</span></span>
        <span class="ex-image-action">Open full figure</span>
      </button>
      <div class="ex-story"><h3>Where did that signal come from?</h3>
        <p class="ex-meta ex-paper-meta"><span>Under review at ICASSP 2027</span>
          <a href="https://arxiv.org/abs/2610.13433" target="_blank" rel="noopener">arXiv:2610.13433</a></p>
        <p>My CNN–Transformer project uses sigmoid labels and derivative peaks to estimate directions between grid points.</p>
        <div class="ex-links">
          <a href="${profileUrl}/sigmoid-doa" target="_blank" rel="noopener">Research code and figures</a>
          <a href="https://2027.ieeeicassp.org/" target="_blank" rel="noopener">Conference site</a>
        </div>
      </div>
    </section>`;

  return `
    <section class="ex-exhibit">
      <div class="ex-media ex-chart"><canvas role="img" aria-label="Normalised array power versus steering angle"></canvas></div>
      <div class="ex-story"><h3>Steer an antenna array</h3>
        <p>Move the source angle and follow the peak in the array’s response.</p>
      <dl class="ex-specs"><div><dt>Sensors</dt><dd>8</dd></div><div><dt>Spacing</dt><dd>½ wavelength</dd></div></dl>
      <div class="ex-tools ex-slider"><label for="stop-angle">Source angle</label>
        <input id="stop-angle" type="range" min="-60" max="60" step="1" value="24">
        <output id="stop-angle-value" for="stop-angle">+24°</output></div></div>
    </section>`;
}

function zoomButton() {
  return '<button type="button" class="ex-next ex-zoom" data-action="zoom" aria-pressed="false" aria-controls="ex-image-viewport">Zoom in</button>';
}

function imageViewport(file, alt, width, height) {
  return `<div id="ex-image-viewport" class="ex-viewport" style="--ex-ratio:${width / height}">
    <img class="ex-full" src="${file}" width="${width}" height="${height}" alt="${alt}"></div>`;
}

function labReader() {
  const paper = labPage === 'paper-full';
  const file = paper ? 'assets/doa-sigmoid-label.png' : 'assets/research-whiteboard.webp';
  const alt = paper ? 'The complete sigmoid-label and derivative plots with the source and peak angles.'
    : 'Complete, uncropped photograph of Lifeng Wang’s research whiteboard.';
  return `<div class="ex-reader ${paper ? 'ex-paper-reader' : ''}">
    <div class="ex-reader-nav"><button type="button" class="ex-next" data-action="${paper ? 'paper-back' : 'board-back'}">${paper ? 'Back to manuscript' : 'Back to notebook'}</button>
      <div class="ex-controls">${zoomButton()}<a href="${file}" target="_blank" rel="noopener">Open original image</a></div></div>
    ${imageViewport(file, alt, paper ? 3600 : 960, paper ? 1440 : 1280)}</div>`;
}

function pier() {
  if (photoIndex < 0) return `
    <section class="ex-gallery"><h3>Travel photographs</h3>
    <div class="ex-postcards">${photographs.map((photo, index) => `
      <button class="ex-postcard" type="button" data-photo="${index}" aria-label="View full photograph: ${photo.place}, ${photo.subject}">
        <img src="assets/${photo.file}" width="300" height="400" alt="${photo.alt}">
        <span><strong>${photo.place}</strong><small>${photo.subject}</small></span></button>`).join('')}</div></section>`;
  const photo = photographs[photoIndex];
  return `<div class="ex-reader">
    <div class="ex-reader-nav"><button class="ex-next" type="button" data-action="contact-sheet">All photographs</button>
      <div class="ex-controls">${zoomButton()}<button type="button" class="ex-square" data-action="previous" aria-label="Previous photograph">‹</button>
      <button type="button" class="ex-square" data-action="next" aria-label="Next photograph">›</button></div></div>
    <figure class="ex-photo-full">${imageViewport('assets/' + photo.file, photo.alt,
      photoIndex === 1 ? 1280 : 960, photoIndex === 1 ? 960 : 1280)}
      <figcaption><div aria-live="polite"><strong>${photo.place}</strong><span>${photo.subject}</span></div>
        <a href="assets/${photo.file}" target="_blank" rel="noopener">Open original image</a></figcaption>
    </figure></div>`;
}

function investing() {
  const chart = 'assets/holdings-chart.svg';
  if (holdingsExpanded) return `<div class="ex-reader ex-allocation-reader">
    <div class="ex-reader-nav"><button type="button" class="ex-next" data-action="holdings-back">Back to holdings</button>
      <div class="ex-controls">${zoomButton()}<a href="${chart}" target="_blank" rel="noopener">Open original chart</a></div></div>
    ${imageViewport(chart, 'Personal portfolio allocation around a miniature coastal trading studio: ' +
      holdings.map(([name, share]) => name + ' ' + share + '%').join(', ') + '.', 800, 1000)}
  </div>`;
  return `<article class="ex-ledger">
    <div class="ex-accounts"><button type="button" class="ex-allocation-preview" data-action="holdings-full">
      <img src="assets/holdings-wheel.svg?v=coastal-exhibits-5" width="650" height="650" alt="">
      <span class="ex-image-action">View full allocation chart</span>
    </button>
    <section class="ex-book"><h3>Personal holdings</h3><table><caption>Portfolio allocation</caption>
      <thead><tr><th scope="col">Holding</th><th scope="col">Share</th></tr></thead>
      <tbody>${holdings.map(([name, share]) => `<tr><th scope="row">${name}</th><td>${share}%</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>100%</td></tr></tfoot></table>
    <p class="ex-fine">Personal holdings, not investment advice.</p>
    <section class="ex-platform"><h4>My own trading platform</h4>
      <p>Value investing interests me because it starts with understanding a business. I also build my own trading platform, a personal software project alongside that interest.</p>
    </section></section></div></article>`;
}

function about() {
  return `<article class="ex-bio"><section class="ex-education"><p class="ex-meta">Education</p><h3>Xi’an Jiaotong-Liverpool University</h3>
      <p>Data Science and Big Data Technology, and Innovation and Entrepreneurship.</p></section>
    <section><h4 class="ex-meta">Experience</h4>
      <p class="ex-position"><strong>China Mobile</strong>Network security operations.</p>
      <p class="ex-position"><strong>Shanghai Weiqu Network Technology</strong>Document-processing workflows.</p></section>
    <section><h4 class="ex-meta">On GitHub</h4><div class="ex-links"><a href="${profileUrl}" target="_blank" rel="noopener">Personal profile</a>
      <a href="${profileUrl}/LIfengWang666.github.io" target="_blank" rel="noopener">Public website repository</a></div></section></article>`;
}

// Conventional delay-and-sum power for a half-wavelength linear array.
function normalizedPower(scan, source) {
  const rad = Math.PI / 180;
  const step = Math.PI * (Math.sin(source * rad) - Math.sin(scan * rad));
  let real = 0;
  let imaginary = 0;
  for (let k = 0; k < 8; k += 1) {
    real += Math.cos(k * step);
    imaginary += Math.sin(k * step);
  }
  return Math.max(-30, 20 * Math.log10(Math.max(1e-12, Math.hypot(real, imaginary) / 8)));
}

function startPlot() {
  const canvas = body.querySelector('canvas');
  const slider = body.querySelector('#stop-angle');
  const output = body.querySelector('output');
  const context = canvas.getContext('2d');
  if (!context) {
    canvas.outerHTML = '<img src="assets/array-response.png" alt="Static polar response at source angle plus 24 degrees.">';
    slider.disabled = true;
    return;
  }
  function paint() {
    const displayWidth = Math.max(1, canvas.clientWidth);
    const displayHeight = Math.max(1, canvas.clientHeight);
    const scale = Math.min(3, window.devicePixelRatio || 1);
    const typeScale = Math.max(1, Math.min(1.55, displayWidth / 435, displayHeight / 215));
    const width = displayWidth / typeScale;
    const height = displayHeight / typeScale;
    canvas.width = Math.round(displayWidth * scale);
    canvas.height = Math.round(displayHeight * scale);
    context.setTransform(scale * typeScale, 0, 0, scale * typeScale, 0, 0);
    const angle = Number(slider.value);
    const x = degrees => 39 + (width - 59) * (degrees + 90) / 180;
    const y = db => 25 + (height - 71) * db / -30;
    context.lineWidth = 1;
    context.font = '11px Arial, sans-serif';
    context.fillStyle = '#3d5555';
    context.strokeStyle = '#c9d7d0';
    context.fillText('Power (dB)', 3, 13);
    for (const db of [0, -10, -20, -30]) {
      context.beginPath();
      context.moveTo(x(-90), y(db));
      context.lineTo(x(90), y(db));
      context.stroke();
      context.fillText(String(db), 8, y(db) + 4);
    }
    context.textAlign = 'center';
    for (const tick of [-90, -45, 0, 45, 90]) {
      context.fillText(tick + '°', x(tick), height - 28);
    }
    context.fillText('Steering angle (°)', x(0), height - 9);
    context.strokeStyle = '#0a6862';
    context.lineWidth = 2;
    context.beginPath();
    for (let scan = -90; scan <= 90; scan += 0.5) {
      const power = normalizedPower(scan, angle);
      if (scan === -90) context.moveTo(x(scan), y(power));
      else context.lineTo(x(scan), y(power));
    }
    context.stroke();
    context.fillStyle = '#b94426';
    context.beginPath();
    context.arc(x(angle), y(0), 4, 0, 2 * Math.PI);
    context.fill();
    const displayed = (angle > 0 ? '+' : '') + angle + '°';
    output.value = displayed;
    canvas.setAttribute('aria-label', 'Normalised array power peaks at source angle ' + displayed + '. Horizontal axis: steering angle in degrees.');
  }
  slider.addEventListener('input', paint);
  paint();
  plotObserver = new ResizeObserver(paint);
  plotObserver.observe(canvas);
}

function render(focusSelector) {
  disconnectPlot();
  labMenu.hidden = stop !== 'lab';
  for (const button of labMenu.children) {
    const section = labPage === 'full' ? 'board' : labPage.replace('-full', '');
    button.setAttribute('aria-pressed', button.dataset.lab === section);
  }
  if (stop === 'lab') body.innerHTML = labPage === 'full' || labPage === 'paper-full' ? labReader() : lab();
  if (stop === 'pier') body.innerHTML = pier();
  if (stop === 'investing') body.innerHTML = investing();
  if (stop === 'about') body.innerHTML = about();
  if (stop === 'lab' && labPage === 'array') startPlot();
  body.scrollTop = 0;
  if (focusSelector) {
    const target = dialog.querySelector(focusSelector);
    target?.focus({ preventScroll: true });
    if (target && body.contains(target)) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

export function openStop(id, trigger) {
  if (!Object.hasOwn(labels, id)) return;
  const wasOpen = dialog.open;
  if (!wasOpen) opener = trigger instanceof HTMLElement ? trigger : document.activeElement;
  stop = id;
  labPage = 'board';
  photoIndex = -1;
  holdingsExpanded = false;
  dialog.dataset.stop = id;
  dialog.querySelector('#stop-title').textContent = labels[id];
  for (const station of dialog.querySelectorAll('[data-visit]')) {
    if (station.dataset.visit === id) station.setAttribute('aria-current', 'location');
    else station.removeAttribute('aria-current');
  }
  if (!wasOpen) dialog.showModal();
  render();
  dialog.querySelector('.ex-close').focus({ preventScroll: true });
  document.dispatchEvent(new CustomEvent('stop:open', { detail: { id } }));
}

export function closeStop() {
  if (dialog.open) dialog.close();
}

dialog.addEventListener('close', () => {
  // A new stop can be opened before this queued close event arrives.
  if (dialog.open) return;
  const id = stop;
  stop = null;
  disconnectPlot();
  body.replaceChildren();
  if (opener?.isConnected && !opener.disabled) {
    const closedMenu = opener.closest('details:not([open])');
    (closedMenu?.querySelector('summary') || opener).focus({ preventScroll: true });
  }
  opener = null;
  document.dispatchEvent(new CustomEvent('stop:close', { detail: { id } }));
});

function stepPhoto(offset, focusAction) {
  photoIndex = (photoIndex + offset + photographs.length) % photographs.length;
  render('[data-action="' + focusAction + '"]');
}

dialog.addEventListener('click', event => {
  event.stopPropagation();
  const button = event.target.closest('button');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'close') return closeStop();
  if (button.dataset.visit) {
    if (button.dataset.visit !== stop) {
      openStop(button.dataset.visit);
      button.focus({ preventScroll: true });
    }
    return;
  }
  if (action === 'zoom') {
    const viewport = body.querySelector('.ex-viewport');
    const enlarged = button.getAttribute('aria-pressed') === 'false';
    button.setAttribute('aria-pressed', String(enlarged));
    button.textContent = enlarged ? 'Zoom out' : 'Zoom in';
    viewport.classList.toggle('ex-enlarged', enlarged);
    if (enlarged) {
      viewport.tabIndex = 0;
      viewport.setAttribute('role', 'region');
      viewport.setAttribute('aria-label', 'Enlarged image, scroll to pan');
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
    } else {
      viewport.removeAttribute('tabindex');
      viewport.removeAttribute('role');
      viewport.removeAttribute('aria-label');
    }
    return;
  }
  if (button.dataset.lab) {
    labPage = button.dataset.lab;
    render('.ex-tabs [data-lab="' + labPage + '"]');
    return;
  }
  if (button.hasAttribute('data-photo')) {
    photoIndex = Number(button.dataset.photo);
    return render('[data-action="contact-sheet"]');
  }
  if (action === 'contact-sheet') {
    const previous = photoIndex;
    photoIndex = -1;
    return render('[data-photo="' + previous + '"]');
  }
  if (action === 'next' || action === 'previous') return stepPhoto(action === 'next' ? 1 : -1, action);
  if (action === 'holdings-full' || action === 'holdings-back') {
    holdingsExpanded = action === 'holdings-full';
    return render(holdingsExpanded ? '[data-action="holdings-back"]' : '[data-action="holdings-full"]');
  }
  if (action === 'board-full' || action === 'board-back') {
    labPage = action === 'board-full' ? 'full' : 'board';
    render(action === 'board-full' ? '[data-action="board-back"]' : '[data-action="board-full"]');
  }
  if (action === 'paper-full' || action === 'paper-back') {
    labPage = action === 'paper-full' ? 'paper-full' : 'paper';
    render(action === 'paper-full' ? '[data-action="paper-back"]' : '[data-action="paper-full"]');
  }
});

dialog.addEventListener('keydown', event => {
  if (stop !== 'pier' || photoIndex < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.target.closest('.ex-viewport.ex-enlarged')) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    event.stopPropagation();
    const next = event.key === 'ArrowRight';
    stepPhoto(next ? 1 : -1, next ? 'next' : 'previous');
  }
});

document.addEventListener('click', event => {
  const link = event.target.closest('[data-open-stop]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (!Object.hasOwn(labels, link.dataset.openStop)) return;
  event.preventDefault();
  openStop(link.dataset.openStop, link);
});
