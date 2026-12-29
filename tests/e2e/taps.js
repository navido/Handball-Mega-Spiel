// The game ignores taps for a moment after a new screen (ui.ready). A child waits before the next tap, and so do the tests.
export function waitBeforeTaps(page) {
  const proto = Object.getPrototypeOf(page.locator('body'));
  if (proto.waits) return;
  const { tap } = proto;
  proto.waits = true;
  proto.tap = async function (...args) {
    await this.waitFor();
    await this.page().waitForFunction(() => !window.__game || window.__game.ready);
    return tap.apply(this, args);
  };
}
