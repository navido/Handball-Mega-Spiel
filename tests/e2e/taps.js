// The game ignores taps for a moment after a new screen (ui.ready). A child waits before the next tap, and so do the tests.
//
// On the world map they also wait until the camera has come down. Before that some markers stand below the screen, so the ui is higher than the screen. Playwright then
// scrolls it to the button, which no finger can do. The markers come up, the ui jumps back while the finger is down, and the tap lands beside the button. That was the
// reason for most tests that failed now and then on GitHub: "Expected: match, Received: world". tests/e2e/taps.spec.js shows it.
export function waitBeforeTaps(page) {
  const proto = Object.getPrototypeOf(page.locator('body'));
  if (proto.waits) return;
  const { tap } = proto;
  proto.waits = true;
  proto.tap = async function (...args) {
    await this.waitFor();
    await this.page().waitForFunction(() => !window.__game || window.__game.ready);
    await this.page().waitForFunction(mapStands);
    return tap.apply(this, args);
  };
}
// Runs in the page, once per frame. A test can stop the time of the game: then the map stands still although markers are below the screen.
function mapStands() {
  const ui = document.querySelector('.hms'), map = ui?.querySelector('[data-screen=world]');
  if (!map || map.hidden || (ui.scrollHeight <= ui.clientHeight && ui.scrollWidth <= ui.clientWidth)) return true;
  const size = `${ui.scrollWidth} ${ui.scrollHeight}`, now = performance.now(), seen = window.__mapSeen;
  if (seen?.size !== size) { window.__mapSeen = { size, since: now, frames: 0 }; return false; }
  return ++seen.frames > 20 && now - seen.since > 1000;
}
