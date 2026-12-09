import { useEffect, useMemo, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, runTransaction } from 'firebase/firestore';
import { Bell, CheckCheck, TriangleAlert, X } from 'lucide-react';
import { firestore } from '../../core/firebase/firebaseConfig';
import type { AdminPage } from '../dashboard/presentation/AdminShell';
import type { AppUser } from '../shared/domain/models';
import { notificationFromRecord, type NotificationEvent, type NotificationSource } from './notificationEvents';

const sources: Array<{ key: NotificationSource; path: string; date: string }> = [
  { key: 'driver-checklists', path: 'checklists', date: 'createdAt' },
  { key: 'light-checklists', path: 'lightVehicleWeeklyChecklists', date: 'createdAt' },
  { key: 'equipment-inspections', path: 'equipmentInspections', date: 'createdAt' },
  { key: 'receipts', path: 'deliveryReceipts', date: 'createdAt' },
  { key: 'incidents', path: 'incidents', date: 'createdAt' },
  { key: 'trip-responses', path: 'trips', date: 'driverRespondedAt' },
  { key: 'trip-proofs', path: 'trips', date: 'proofSubmittedAt' },
  { key: 'route-alerts', path: 'routeEvents', date: 'occurredAt' },
];
const retentionMs = 30 * 24 * 60 * 60 * 1000;

export function NotificationCenter({ uid, users, onNavigate }: { uid: string; users: AppUser[]; onNavigate: (page: AdminPage) => void }) {
  const [open, setOpen] = useState(false);
  const [eventsBySource, setEventsBySource] = useState<Partial<Record<NotificationSource, NotificationEvent[]>>>({});
  const [sourceErrors, setSourceErrors] = useState<NotificationSource[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [readError, setReadError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEventsBySource({}); setSourceErrors([]); setReadIds([]);
    const stops = sources.map(({ key, path, date }) => onSnapshot(query(collection(firestore, path), orderBy(date, 'desc'), limit(50)), (snapshot) => {
      const events = snapshot.docs.map((item) => notificationFromRecord(key, item.id, item.data())).filter((item): item is NotificationEvent => item !== null);
      setEventsBySource((current) => ({ ...current, [key]: events }));
      setSourceErrors((current) => current.filter((item) => item !== key));
    }, () => setSourceErrors((current) => current.includes(key) ? current : [...current, key])));
    stops.push(onSnapshot(doc(firestore, 'users', uid), (snapshot) => {
      const value: unknown = snapshot.data()?.adminNotificationReadIds;
      setReadIds(Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);
    }, () => setReadError('Não foi possível carregar as notificações lidas.')));
    return () => stops.forEach((stop) => stop());
  }, [uid]);

  const events = useMemo(() => Object.values(eventsBySource).flat().filter((item) => item.timestamp >= Date.now() - retentionMs).sort((a, b) => b.timestamp - a.timestamp).slice(0, 100), [eventsBySource]);
  const unread = events.filter((item) => !readIds.includes(item.id));
  const driverNames = useMemo(() => new Map(users.map((user) => [user.uid, user.name])), [users]);

  async function markRead(ids: string[]) {
    if (!ids.length) return true;
    setSaving(true); setReadError('');
    try {
      const userRef = doc(firestore, 'users', uid);
      await runTransaction(firestore, async (transaction) => {
        const snapshot = await transaction.get(userRef);
        if (!snapshot.exists()) throw new Error('Perfil não encontrado.');
        const value: unknown = snapshot.data()?.adminNotificationReadIds;
        const existing = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
        transaction.update(userRef, { adminNotificationReadIds: [...new Set([...existing, ...ids])].slice(-1000) });
      });
      return true;
    } catch {
      setReadError('Não foi possível marcar as notificações como lidas.');
      return false;
    } finally { setSaving(false); }
  }

  return <div className="relative">
    <button aria-label={`Notificações${unread.length ? `, ${unread.length} não lidas` : ''}`} aria-expanded={open} className="ui-icon-button relative h-9 w-9 border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50" onClick={() => setOpen((value) => !value)} title="Notificações" type="button"><Bell size={17} />{unread.length ? <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread.length > 99 ? '99+' : unread.length}</span> : null}</button>
    {open ? <><button aria-label="Fechar notificações" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} type="button" /><section aria-label="Central de notificações" className="fixed inset-x-3 top-16 z-50 flex max-h-[min(75dvh,680px)] flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[400px]">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3"><div><h2 className="font-semibold text-zinc-950">Notificações</h2><p className="text-xs text-zinc-500">{unread.length} não lidas · últimos 30 dias</p></div><div className="flex items-center gap-1"><button aria-label="Marcar todas como lidas" className="ui-icon-button h-9 w-9 border-zinc-200 disabled:opacity-40" disabled={saving || !unread.length} onClick={() => void markRead(unread.map((item) => item.id))} title="Marcar todas como lidas" type="button"><CheckCheck size={17} /></button><button aria-label="Fechar notificações" className="ui-icon-button h-9 w-9 border-zinc-200" onClick={() => setOpen(false)} type="button"><X size={17} /></button></div></header>
      {sourceErrors.length || readError ? <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700" role="alert">{readError || 'Algumas fontes não puderam ser carregadas. As notificações podem estar incompletas.'}</p> : null}
      <div className="min-h-0 overflow-y-auto">{events.length ? <ul className="divide-y divide-zinc-100">{events.map((item) => { const isUnread = !readIds.includes(item.id); return <li key={item.id} className={isUnread ? 'bg-amber-50/60' : 'bg-white'}><div className="flex gap-3 px-4 py-3"><span className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.alert ? 'bg-red-100 text-red-700' : 'bg-zinc-100 text-zinc-600'}`}>{item.alert ? <TriangleAlert size={16} /> : <Bell size={15} />}</span><div className="min-w-0 flex-1"><p className="flex items-center gap-2 text-sm font-semibold text-zinc-950">{item.title}{isUnread ? <span aria-label="Não lida" className="h-2 w-2 shrink-0 rounded-full bg-amber-500" /> : null}</p>{item.driverId && driverNames.get(item.driverId) ? <p className="mt-1 text-xs font-medium text-zinc-500">{driverNames.get(item.driverId)}</p> : null}<p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-600">{item.description}</p><time className="mt-1 block text-xs text-zinc-500" dateTime={new Date(item.timestamp).toISOString()}>{new Date(item.timestamp).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time><div className="mt-2 flex flex-wrap gap-3">{isUnread ? <button className="min-h-8 text-xs font-semibold text-zinc-700 underline" disabled={saving} onClick={() => void markRead([item.id])} type="button">Marcar como lida</button> : null}{item.page ? <button className="min-h-8 text-xs font-semibold text-zinc-700 underline" onClick={() => { if (isUnread) void markRead([item.id]); setOpen(false); onNavigate(item.page!); }} type="button">Abrir página</button> : null}</div></div></div></li>; })}</ul> : <p className="px-4 py-8 text-center text-sm text-zinc-500">Nenhuma notificação recente.</p>}</div>
    </section></> : null}
  </div>;
}
