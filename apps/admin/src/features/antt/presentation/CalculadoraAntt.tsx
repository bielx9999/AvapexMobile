import { useState, type FormEvent } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import { calcularFrete, cargas, type Tabela } from '../data/calculo';

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
type Result = ReturnType<typeof calcularFrete> & { tabela: Tabela; carga: string; eixos: number; distancia: number; kmRetorno: number; frete: number };

export function CalculadoraAntt() {
  const [carga, setCarga] = useState(''); const [eixos, setEixos] = useState('');
  const [distancia, setDistancia] = useState(''); const [frete, setFrete] = useState('');
  const [tracao, setTracao] = useState(false); const [alto, setAlto] = useState(false);
  const [retorno, setRetorno] = useState(false); const [kmRetorno, setKmRetorno] = useState('');
  const [result, setResult] = useState<Result | null>(null); const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setResult(null);
    if (carga === '' || eixos === '' || distancia === '' || frete === '' || (retorno && kmRetorno === '')) { setError('Preencha todos os campos obrigatorios.'); return; }
    const tabela: Tabela = alto ? (tracao ? 'D' : 'C') : (tracao ? 'B' : 'A');
    const input = { tabela, carga: Number(carga), eixos: Number(eixos), distancia: Number(distancia), retorno: retorno ? Number(kmRetorno) : 0, frete: Number(frete) };
    try { setResult({ ...calcularFrete(input), tabela, carga: cargas[input.carga], eixos: input.eixos, distancia: input.distancia, kmRetorno: input.retorno, frete: input.frete }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Nao foi possivel calcular.'); }
  }
  return <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
    <form className="ui-card space-y-5 p-4 sm:p-5" onChange={() => setResult(null)} onSubmit={submit}>
      <div className="flex items-center justify-between gap-2"><h2 className="text-base font-semibold">Dados do frete</h2><button aria-label="Limpar campos" className="ui-icon-button h-9 w-9" title="Limpar campos" onClick={() => { setCarga(''); setEixos(''); setDistancia(''); setFrete(''); setTracao(false); setAlto(false); setRetorno(false); setKmRetorno(''); setResult(null); setError(''); }} type="button"><RotateCcw size={16} /></button></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Tipo de carga<select className="ui-input mt-1.5 h-11 w-full px-3" required value={carga} onChange={(e) => setCarga(e.target.value)}><option value="">Selecione</option>{cargas.map((name, index) => <option value={index} key={name}>{name}</option>)}</select></label>
        <label className="text-sm font-medium">Eixos carregados<select className="ui-input mt-1.5 h-11 w-full px-3" required value={eixos} onChange={(e) => setEixos(e.target.value)}><option value="">Selecione</option>{[2,3,4,5,6,7,8,9].map((v) => <option key={v} value={v}>{v} eixos</option>)}</select></label>
        <label className="text-sm font-medium">Distancia de ida (km)<input className="ui-input mt-1.5 h-11 w-full px-3" type="number" min="0.01" step="0.01" required value={distancia} onChange={(e) => setDistancia(e.target.value)} /></label>
        <label className="text-sm font-medium">Seu frete (R$)<input className="ui-input mt-1.5 h-11 w-full px-3" type="number" min="0" step="0.01" required value={frete} onChange={(e) => setFrete(e.target.value)} /></label>
      </div>
      <fieldset><legend className="mb-2 text-sm font-semibold">Contratacao</legend><div className="grid grid-cols-2 gap-2"><button aria-pressed={!tracao} className={`h-auto min-h-11 rounded-md border px-2 text-sm ${!tracao ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-white'}`} onClick={() => { setTracao(false); setResult(null); }} type="button">Composicao veicular</button><button aria-pressed={tracao} className={`h-auto min-h-11 rounded-md border px-2 text-sm ${tracao ? 'border-zinc-900 bg-zinc-900 text-white' : 'border-zinc-200 bg-white'}`} onClick={() => { setTracao(true); setResult(null); }} type="button">Unidade de tracao</button></div></fieldset>
      <div className="space-y-3 border-t border-zinc-200 pt-4"><label className="flex items-center gap-3 text-sm"><input checked={alto} onChange={(e) => setAlto(e.target.checked)} type="checkbox" />Operacao de alto desempenho</label><label className="flex items-center gap-3 text-sm"><input checked={retorno} onChange={(e) => setRetorno(e.target.checked)} type="checkbox" />Retorno vazio obrigatorio</label>{retorno ? <label className="block text-sm font-medium">Distancia do retorno (km)<input className="ui-input mt-1.5 h-11 w-full px-3" type="number" min="0.01" step="0.01" required value={kmRetorno} onChange={(e) => setKmRetorno(e.target.value)} /></label> : null}</div>
      {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null}<button className="ui-button h-11 w-full gap-2 bg-avapex-yellow px-4 text-sm font-semibold text-avapex-black" type="submit"><Calculator size={17} />Calcular frete</button>
    </form>
    <section className="ui-card h-fit p-4 sm:p-5"><h2 className="text-base font-semibold">Resultado</h2>{result ? <div className="mt-4 space-y-4"><div className="border-b border-zinc-200 pb-4"><p className="text-sm text-zinc-500">Piso minimo calculado</p><p className="mt-1 text-2xl font-bold text-zinc-950">{money(result.minimo)}</p></div><dl className="space-y-2 text-sm"><div className="flex justify-between gap-3"><dt>Seu frete</dt><dd className="font-semibold">{money(result.frete)}</dd></div><div className="flex justify-between gap-3"><dt>Diferenca em relacao ao piso</dt><dd className={result.diferenca < 0 ? 'font-semibold text-red-700' : 'font-semibold text-emerald-700'}>{money(result.diferenca)} ({result.percentual.toFixed(2)}%)</dd></div><div className="flex justify-between gap-3"><dt>Ida</dt><dd>{money(result.ida)}</dd></div><div className="flex justify-between gap-3"><dt>Retorno vazio</dt><dd>{money(result.retorno)}</dd></div><div className="flex justify-between gap-3"><dt>Tabela / eixos de referencia</dt><dd>{result.tabela} / {result.eixoReferencia}</dd></div><div className="flex justify-between gap-3"><dt>CCD / CC</dt><dd>{result.ccd.toFixed(4)} / {money(result.cc)}</dd></div></dl>{result.eixoReferencia !== result.eixos ? <p className="text-sm text-amber-800">Para {result.eixos} eixos, foi utilizada a referencia inferior de {result.eixoReferencia} eixos.</p> : null}<p className="text-xs leading-5 text-zinc-500">A diferenca percentual e calculada sobre o piso; nao representa lucro. Pedagio e demais parcelas legalmente negociaveis devem ser avaliados separadamente.</p></div> : <p className="mt-4 text-sm text-zinc-500">Informe os dados para calcular.</p>}<div className="mt-5 border-t border-zinc-200 pt-3 text-xs leading-5 text-zinc-500">Portaria SUROC 22/2026 · publicada em 29/09/2026 · vigencia a partir de 30/09/2026. Confirme eventuais atualizacoes antes de contratar. <a className="font-medium underline" href="https://anttlegis.antt.gov.br/action/UrlPublicasAction.php?acao=abrirAtoPublico&num_ato=00000022&sgl_tipo=POR&sgl_orgao=SUROC/ANTT/MT&vlr_ano=2026&seq_ato=000&cod_modulo=623&cod_menu=9230" target="_blank" rel="noreferrer">Consultar portaria</a></div></section>
  </div>;
}
