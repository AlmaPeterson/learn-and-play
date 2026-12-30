// Saves the game for offline play and runs the update button.
const READY = '✓ Ready to play without internet';
const NOT_READY = 'Some files are not saved yet. Connect to Wi-Fi and open again.';
const ANSWER_WITHIN = 5000; // ms. A version from before this check never answers.
const NEWEST_SHOWS = 4000; // ms that "newest version" stays after a check

export function startOffline(status, button) {
  if (!('serviceWorker' in navigator)) return;
  const workers = navigator.serviceWorker;
  let updating = false;
  let backToReady = 0; // timer
  navigator.storage?.persist?.().catch(() => {}); // asks the browser not to delete the saved files

  // Reload once the new version has taken over, but only if someone asked for it.
  workers.addEventListener('controllerchange', () => { if (updating) location.reload(); });

  // Says "ready" only when every file is really there. Missing ones are downloaded again.
  let checks = 0;
  function check(registration) {
    const mine = ++checks;
    const show = (text) => { if (mine === checks && !updating) status.textContent = text; };
    const { port1, port2 } = new MessageChannel();
    const silent = setTimeout(() => show(NOT_READY), ANSWER_WITHIN);
    port1.onmessage = ({ data }) => {
      clearTimeout(silent);
      show(!data.missing ? READY : data.done ? NOT_READY : 'Saving missing files…');
    };
    registration.active.postMessage('check-files', [port2]);
  }

  const offer = () => {
    button.textContent = 'Update ready! Tap to update';
    button.classList.add('ready');
  };
  const finish = (text) => {
    updating = false;
    status.textContent = text;
    button.disabled = false;
  };
  const useNew = (worker) => worker.postMessage('use-new-version');

  const watch = (worker) => {
    let installed = false;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        installed = true;
        if (updating) useNew(worker);
        else if (workers.controller) offer();
      }
      // An old version also becomes redundant when it is replaced. That is not a failure.
      if (worker.state === 'redundant' && !installed && updating) {
        finish('The update did not finish. Check the Wi-Fi and try again.');
      }
    });
  };

  async function update(registration) {
    clearTimeout(backToReady);
    button.disabled = true;
    updating = true;
    status.textContent = 'Checking for updates…';
    if (registration.waiting) return useNew(registration.waiting);
    try {
      await registration.update();
    } catch {
      return finish('Could not check. Connect to Wi-Fi and try again.');
    }
    if (registration.waiting) return useNew(registration.waiting);
    if (registration.installing) status.textContent = 'Getting the new version…';
    else {
      finish('✓ You have the newest version');
      backToReady = setTimeout(() => check(registration), NEWEST_SHOWS);
    }
  }

  status.textContent = 'Getting ready for offline play…';
  // updateViaCache: 'none' stops an old saved copy from hiding a new version.
  workers.register('sw.js', { updateViaCache: 'none' }).then(async (registration) => {
    registration.addEventListener('updatefound', () => watch(registration.installing));
    if (registration.installing) watch(registration.installing);
    if (registration.waiting && workers.controller) offer();
    button.addEventListener('click', () => update(registration));
    await workers.ready;
    if (!updating) check(registration);
    window.addEventListener('online', () => { if (!updating) check(registration); });
    button.hidden = false;
  }).catch(() => {
    status.textContent = 'Not saved for offline yet. Connect to Wi-Fi and open again.';
  });
}
