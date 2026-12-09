import tabelas from './portaria-22-2026.json';

export type Tabela = 'A' | 'B' | 'C' | 'D';
export const eixosTabela = [2, 3, 4, 5, 6, 7, 9];
export const cargas = tabelas.A.map((item) => item.label);

export function calcularFrete(input: { tabela: Tabela; carga: number; eixos: number; distancia: number; retorno: number; frete: number }) {
  const linha = tabelas[input.tabela][input.carga];
  if (!linha || !Number.isInteger(input.eixos) || input.eixos < 2 || input.eixos > 9 || !Number.isFinite(input.distancia) || input.distancia <= 0 || !Number.isFinite(input.retorno) || input.retorno < 0 || !Number.isFinite(input.frete) || input.frete < 0) throw new Error('Informe dados validos para o calculo.');
  const eixoReferencia = eixosTabela.includes(input.eixos) ? input.eixos : 7;
  const index = eixosTabela.indexOf(eixoReferencia);
  const ccd = linha.ccd[index];
  const cc = linha.cc[index];
  if (ccd == null || cc == null) throw new Error('A portaria nao informa coeficientes para esta carga e quantidade de eixos nesta tabela.');
  const ida = input.distancia * ccd + cc;
  const retorno = 0.92 * input.retorno * ccd;
  const minimo = ida + retorno;
  return { ccd, cc, ida, retorno, minimo, diferenca: input.frete - minimo, percentual: (input.frete - minimo) / minimo * 100, eixoReferencia };
}
