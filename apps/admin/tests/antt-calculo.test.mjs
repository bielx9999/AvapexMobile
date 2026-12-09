import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({ entryPoints: ['src/features/antt/data/calculo.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
const { calcularFrete } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

test('calcula ida, retorno e diferenca para carga geral com 6 eixos', () => {
  const result = calcularFrete({ tabela: 'A', carga: 4, eixos: 6, distancia: 100, retorno: 100, frete: 2000 });
  assert.equal(result.ccd, 7.5347);
  assert.equal(result.cc, 671.93);
  assert.ok(Math.abs(result.minimo - (100 * 7.5347 + 671.93 + 0.92 * 100 * 7.5347)) < 1e-8);
  assert.ok(Math.abs(result.diferenca - (2000 - result.minimo)) < 1e-8);
});

test('usa 7 eixos para veiculo de 8 eixos e impede combinacoes sem coeficiente', () => {
  assert.equal(calcularFrete({ tabela: 'C', carga: 4, eixos: 8, distancia: 100, retorno: 0, frete: 0 }).eixoReferencia, 7);
  assert.throws(() => calcularFrete({ tabela: 'A', carga: 3, eixos: 2, distancia: 100, retorno: 0, frete: 0 }), /nao informa coeficientes/);
});

test('utiliza os coeficientes das tabelas B e D para unidade de tracao', () => {
  assert.equal(calcularFrete({ tabela: 'B', carga: 0, eixos: 4, distancia: 100, retorno: 0, frete: 0 }).ccd, 5.3538);
  assert.equal(calcularFrete({ tabela: 'D', carga: 0, eixos: 4, distancia: 100, retorno: 0, frete: 0 }).ccd, 4.6343);
});
