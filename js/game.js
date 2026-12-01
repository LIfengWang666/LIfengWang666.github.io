import { createDrive } from './physics.js';
import { closeStop, openStop } from './stops.js?v=coastal-signs-6';

const canvas = document.getElementById('world');
const shell = document.body;
const titleScreen = document.querySelector('[data-title-screen]');
const music = document.getElementById('coast-music');
const musicSwitch = document.querySelector('.music-switch');
const musicState = musicSwitch.querySelector('[data-music-state]');
const gameSurfaces = document.querySelectorAll('.scene, .hud-top, .console, .bottom-keys, .touch, .skip');
const stopDialog = document.getElementById('stop-dialog');
const driveButton = document.querySelector('[data-action="drive"]');
const resetButton = document.querySelector('[data-action="reset"]');
const overviewButton = document.querySelector('[data-action="overview"]');
const interactButton = document.querySelector('[data-action="interact"]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const keys = new Map([
  ['ArrowUp', 'forward'], ['KeyW', 'forward'],
  ['ArrowDown', 'reverse'], ['KeyS', 'reverse'],
  ['ArrowLeft', 'left'], ['KeyA', 'left'],
  ['ArrowRight', 'right'], ['KeyD', 'right'],
  ['Space', 'brake'],
]);
const driveKeys = new Set();
const touches = new Map();
const stationNames = {
  lab: 'Radar lab',
  pier: 'Travel pier',
  investing: 'Trading studio',
};
const parkedHints = {
  lab: 'Follow the coast road to the travel pier.',
  pier: 'View the travel photos here, then drive across the bridge to the trading studio.',
  investing: 'Open the studio to explore the trading platform and personal holdings.',
};
let drive;
let world;
let mode = 'loading';
let animation = 0;
let previousTime = 0;
let elapsedTime = 0;
let lastDraw = 0;
let entered = false;
let openingKey = null;
let musicEnabled = true;
let resumeMusicOnReturn = false;
try {
  musicEnabled = localStorage.getItem('coastal-drive-music') !== 'off';
} catch { /* Storage may be disabled. The preference still works for this visit. */ }

function showMusicState() {
  const playing = !music.paused && !music.error;
  musicSwitch.setAttribute('aria-pressed', String(playing));
  musicSwitch.title = playing ? 'Pause Route 201' : 'Play Route 201';
  musicState.textContent = playing ? 'Music on' : 'Music off';
}

function playMusic() {
  if (music.error) music.load();
  music.play().catch(showMusicState);
}

for (const event of ['playing', 'pause', 'error']) music.addEventListener(event, showMusicState);
musicSwitch.addEventListener('click', () => {
  musicEnabled = music.paused || Boolean(music.error);
  try {
    localStorage.setItem('coastal-drive-music', musicEnabled ? 'on' : 'off');
  } catch { /* Playback is independent of storage availability. */ }
  if (musicEnabled) playMusic();
  else music.pause();
});

const outputs = {};
for (const field of ['location', 'speed', 'status', 'progress']) {
  outputs[field] = [...document.querySelectorAll('[data-game="' + field + '"]')];
}

function writeAll(nodes, value) {
  for (const node of nodes) {
    if (node.textContent !== value) node.textContent = value;
  }
}

function paint() {
  if (!drive) return;
  const { station, next, parked, progress } = drive.location();
  shell.dataset.station = station || 'road';
  shell.dataset.parked = String(parked);
  const name = stationNames[station] || 'Coast road';
  writeAll(outputs.location, name);
  writeAll(outputs.speed, String(Math.round(Math.abs(drive.car.speed) * 3.6)));
  let status = 'Follow the road to the ' + stationNames[next].toLowerCase() + '.';
  if (mode === 'overview') status = 'Follow the coast road from the lab via the travel pier to the trading studio.';
  else if (mode === 'fallback') status = 'Choose a stop from the itinerary to explore.';
  else if (parked) status = parkedHints[station];
  else if (station === 'pier') status = 'Brake to view the travel photos, or keep driving.';
  else if (station === 'investing') status = 'Brake to park at the trading studio.';
  else if (station === 'lab') status = 'Brake to visit the lab, or follow the road toward the pier.';
  writeAll(outputs.status, status);

  for (const meter of outputs.progress) {
    if (meter instanceof HTMLProgressElement) meter.value = progress * meter.max;
    else if (meter.getAttribute('role') === 'progressbar') {
      const max = Number(meter.getAttribute('aria-valuemax') || 100);
      meter.setAttribute('aria-valuenow', String(Math.round(progress * max)));
    }
  }
  if (interactButton) {
    interactButton.hidden = mode !== 'driving' || !station;
    interactButton.disabled = !parked || mode !== 'driving';
    const label = interactButton.querySelector('[data-interact-label]') || interactButton;
    const action = station ? 'Open ' + stationNames[station].toLowerCase() : 'Explore stop';
    if (label.textContent !== action) label.textContent = action;
  }
}

function clearInput() {
  driveKeys.clear();
  touches.clear();
  for (const control of document.querySelectorAll('[data-drive][data-pressed]')) {
    delete control.dataset.pressed;
  }
}

function setMode(next) {
  mode = next;
  shell.dataset.mode = mode;
  if (driveButton) {
    driveButton.hidden = mode !== 'overview';
    driveButton.disabled = document.documentElement.dataset.worldReady !== 'true';
  }
  if (resetButton) resetButton.hidden = mode !== 'driving';
  if (overviewButton) overviewButton.hidden = mode !== 'driving';
  paint();
}

function render() {
  if (!world || mode === 'fallback') return;
  world.render(drive.car, elapsedTime, { overview: mode === 'overview', reducedMotion: reducedMotion.matches });
}

function enterDrive(focus = true) {
  if (!entered || !drive || !world || mode === 'fallback' || stopDialog.open) return;
  if (mode !== 'driving') {
    if (document.documentElement.dataset.worldReady !== 'true') return;
    setMode('driving');
    render();
  }
  if (focus) canvas.focus({ preventScroll: true });
}

function overview() {
  if (!entered || !drive || document.documentElement.dataset.worldReady !== 'true') return;
  clearInput();
  drive.stop();
  setMode('overview');
  render();
  driveButton?.focus({ preventScroll: true });
}

function interact(trigger) {
  if (mode !== 'driving' || stopDialog.open || !drive) return;
  const place = drive.location();
  if (!place.parked) return;
  clearInput();
  drive.stop();
  paint();
  openStop(place.station, trigger);
}

function activeControls() {
  const input = { forward: false, reverse: false, left: false, right: false, brake: false };
  for (const code of driveKeys) input[keys.get(code)] = true;
  for (const action of touches.values()) input[action] = true;
  return input;
}

function recoverAtLab() {
  if (!drive || mode === 'fallback' || stopDialog.open) return;
  drive.reset();
  clearInput();
  paint();
  render();
  if (mode === 'driving') canvas.focus({ preventScroll: true });
}

function pause() {
  clearInput();
  drive?.stop();
  paint();
}

function frame(now) {
  animation = 0;
  if (document.hidden || mode === 'fallback') return;
  // Software rendering may take several tenths of a second per frame. Split
  // that interval into small physics steps so the drive keeps its usual pace.
  const dt = previousTime ? Math.min((now - previousTime) / 1000, 0.25) : 0;
  previousTime = now;
  if (!stopDialog.open) {
    if (!reducedMotion.matches) elapsedTime += dt;
    const driving = mode === 'driving' && (driveKeys.size > 0 || touches.size > 0 || drive.car.speed !== 0);
    if (driving && dt > 0) {
      const input = activeControls();
      // Bound each physics integration step on lower frame-rate devices.
      const count = Math.ceil(dt / (1 / 60));
      for (let i = 0; i < count; i += 1) drive.step(input, dt / count);
      paint();
    }
    if (driving || (!reducedMotion.matches && now - lastDraw >= 40)) {
      render();
      lastDraw = now;
    }
  }
  animation = requestAnimationFrame(frame);
}

function resumeFrames() {
  if (!world || animation || document.hidden || mode === 'fallback') return;
  previousTime = 0;
  animation = requestAnimationFrame(frame);
}

function showFallback(error) {
  console.warn('The interactive scene could not be displayed.', error);
  cancelAnimationFrame(animation);
  animation = 0;
  clearInput();
  if (canvas) canvas.hidden = true;
  document.documentElement.dataset.worldReady = 'false';
  setMode('fallback');
  writeAll(outputs.status, 'Choose a stop from the itinerary to explore.');
  if (document.activeElement === document.body || document.activeElement === canvas) {
    document.querySelector('.route-menu > summary')?.focus({preventScroll:true});
  }
}

function startExperience(userInitiated = true) {
  if (entered) return;
  entered = true;
  shell.dataset.entered = 'true';
  if (userInitiated && musicEnabled) playMusic();
  for (const surface of gameSurfaces) surface.inert = false;
  if (titleScreen) titleScreen.hidden = true;
  initialise();
}

// Consume the opener, including repeats. Holding W to enter must not launch the car.
document.addEventListener('keydown', event => {
  if (entered) {
    if (openingKey !== null && event.code === openingKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing ||
      ['Shift','Control','Alt','Meta','CapsLock','NumLock','ScrollLock','F5','F11','F12'].includes(event.key)) return;
  openingKey = event.code;
  event.preventDefault();
  event.stopImmediatePropagation();
  startExperience();
}, true);

document.addEventListener('click', event => {
  if (entered || !titleScreen?.contains(event.target)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  startExperience();
}, true);

document.addEventListener('click', event => {
  for (const menu of document.querySelectorAll('details[open]')) {
    if (!menu.contains(event.target)) menu.open = false;
  }
  const button = event.target.closest?.('[data-action]');
  if (!button) return;
  if (button.dataset.action === 'drive') enterDrive();
  if (button.dataset.action === 'interact') interact(button);
  if (button.dataset.action === 'reset' || button.dataset.action === 'overview') {
    const menu = button.closest('details');
    if (menu) menu.open = false;
    if (button.dataset.action === 'overview') overview();
    else recoverAtLab();
  }
});

for (const menu of document.querySelectorAll('details')) {
  menu.addEventListener('toggle', () => { if (menu.open) pause(); });
}

document.addEventListener('keydown', event => {
  if (!entered || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.isContentEditable || event.target.closest?.('select, textarea, input:not([type="range"])')) return;
  if (stopDialog.open) {
    if (event.code === 'KeyE' && !event.repeat) {
      event.preventDefault();
      closeStop();
    }
    return;
  }
  if (event.target.closest?.('dialog, input')) return;
  const menu = document.querySelector('details[open]');
  if (menu) {
    if (event.code === 'Escape') {
      event.preventDefault();
      menu.open = false;
      menu.querySelector('summary')?.focus({ preventScroll: true });
    }
    return;
  }
  if (mode === 'fallback' || mode === 'loading') return;
  if (!event.repeat && (event.code === 'KeyM' || event.code === 'Escape')) {
    event.preventDefault();
    if (mode === 'driving') overview();
    else enterDrive();
    return;
  }
  if (keys.has(event.code)) {
    if (event.code === 'Space' && event.target.closest?.('button, a[href], summary')) return;
    if (mode === 'overview' && (keys.get(event.code) === 'forward' || keys.get(event.code) === 'reverse')) enterDrive();
    if (mode !== 'driving') return;
    event.preventDefault();
    driveKeys.add(event.code);
    return;
  }
  if (event.repeat || mode !== 'driving') return;
  if (['KeyE','Digit1','Numpad1'].includes(event.code) || (event.code === 'Enter' && !event.target.closest?.('button, a[href], summary'))) {
    event.preventDefault();
    interact(canvas);
  } else if (event.code === 'KeyR') {
    event.preventDefault();
    recoverAtLab();
  }
});
document.addEventListener('keyup', event => {
  driveKeys.delete(event.code);
  if (event.code === openingKey) openingKey = null;
});

for (const button of document.querySelectorAll('[data-drive]')) {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || stopDialog.open) return;
    enterDrive(false);
    if (mode !== 'driving') return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, button.dataset.drive);
    button.dataset.pressed = 'true';
  });
  const release = event => {
    touches.delete(event.pointerId);
    if (![...touches.values()].includes(button.dataset.drive)) delete button.dataset.pressed;
  };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('contextmenu', event => event.preventDefault());
}

document.addEventListener('stop:open', pause);
document.addEventListener('stop:close', () => {
  previousTime = 0;
  render();
});
document.addEventListener('portfolio:drive', () => enterDrive());
document.addEventListener('portfolio:overview', overview);
window.addEventListener('blur', () => { openingKey = null; pause(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resumeMusicOnReturn = !music.paused;
    music.pause();
    pause();
    cancelAnimationFrame(animation);
    animation = 0;
  } else {
    resumeFrames();
    if (resumeMusicOnReturn && musicEnabled) playMusic();
    resumeMusicOnReturn = false;
  }
});
window.addEventListener('resize', render);
reducedMotion.addEventListener('change', render);

async function initialise() {
  const openMap = new URLSearchParams(location.search).get('view') === 'map';
  if (openMap) shell.dataset.startView = 'map';
  document.documentElement.dataset.worldReady = 'loading';
  setMode('loading');
  try {
    const { createWorld, ROAD, ROAD_HALF_WIDTH, SPAWN, LAB, DOCK, INVEST } = await import('./world.js?v=coastal-exhibits-5');
    drive = createDrive(ROAD, ROAD_HALF_WIDTH, SPAWN, LAB, DOCK, INVEST);
    canvas.hidden = false;
    canvas.tabIndex = 0;
    world = createWorld(canvas);
    canvas.addEventListener('webglcontextlost', () => showFallback('WebGL context lost'));
    await world.ready;
    if (mode === 'fallback') return;
    document.documentElement.dataset.worldReady = 'true';
    setMode(openMap ? 'overview' : 'driving');
    render();
    if (document.activeElement === document.body && !stopDialog.open) canvas.focus({preventScroll:true});
    resumeFrames();
  } catch (error) {
    showFallback(error);
  }
}
// A shared map link still opens the route overview directly. The normal URL always opens on the title.
if (new URLSearchParams(location.search).get('view') === 'map') {
  startExperience(false);
} else {
  for (const surface of gameSurfaces) surface.inert = true;
}
