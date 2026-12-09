import { useState, type ReactNode } from 'react';
import { ArrowLeft, Camera, ChevronRight, ListChecks, LogOut, Palette, UserRound } from 'lucide-react';
import type { AdminPage } from './AdminShell';

type FontSize = 'normal' | 'large' | 'larger';
type FontFamily = 'inter' | 'arial';
type Props = {
  name: string; initials: string; photoUrl: string; photoPreview: string; email: string; loginCount: number;
  draftName: string; draftInitials: string; draftFontSize: FontSize; draftFontFamily: FontFamily;
  setDraftName: (value: string) => void; setDraftInitials: (value: string) => void;
  setDraftFontSize: (value: FontSize) => void; setDraftFontFamily: (value: FontFamily) => void;
  sections: Array<{ label: string; items: Array<{ key: AdminPage; label: string }> }>;
  hiddenPages: string[]; saving: boolean; error: string; saved: boolean;
  onPhotoSelect: (file: File | null) => void; onTogglePage: (page: AdminPage) => void; onSave: (section: 'account' | 'appearance') => void; onLogout: () => void; onAdvancedSettings: () => void;
};

export function ProfileSettingsPage(props: Props) {
  const [view, setView] = useState<'home' | 'account' | 'appearance' | 'menu'>('home');
  const titles = { home: 'Configurações', account: 'Perfil', appearance: 'Aparência', menu: 'Menu visível' };
  return <div className="mx-auto max-w-2xl">
    <div className="mb-6 flex items-center gap-3 border-b border-zinc-200 pb-4">
      {view !== 'home' ? <button aria-label="Voltar às configurações" className="ui-icon-button h-10 w-10 border-zinc-200 bg-white" onClick={() => setView('home')} type="button"><ArrowLeft size={18} /></button> : null}
      <h2 className="text-lg font-semibold text-zinc-950">{titles[view]}</h2>
    </div>
    {props.error ? <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">{props.error}</p> : null}
    {props.saved && view !== 'home' ? <p className="mb-4 text-sm text-emerald-700" role="status">Alterações salvas.</p> : null}
    {view === 'home' ? <>
      <div className="flex items-center gap-4 border-b border-zinc-200 pb-6">
        <Avatar initials={props.initials} url={props.photoUrl} />
        <div className="min-w-0"><p className="truncate text-base font-semibold text-zinc-950">{props.name}</p><p className="break-all text-sm text-zinc-500">{props.email}</p></div>
      </div>
      <div className="divide-y divide-zinc-100">
        <SettingsRow icon={<UserRound size={19} />} label="Perfil" detail="Nome, foto e iniciais" onClick={() => setView('account')} />
        <SettingsRow icon={<Palette size={19} />} label="Aparência" detail="Fonte e tamanho" onClick={() => setView('appearance')} />
        <SettingsRow icon={<ListChecks size={19} />} label="Menu visível" detail="Páginas exibidas no menu" onClick={() => setView('menu')} />
        <SettingsRow icon={<Palette size={19} />} label="Aparência avançada" detail="Mais fontes e tamanhos" onClick={props.onAdvancedSettings} />
      </div>
      <div className="border-t border-zinc-200 py-4"><p className="text-sm text-zinc-700">Acessos ao painel <strong className="ml-2">{props.loginCount}</strong></p><p className="mt-1 text-xs text-zinc-500">Contagem iniciada com a atualização do perfil.</p></div>
      <button className="ui-button h-11 gap-3 px-0 text-sm font-medium text-red-700 hover:text-red-800" onClick={props.onLogout} type="button"><LogOut size={19} />Sair da conta</button>
    </> : null}
    {view === 'account' ? <div className="space-y-5"><div className="flex flex-wrap items-center gap-4 border-b border-zinc-200 pb-5"><Avatar initials={props.draftInitials || props.initials} url={props.photoPreview || props.photoUrl} /><div><label className="ui-button h-10 cursor-pointer gap-2 border border-zinc-200 bg-white px-3 text-sm font-medium"><Camera size={16} />Escolher foto<input accept="image/jpeg,image/png,image/webp" aria-label="Escolher foto de perfil" className="sr-only" onChange={(event) => { props.onPhotoSelect(event.target.files?.[0] ?? null); event.currentTarget.value = ''; }} type="file" /></label><p className="mt-1 break-all text-xs text-zinc-500">{props.email}</p></div></div><label className="block text-sm font-medium text-zinc-700">Nome<input className="ui-input mt-2 block h-11 w-full px-3" maxLength={80} onChange={(event) => props.setDraftName(event.target.value)} placeholder={props.name} value={props.draftName} /></label><label className="block max-w-40 text-sm font-medium text-zinc-700">Iniciais<input className="ui-input mt-2 block h-11 w-full px-3 uppercase" maxLength={3} onChange={(event) => props.setDraftInitials(event.target.value.toUpperCase())} placeholder={props.initials} value={props.draftInitials} /></label><SaveButton saving={props.saving} onClick={() => props.onSave('account')} /></div> : null}
    {view === 'appearance' ? <div className="space-y-5"><label className="block text-sm font-medium text-zinc-700">Fonte<select className="ui-input mt-2 block h-11 w-full px-3" value={props.draftFontFamily} onChange={(event) => props.setDraftFontFamily(event.target.value as FontFamily)}><option value="inter">Inter</option><option value="arial">Arial</option></select></label><fieldset><legend className="mb-2 text-sm font-medium text-zinc-700">Tamanho da fonte</legend><div className="grid grid-cols-3 gap-2">{([['normal', 'Normal'], ['large', 'Grande'], ['larger', 'Maior']] as const).map(([value, label]) => <button aria-pressed={props.draftFontSize === value} className={`h-11 rounded-md border text-sm font-medium ${props.draftFontSize === value ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-white text-zinc-700'}`} key={value} onClick={() => props.setDraftFontSize(value)} type="button">{label}</button>)}</div></fieldset><SaveButton saving={props.saving} onClick={() => props.onSave('appearance')} /></div> : null}
    {view === 'menu' ? <div className="space-y-5">{props.sections.map((section) => <fieldset key={section.label}><legend className="mb-2 text-xs font-semibold uppercase text-zinc-500">{section.label}</legend><div className="divide-y divide-zinc-100">{section.items.map((item) => <label className="flex min-h-11 items-center justify-between gap-3 text-sm text-zinc-800" key={item.key}><span>{item.label}</span><input className="h-4 w-4 accent-zinc-900" checked={!props.hiddenPages.includes(item.key)} disabled={props.saving} onChange={() => props.onTogglePage(item.key)} type="checkbox" /></label>)}</div></fieldset>)}</div> : null}
  </div>;
}

function SettingsRow({ icon, label, detail, onClick }: { icon: ReactNode; label: string; detail: string; onClick: () => void }) {
  return <button className="flex min-h-16 w-full items-center gap-4 py-3 text-left hover:bg-zinc-50" onClick={onClick} type="button"><span className="text-zinc-500">{icon}</span><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-zinc-900">{label}</span><span className="block text-xs text-zinc-500">{detail}</span></span><ChevronRight className="text-zinc-400" size={18} /></button>;
}
function SaveButton({ saving, onClick }: { saving: boolean; onClick: () => void }) { return <button className="ui-button h-11 bg-avapex-yellow px-5 text-sm font-semibold disabled:opacity-50" disabled={saving} onClick={onClick} type="button">{saving ? 'Salvando...' : 'Salvar alterações'}</button>; }
function Avatar({ initials, url }: { initials: string; url: string }) { return <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-avapex-yellow text-lg font-semibold text-avapex-black">{initials}{url ? <img alt="Foto de perfil" className="absolute inset-0 h-full w-full object-cover" key={url} src={url} onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : null}</span>; }
