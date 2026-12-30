// The photo or PDF of each wallet document, in this browser's IndexedDB. It never leaves the device and isn't
// encrypted: fine for a prototype with test files, not for real documents (NOTAS_API_BACKEND.txt).
import type { WalletDoc } from "./types";
import { newId } from "./ids";

type Scan = NonNullable<WalletDoc["scan"]>;
const STORE = "scans";
/** One per account, like the simulated database (store/world.ts). */
let dbName = "rovai-scans";
export const openScans = (name: string) => {
  dbName = name;
};
const MAX_SIDE = 2000;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error ?? req.error);
    });
  } finally {
    db.close();
  }
}

/** Redraws the photo at a sensible size. The new file has no camera data, so no location either. */
async function redraw(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.85));
}

/** Rejects when the browser can't keep it (no space, private mode, an image it can't open). */
export async function saveScan(file: Blob, name: string): Promise<Scan> {
  const kind = file.type === "application/pdf" || /\.pdf$/i.test(name) ? "pdf" : "image";
  const blob = kind === "pdf" ? new Blob([file], { type: "application/pdf" }) : await redraw(file);
  const id = newId("scan");
  await run("readwrite", (s) => s.put(blob, id));
  return { id, kind, name };
}

export const loadScan = (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id));
export const deleteScan = (id: string) => run("readwrite", (s) => s.delete(id)).catch(() => undefined);
/** With the documents gone (scenario loaded, data reset), so are their scans. */
export const clearScans = () => run("readwrite", (s) => s.clear()).catch(() => undefined);
