import type { CDPSession, Locator } from '@playwright/test';

interface Contact { x: number; y: number; id: number }

async function touch(session: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', points: Contact[]) {
  await session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
}

export async function drag(session: CDPSession, start: {x: number; y: number}, delta: {x: number; y: number}, steps = 12) {
  await touch(session, 'touchStart', [{...start, id: 0}]);
  for (let step = 1; step <= steps; step++) {
    await touch(session, 'touchMove', [{
      x: start.x + delta.x * step / steps, y: start.y + delta.y * step / steps, id: 0,
    }]);
  }
  await touch(session, 'touchEnd', []);
}

export async function hold(session: CDPSession, locator: Locator, duration = 630) {
  const box = (await locator.boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await touch(session, 'touchStart', [{ x, y, id: 0 }]);
  await new Promise(resolve => setTimeout(resolve, duration));
  await touch(session, 'touchEnd', []);
}

export async function pinch(session: CDPSession, locator: Locator, expanding: boolean) {
  const stage = (await locator.boundingBox())!;
  const center = stage.x + stage.width / 2, y = stage.y + stage.height / 2;
  const initial = stage.width * (expanding ? .12 : .32);
  const target = stage.width * (expanding ? .32 : .12);
  const points = (distance: number) => [{ x: center - distance, y, id: 0 }, { x: center + distance, y, id: 1 }];
  await touch(session, 'touchStart', points(initial));
  for (let step = 1; step <= 9; step++) await touch(session, 'touchMove', points(initial + (target - initial) * step / 9));
  await touch(session, 'touchEnd', []);
}
