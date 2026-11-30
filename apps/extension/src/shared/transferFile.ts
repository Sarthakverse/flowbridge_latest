const DB_NAME = "flowbridge-transfer";
const STORE_NAME = "files";

function openTransferDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open transfer storage."));
  });
}

export async function stageTransferFile(id: string, file: File): Promise<void> {
  const db = await openTransferDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not stage file for transfer."));
      tx.onabort = () => reject(tx.error ?? new Error("Could not stage file for transfer."));
    });
  } finally {
    db.close();
  }
}

export async function takeTransferFile(id: string): Promise<Blob | null> {
  const db = await openTransferDb();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error("Could not read staged file."));
    });
  } finally {
    db.close();
  }
}

export async function clearTransferFile(id: string): Promise<void> {
  const db = await openTransferDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Could not clear staged file."));
      tx.onabort = () => reject(tx.error ?? new Error("Could not clear staged file."));
    });
  } finally {
    db.close();
  }
}
