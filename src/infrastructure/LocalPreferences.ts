import type { Preferences } from '../application/ports/Preferences';

const PREFIX = 'carnet.';

export const localPreferences = (storage: Storage = localStorage): Preferences => ({
  userSeed() {
    let seed = storage.getItem(`${PREFIX}seed`);
    if (seed === null) {
      seed = crypto.randomUUID();
      storage.setItem(`${PREFIX}seed`, seed);
    }
    return seed;
  },
  isDone: (flag) => storage.getItem(`${PREFIX}${flag}`) === '1',
  markDone: (flag) => storage.setItem(`${PREFIX}${flag}`, '1'),
  reset: (flag) => storage.removeItem(`${PREFIX}${flag}`),
  value: (key) => storage.getItem(`${PREFIX}${key}`),
  setValue: (key, value) => storage.setItem(`${PREFIX}${key}`, value),
});
