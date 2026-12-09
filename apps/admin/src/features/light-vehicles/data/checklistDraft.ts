import type { LightVehicleWeeklyChecklist } from '../../shared/domain/models';

export type ChecklistDraft = {
  vehicleId: string;
  checkedAt: string;
  km: string;
  items: LightVehicleWeeklyChecklist['items'];
  observations: string;
  photos: File[];
  nonconformities?: Record<string, { description: string; photo: File | null }>;
};

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('avapex-checklist-drafts', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readChecklistDraft(uid: string): Promise<ChecklistDraft | null> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('drafts', 'readonly');
    const request = tx.objectStore('drafts').get(uid);
    request.onsuccess = () => resolve((request.result as ChecklistDraft | undefined) ?? null);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export async function writeChecklistDraft(uid: string, draft: ChecklistDraft | null): Promise<void> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('drafts', 'readwrite');
    if (draft) tx.objectStore('drafts').put(draft, uid);
    else tx.objectStore('drafts').delete(uid);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}
