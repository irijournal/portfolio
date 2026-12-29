// Remembers the board on this device, in IndexedDB.
const open = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open('board', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('board');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function ask(mode, question) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const work = db.transaction('board', mode);
      const request = question(work.objectStore('board'));
      work.oncomplete = () => resolve(request.result);
      work.onerror = work.onabort = () => reject(work.error);
    });
  } finally {
    db.close();
  }
}

export const load = () => ask('readonly', (shelf) => shelf.get('mine'));
export const save = (value) => ask('readwrite', (shelf) => shelf.put(value, 'mine'));
export const forget = () => ask('readwrite', (shelf) => shelf.delete('mine'));
