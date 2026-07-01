const DB_NAME = 'CajaAppDB';
const DB_VERSION = 1;
const STORE = 'transactions';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        store.createIndex('fecha', 'fecha', { unique: false });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

async function addTransaction(tx) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const txReq = db.transaction(STORE, 'readwrite');
    const store = txReq.objectStore(STORE);
    store.add(tx);
    txReq.oncomplete = () => resolve();
    txReq.onerror = (e) => reject(e.target.error);
  });
}

async function deleteTransaction(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const txReq = db.transaction(STORE, 'readwrite');
    const store = txReq.objectStore(STORE);
    store.delete(id);
    txReq.oncomplete = () => resolve();
    txReq.onerror = (e) => reject(e.target.error);
  });
}

async function getAllTransactions() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const txReq = db.transaction(STORE, 'readonly');
    const store = txReq.objectStore(STORE);
    const all = store.getAll();
    all.onsuccess = () => resolve(all.result || []);
    all.onerror = (e) => reject(e.target.error);
  });
}

async function getTransactionsByMonth(year, month) {
  const all = await getAllTransactions();
  const start = new Date(year, month, 1).getTime();
  const end = new Date(year, month + 1, 1).getTime();
  return all.filter(t => t.fecha >= start && t.fecha < end)
            .sort((a, b) => a.fecha - b.fecha);
}
