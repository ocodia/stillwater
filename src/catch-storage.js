function openDatabase() {
 return new Promise((resolve, reject) => {
  const request = indexedDB.open('stillwater', 1);
  request.onupgradeneeded = () => {
   request.result.createObjectStore('catches', { keyPath: 'id', autoIncrement: true });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
 });
}

async function useCatchStore(mode, run) {
 const db = await openDatabase();
 try {
  return await new Promise((resolve, reject) => {
   const transaction = db.transaction('catches', mode);
   const request = run(transaction.objectStore('catches'));
   transaction.oncomplete = () => resolve(request.result);
   transaction.onabort = () => reject(transaction.error);
  });
 } finally {
  db.close();
 }
}

export function saveCatch(record) {
 return useCatchStore('readwrite', store => store.add(record));
}

export async function readCatches() {
 const records = await useCatchStore('readonly', store => store.getAll());
 return records.reverse();
}
