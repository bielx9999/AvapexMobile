import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Camera, Download, Eye, Filter, ListChecks, LoaderCircle, MapPin, Plus, Printer, RotateCcw, Save, Search, Star, X } from 'lucide-react';
import { adminWriteRepository } from '../../shared/data/firestoreCollections';
import { auth } from '../../../core/firebase/firebaseConfig';
import type { AppUser, SecurityInspection, Vehicle } from '../../shared/domain/models';
import { EmptyState, MetricCard } from '../../shared/presentation/ui';
import { loadInspectionSections } from '../data/inspectionChecklistConfig';
import { ChecklistManagerPage } from './ChecklistManagerPage';

const inspectionLocations = ['MRS Horto BH', 'MRS Lafaiete - km 460', 'Matriz Grupo seday', 'Gerdau OB', 'Jeceaba/P1-07'];

export function SecurityInspectionsPage({ inspections, loading, users, vehicles }: { inspections: SecurityInspection[]; loading: boolean; users: AppUser[]; vehicles: Vehicle[] }) {
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showTopics, setShowTopics] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedInspection, setSelectedInspection] = useState<SecurityInspection | null>(null);
  const rows = useMemo(() => { const query = search.trim().toLowerCase(); return inspections.filter((item) => { const date = item.createdAt ? toDateInput(item.createdAt) : ''; return (!startDate || date >= startDate) && (!endDate || date <= endDate) && (!query || `${item.inspectorName} ${item.driverName} ${item.vehiclePlate} ${item.vehicleFleet} ${item.inspectionLocation}`.toLowerCase().includes(query)); }); }, [inspections, search, startDate, endDate]);
  function exportCsv() { const header = ['Data', 'Responsavel', 'Motorista', 'Placa', 'Frota', 'Nota', 'Fotos', 'Localizacao']; const lines = rows.map((item) => [formatDate(item.createdAt), item.inspectorName, item.driverName, item.vehiclePlate, item.vehicleFleet, item.score.toFixed(1), String(item.photoUrls.length), item.location?.display ?? ''].map((value) => csv(String(value))).join(';')); const blob = new Blob([[header.join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'inspecoes-seguranca.csv'; link.click(); URL.revokeObjectURL(url); }
  return (
    <div className="space-y-3 sm:space-y-5">
      <section className="ui-card overflow-hidden">
        <div className="space-y-3 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav aria-label="Navegacao de inspecoes" className="flex min-w-0 flex-1 gap-1">
              <button className={`flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium sm:flex-none sm:px-3 ${!showTopics ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'}`} onClick={() => setShowTopics(false)} type="button"><Eye className="shrink-0" size={16} /><span className="sm:hidden">Inspecoes</span><span className="hidden sm:inline">Inspecoes de seguranca</span></button>
              <button className={`flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium sm:flex-none sm:px-3 ${showTopics ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'}`} onClick={() => setShowTopics(true)} type="button"><ListChecks className="shrink-0" size={16} /><span className="sm:hidden">Topicos</span><span className="hidden sm:inline">Gerenciar topicos</span></button>
            </nav>
            {!showTopics ? <button className="ui-button h-10 shrink-0 gap-2 bg-avapex-yellow px-3 text-sm font-semibold text-avapex-black" onClick={() => setShowForm(true)} type="button"><Plus size={16} /><span className="sm:hidden">Nova</span><span className="hidden sm:inline">Nova inspecao</span></button> : null}
          </div>
          {showTopics ? (
            <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-3">
              <button className="ui-button h-10 gap-2 border border-zinc-200 bg-white px-3 text-sm text-zinc-700" onClick={() => window.dispatchEvent(new Event('avapex:reset-checklist'))} type="button"><RotateCcw size={16} />Restaurar padrao</button>
              <button className="ui-button h-10 gap-2 bg-avapex-yellow px-3 text-sm font-semibold text-avapex-black" onClick={() => window.dispatchEvent(new Event('avapex:save-checklist'))} type="button"><Save size={16} />Salvar modelo</button>
              <button className="ui-button h-10 gap-2 border border-zinc-200 bg-white px-3 text-sm text-zinc-700" onClick={() => window.dispatchEvent(new Event('avapex:new-checklist-category'))} type="button"><Plus size={16} />Nova categoria</button>
            </div>
          ) : (
            <div className="space-y-2 border-t border-zinc-100 pt-3">
              <div className="flex min-w-0 gap-2">
                <label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-3 text-zinc-400" size={16} /><input aria-label="Buscar inspecao" className="ui-input h-10 w-full pl-9 pr-3 text-sm" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar motorista, placa ou local" value={search} /></label>
                <button aria-expanded={showFilters} className={`ui-button h-10 shrink-0 gap-2 border px-3 text-sm ${showFilters || startDate || endDate ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-white text-zinc-700'}`} onClick={() => setShowFilters((value) => !value)} type="button"><Filter size={16} /><span className="hidden sm:inline">Filtros</span>{startDate || endDate ? <span className="h-2 w-2 rounded-full bg-avapex-yellow" /> : null}</button>
                <button aria-label="Exportar inspecoes" className="ui-icon-button h-10 w-10 shrink-0 border-zinc-200" onClick={exportCsv} title="Exportar inspecoes" type="button"><Download size={16} /></button>
                <button aria-label="Imprimir inspecoes" className="ui-icon-button hidden h-10 w-10 shrink-0 border-zinc-200 sm:inline-flex" onClick={() => window.print()} title="Imprimir inspecoes" type="button"><Printer size={16} /></button>
              </div>
              {showFilters ? <div className="grid grid-cols-2 gap-2 border-t border-zinc-100 pt-3 sm:flex sm:items-end">
                <label className="min-w-0 text-xs font-medium text-zinc-600">De<input aria-label="Data inicial" className="ui-input mt-1 h-10 w-full min-w-0 px-2 text-sm" onChange={(event) => setStartDate(event.target.value)} type="date" value={startDate} /></label>
                <label className="min-w-0 text-xs font-medium text-zinc-600">Ate<input aria-label="Data final" className="ui-input mt-1 h-10 w-full min-w-0 px-2 text-sm" onChange={(event) => setEndDate(event.target.value)} type="date" value={endDate} /></label>
                <button className="ui-button col-span-2 h-10 border border-zinc-200 bg-white px-3 text-sm text-zinc-700" onClick={() => { setStartDate(''); setEndDate(''); setSearch(''); }} type="button">Limpar filtros</button>
              </div> : null}
            </div>
          )}
        </div>
      </section>
      {showTopics ? <ChecklistManagerPage hideHeaderActions /> : <>
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          <div className="rounded-md border border-zinc-200 bg-white px-3 py-2"><p className="text-xs text-zinc-500">Inspecoes</p><p className="text-lg font-semibold text-zinc-950">{rows.length}</p></div>
          <div className="rounded-md border border-zinc-200 bg-white px-3 py-2"><p className="text-xs text-zinc-500">Nota media</p><p className="flex items-center gap-1 text-lg font-semibold text-zinc-950"><Star className="fill-avapex-yellow text-yellow-500" size={15} />{rows.length ? (rows.reduce((sum, item) => sum + item.score, 0) / rows.length).toFixed(1) : '0.0'}</p></div>
        </div>
        <div className="hidden gap-3 sm:grid sm:grid-cols-2 xl:grid-cols-4"><MetricCard icon={<Search size={18} />} label="Inspecoes encontradas" value={rows.length} tone="info" /><MetricCard icon={<Star size={18} />} label="Media das notas" value={rows.length ? (rows.reduce((sum, item) => sum + item.score, 0) / rows.length).toFixed(1) : '0.0'} tone="accent" /><MetricCard icon={<Camera size={18} />} label="Fotos anexadas" value={rows.reduce((sum, item) => sum + item.photoUrls.length, 0)} tone="neutral" /><MetricCard icon={<MapPin size={18} />} label="Com localizacao" value={rows.filter((item) => item.location).length} tone="success" /></div>
        <section className="ui-card overflow-hidden">
          <div className="border-b border-zinc-100 px-4 py-3"><h2 className="text-sm font-semibold text-zinc-950">Inspecoes registradas</h2></div>
          {loading ? <div className="p-6 text-sm text-zinc-500">Carregando inspecoes...</div> : !rows.length ? <EmptyState title="Nenhuma inspecao encontrada" description="Nenhum registro para os filtros selecionados." /> : <>
            <div className="divide-y divide-zinc-100 sm:hidden">{rows.map((item) => <button className="block w-full px-4 py-3 text-left hover:bg-zinc-50" key={item.id} onClick={() => setSelectedInspection(item)} type="button">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="break-words text-sm font-semibold text-zinc-950">{item.driverName || 'Motorista nao informado'}</p><p className="mt-1 text-xs text-zinc-500">{item.vehiclePlate || '-'}{item.vehicleFleet ? ` · ${item.vehicleFleet}` : ''}</p></div><span className="shrink-0 text-xs text-zinc-500">{formatDate(item.createdAt)}</span></div>
              <div className="mt-3 flex items-center justify-between gap-2"><span className="min-w-0 truncate text-xs text-zinc-500">{item.inspectionLocation || 'Local nao informado'}</span><span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-zinc-700"><Star className="fill-avapex-yellow text-yellow-500" size={14} />{item.score.toFixed(1)} <Eye className="ml-2 text-zinc-400" size={16} /></span></div>
            </button>)}</div>
            <div className="hidden overflow-x-auto sm:block"><table className="ui-table min-w-[980px]"><thead><tr><th>Data</th><th>Responsavel</th><th>Motorista</th><th>Veiculo / frota</th><th>Nota</th><th>Evidencias</th><th>Localizacao</th><th>Acoes</th></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td>{formatDate(item.createdAt)}</td><td className="font-semibold">{item.inspectorName}</td><td>{item.driverName}</td><td>{item.vehiclePlate}<span className="ml-2 text-xs text-zinc-500">{item.vehicleFleet}</span></td><td><span className="font-semibold">{item.score.toFixed(1)}</span> / 5</td><td>{item.photoUrls.length ? `${item.photoUrls.length} foto(s)` : 'Sem fotos'}</td><td>{item.location?.display ? <a className="text-zinc-800 underline" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(item.location.display))}`} rel="noreferrer" target="_blank">Ver mapa</a> : 'Nao informado'}</td><td><button aria-label={`Visualizar inspecao de ${item.driverName}`} className="ui-icon-button h-9 w-9 border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50" onClick={() => setSelectedInspection(item)} title="Visualizar inspecao" type="button"><Eye size={16} /></button></td></tr>)}</tbody></table></div>
          </>}
        </section>
        {showForm ? <SecurityInspectionForm users={users} vehicles={vehicles} onClose={() => setShowForm(false)} /> : null}
        {selectedInspection ? <InspectionDetailModal inspection={selectedInspection} onClose={() => setSelectedInspection(null)} /> : null}
      </>}
    </div>
  );
}
function InspectionDetailModal({ inspection, onClose }: { inspection: SecurityInspection; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 sm:px-4 sm:py-6"><section className="print-inspection flex h-full max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:rounded-lg"><header className="flex shrink-0 items-start justify-between gap-3 border-b border-zinc-200 px-4 py-4 sm:px-5"><div><h2 className="text-lg font-semibold">Inspecao de seguranca</h2><p className="mt-1 text-sm text-zinc-500">{formatDate(inspection.createdAt)} · {inspection.inspectionLocation}</p></div><div className="flex gap-2"><button className="ui-button h-10 gap-2 border border-zinc-200 bg-white px-3 text-sm text-zinc-700" onClick={() => window.print()} type="button"><Printer size={16} />Imprimir PDF</button><button aria-label="Fechar visualizacao" className="ui-icon-button h-10 w-10 border-zinc-200" onClick={onClose} type="button"><X size={18} /></button></div></header><div className="min-h-0 overflow-y-auto p-4 sm:p-5"><div className="grid gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2"><div><span className="text-xs text-zinc-500">Responsavel</span><p className="font-medium">{inspection.inspectorName}</p></div><div><span className="text-xs text-zinc-500">Motorista</span><p className="font-medium">{inspection.driverName}</p></div><div><span className="text-xs text-zinc-500">Veiculo / frota</span><p className="font-medium">{inspection.vehiclePlate} · {inspection.vehicleFleet}</p></div><div><span className="text-xs text-zinc-500">Nota geral</span><p className="font-medium">{inspection.score.toFixed(1)} / 5</p></div></div><div className="mt-5 space-y-4">{Object.entries(inspection.items).map(([item, value]) => <div className="flex items-center justify-between gap-3 border-b border-zinc-100 py-2 text-sm" key={item}><span>{item}</span><span className={`ui-pill ${value && typeof value === 'object' && 'answer' in value && value.answer === 'OK' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{value && typeof value === 'object' && 'answer' in value ? String(value.answer) : '-'}</span></div>)}</div><div className="mt-5 grid gap-4 sm:grid-cols-2"><div><h3 className="text-sm font-semibold">Pontos positivos</h3><p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">{inspection.positivePoints || 'Nao informado'}</p></div><div><h3 className="text-sm font-semibold">Pontos a melhorar</h3><p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">{inspection.improvementPoints || 'Nao informado'}</p></div></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><div><h3 className="text-sm font-semibold">Local da inspeção</h3><p className="mt-1 text-sm text-zinc-700">{inspection.inspectionLocation}</p>{inspection.location ? <p className="mt-1 text-xs text-zinc-500">GPS: {String(inspection.location.display ?? 'Confirmado')}</p> : null}</div><div><h3 className="text-sm font-semibold">Evidencias</h3><p className="mt-1 text-sm text-zinc-700">{inspection.photoUrls.length ? `${inspection.photoUrls.length} foto(s) anexada(s)` : 'Sem fotos anexadas'} · Assinatura registrada</p></div></div>{inspection.photoUrls.length ? <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{inspection.photoUrls.map((url) => <img alt="Evidencia da inspeção" className="aspect-video w-full rounded-md border border-zinc-200 object-cover" key={url} src={url} />)}</div> : null}</div><footer className="flex shrink-0 justify-end border-t border-zinc-200 p-4"><button className="ui-button h-11 border border-zinc-200 bg-white px-4 text-sm" onClick={onClose} type="button">Fechar</button></footer></section></div>;
}

function formatDate(value: Date | null) { return value ? new Intl.DateTimeFormat('pt-BR').format(value) : '-'; }
function toDateInput(value: Date) { const year = value.getFullYear(); const month = String(value.getMonth() + 1).padStart(2, '0'); const day = String(value.getDate()).padStart(2, '0'); return `${year}-${month}-${day}`; }
function csv(value: string) { return `"${value.replaceAll('"', '""')}"`; }

function SecurityInspectionForm({ users, vehicles, onClose }: { users: AppUser[]; vehicles: Vehicle[]; onClose: () => void }) {
  const currentUser = users.find((user) => user.uid === auth.currentUser?.uid);
  const drivers = users.filter((user) => user.role === 'driver' && user.status === 'active');
  const inspectionSections = loadInspectionSections();
  const [driverId, setDriverId] = useState(''); const [vehicleId, setVehicleId] = useState(''); const [inspectionLocation, setInspectionLocation] = useState(''); const [score, setScore] = useState(0); const [positivePoints, setPositivePoints] = useState(''); const [improvementPoints, setImprovementPoints] = useState(''); const [answers, setAnswers] = useState<Record<string, boolean | null>>({}); const [files, setFiles] = useState<File[]>([]); const [signaturePoints, setSignaturePoints] = useState<Array<{ x: number; y: number }>>([]); const [location, setLocation] = useState<{ latitude: number; longitude: number; display: string }>(); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  function locate() { navigator.geolocation.getCurrentPosition((position) => setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude, display: `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}` }), () => setError('Nao foi possivel obter a localizacao do navegador.')); }
  async function submit() { const required = Object.values(inspectionSections).flat(); if (!driverId || !vehicleId || !inspectionLocation || !currentUser || required.some((item) => answers[item] === undefined || answers[item] === null) || signaturePoints.length < 2) { setError('Preencha local, motorista, veiculo, todos os itens e assinatura.'); return; } setSaving(true); setError(''); const driver = drivers.find((item) => item.uid === driverId)!; const vehicle = vehicles.find((item) => item.id === vehicleId)!; try { await adminWriteRepository.saveSecurityInspection({ inspectorId: currentUser.uid, inspectorName: currentUser.name, driverId, driverName: driver.name, vehicleId, vehiclePlate: vehicle.plate, vehicleFleet: vehicle.model, inspectionLocation, items: Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, { answer: value ? 'OK' : 'NC' }])), positivePoints, improvementPoints, score, signaturePoints, location, photoFiles: files }); onClose(); } catch (submitError) { setError(submitError instanceof Error ? submitError.message : 'Erro ao salvar inspecao.'); } finally { setSaving(false); } }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 sm:px-4 sm:py-6">
      <section className="flex h-[100dvh] max-h-[100dvh] w-full max-w-4xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[94vh] sm:rounded-lg">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-zinc-200 px-4 py-4 sm:px-5">
          <div><h2 className="text-lg font-semibold">Nova inspecao de seguranca</h2></div>
          <button aria-label="Fechar inspecao" className="ui-icon-button h-11 w-11 shrink-0 border-zinc-200" onClick={onClose} type="button"><X size={18} /></button>
        </header>

        <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
          <section className="grid gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2">
            <FieldLabel label="Responsavel pela inspecao"><input className="ui-input h-11 w-full px-3" readOnly value={currentUser?.name ?? 'Usuario atual'} /></FieldLabel>
            <FieldLabel label="Motorista *"><select className="ui-input h-11 w-full px-3" onChange={(event) => setDriverId(event.target.value)} value={driverId}><option value="">Selecione o motorista</option>{drivers.map((driver) => <option key={driver.uid} value={driver.uid}>{driver.name}</option>)}</select></FieldLabel>
            <FieldLabel label="Veiculo / frota *"><select className="ui-input h-11 w-full px-3" onChange={(event) => setVehicleId(event.target.value)} value={vehicleId}><option value="">Selecione o veiculo</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.plate} - {vehicle.model}</option>)}</select></FieldLabel>
            <FieldLabel label="Local da inspeção *"><select className="ui-input h-11 w-full px-3" onChange={(event) => setInspectionLocation(event.target.value)} value={inspectionLocation}><option value="">Selecione o local</option>{inspectionLocations.map((item) => <option key={item} value={item}>{item}</option>)}</select></FieldLabel>
          </section>

          <div className="mt-6 space-y-6">
            {Object.entries(inspectionSections).map(([section, items]) => (
              <section className="border-t border-zinc-200 pt-4" key={section}>
                <h3 className="mb-3 text-base font-semibold text-zinc-950">{section}</h3>
                <div className="space-y-2">
                  {items.map((item) => (
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-zinc-200 p-3" key={item}>
                      <span className="text-sm leading-5 text-zinc-800">{item}</span>
                      <div className="flex gap-1.5" role="group" aria-label={`Resultado: ${item}`}>
                        <AnswerButton active={answers[item] === true} label="OK" onClick={() => setAnswers((current) => ({ ...current, [item]: true }))} tone="ok" />
                        <AnswerButton active={answers[item] === false} label="NC" onClick={() => setAnswers((current) => ({ ...current, [item]: false }))} tone="nc" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <section className="mt-6 grid gap-4 border-t border-zinc-200 pt-5 sm:grid-cols-2">
            <FieldLabel label="Pontos positivos"><textarea className="ui-input min-h-28 w-full p-3" placeholder="Registre o que foi encontrado de positivo" onChange={(event) => setPositivePoints(event.target.value)} value={positivePoints} /></FieldLabel>
            <FieldLabel label="Pontos a melhorar"><textarea className="ui-input min-h-28 w-full p-3" placeholder="Descreva as correcoes necessarias" onChange={(event) => setImprovementPoints(event.target.value)} value={improvementPoints} /></FieldLabel>
          </section>

          <section className="mt-6 border-t border-zinc-200 pt-5">
            <div className="flex items-center justify-between gap-3"><label className="text-sm font-semibold">Nota geral</label><span className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold text-zinc-900">{score.toFixed(1)} / 5</span></div>
            <div aria-label="Escolha a nota da inspeção" className="mt-3 flex w-full items-center justify-center gap-2" role="radiogroup">
              {Array.from({ length: 5 }, (_, index) => {
                const rating = index + 1;
                const selected = score >= rating;
                return <button aria-label={`${rating} estrela${rating > 1 ? 's' : ''}`} aria-pressed={selected} className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900" key={rating} onClick={() => setScore(rating)} type="button"><Star className={selected ? 'fill-avapex-yellow text-yellow-500' : 'text-zinc-300'} size={34} strokeWidth={1.7} /></button>;
              })}
            </div>
            <div className="mt-1 flex justify-between text-xs text-zinc-500"><span>0 - Critico</span><span>5 - Excelente</span></div>
          </section>

          <section className="mt-6 grid gap-3 border-t border-zinc-200 pt-5 sm:grid-cols-2">
            <button className="ui-button min-h-12 justify-start gap-3 border border-zinc-200 bg-white px-4 text-left text-sm text-zinc-800 hover:bg-zinc-50" onClick={locate} type="button"><MapPin className="shrink-0" size={19} /><span><strong className="block">Confirmar local</strong><span className="text-xs text-zinc-500">{location ? location.display : 'Usar a localizacao deste dispositivo'}</span></span></button>
            <label className="ui-button min-h-12 cursor-pointer justify-start gap-3 border border-zinc-200 bg-white px-4 text-left text-sm text-zinc-800 hover:bg-zinc-50"><Camera className="shrink-0" size={19} /><span><strong className="block">Anexar fotos</strong><span className="text-xs text-zinc-500">{files.length ? `${files.length} foto(s) selecionada(s)` : 'Registrar nao conformidades'}</span></span><input accept="image/*" className="hidden" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} type="file" /></label>
          </section>

          <section className="mt-6 border-t border-zinc-200 pt-5"><p className="mb-2 text-sm font-semibold">Assinatura do motorista *</p><SignaturePad onChange={setSignaturePoints} /></section>
          {error ? <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{error}</p> : null}
        </div>

        <footer className="flex shrink-0 justify-end gap-2 border-t border-zinc-200 bg-white px-4 py-3 sm:px-5 sm:py-4"><button className="ui-button h-11 border border-zinc-200 bg-white px-4 text-sm" onClick={onClose} type="button">Cancelar</button><button className="ui-button h-11 min-w-0 flex-1 gap-2 bg-avapex-yellow px-4 text-sm font-semibold text-avapex-black sm:flex-none" disabled={saving} onClick={() => void submit()} type="button">{saving ? <LoaderCircle className="animate-spin" size={16} /> : <Plus size={16} />}Salvar inspecao</button></footer>
      </section>
    </div>
  );
}

function FieldLabel({ label, children }: { label: string; children: ReactNode }) { return <label className="block"><span className="mb-2 block text-sm font-medium text-zinc-700">{label}</span>{children}</label>; }
function AnswerButton({ active, label, onClick, tone }: { active: boolean; label: string; onClick: () => void; tone: 'ok' | 'nc' }) { return <button aria-pressed={active} className={`h-11 min-w-12 rounded-md border px-3 text-xs font-bold transition-colors ${active ? tone === 'ok' ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-red-600 bg-red-600 text-white' : 'border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50'}`} onClick={onClick} type="button">{label}</button>; }

function SignaturePad({ onChange }: { onChange: (points: Array<{ x: number; y: number }>) => void }) { const canvasRef = useRef<HTMLCanvasElement>(null); const [points, setPoints] = useState<Array<{ x: number; y: number }>>([]); function draw(event: PointerEvent<HTMLCanvasElement>) { const canvas = canvasRef.current; if (!canvas) return; const rect = canvas.getBoundingClientRect(); const point = { x: event.clientX - rect.left, y: event.clientY - rect.top }; setPoints((current) => { const next = [...current, point]; onChange(next); return next; }); const context = canvas.getContext('2d'); if (context) { context.strokeStyle = '#18181b'; context.lineWidth = 2; context.lineCap = 'round'; const previous = points.at(-1); if (previous) { context.beginPath(); context.moveTo(previous.x, previous.y); context.lineTo(point.x, point.y); context.stroke(); } } } function clear() { const canvas = canvasRef.current; canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height); setPoints([]); onChange([]); } return <div><canvas className="h-40 w-full touch-none rounded-lg border border-zinc-300 bg-white" height={160} onPointerDown={draw} onPointerMove={(event) => event.buttons === 1 && draw(event)} ref={canvasRef} width={900} /><button className="mt-1 text-xs font-semibold text-zinc-600 underline" onClick={clear} type="button">Limpar assinatura</button></div>; }
