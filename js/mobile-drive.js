const touchGuide = document.querySelector('.touch-guide');
const brakePrompt = document.querySelector('.brake-prompt');
const driveTip = document.querySelector('[data-drive-tip]');
const gas = document.querySelector('[data-drive="forward"]');

// CSS chooses the appropriate guide for the device. Keep the first-use hint
// until the visitor actually uses the accelerator, including after a map visit.
if (touchGuide) touchGuide.hidden = false;
if (brakePrompt) brakePrompt.hidden = false;
if (driveTip && gas) {
  driveTip.hidden = false;
  function dismissDriveTip(event) {
    if (event.button !== 0) return;
    driveTip.hidden = true;
    gas.removeEventListener('pointerdown', dismissDriveTip);
  }
  gas.addEventListener('pointerdown', dismissDriveTip);
}
