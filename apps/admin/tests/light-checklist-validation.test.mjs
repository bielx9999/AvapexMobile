import test from 'node:test';
import assert from 'node:assert/strict';
import { getIncompleteNonconformities, getMissingChecklistTopics } from '../src/features/light-vehicles/data/checklistValidation.ts';
import { loadLightVehicleChecklistTopics } from '../src/features/light-vehicles/data/lightVehicleChecklistConfig.ts';

const topics = [
  { id: 'brakes', label: 'Freios', category: 'A' },
  { id: 'lights', label: 'Luzes', category: 'B' },
  { id: 'tyres', label: 'Pneus', category: 'C' },
];

test('exige resposta valida para cada topico configurado', () => {
  assert.deepEqual(getMissingChecklistTopics(topics, { brakes: 'ok', lights: 'not_ok', tyres: 'na' }), []);
  assert.deepEqual(getMissingChecklistTopics(topics, { brakes: 'ok', lights: 'invalid', old: 'ok' }).map((item) => item.id), ['lights', 'tyres']);
});

test('cada item N exige descricao nao vazia e foto propria', () => {
  const marks = { brakes: 'not_ok', lights: 'not_ok', tyres: 'ok' };
  assert.deepEqual(getIncompleteNonconformities(topics, marks, { brakes: { description: 'Falha', photo: {} }, lights: { description: '  ', photo: {} } }).map((item) => item.id), ['lights']);
  assert.deepEqual(getIncompleteNonconformities(topics, marks, { brakes: { description: 'Falha', photo: null }, lights: { description: 'Quebrada', photo: {} } }).map((item) => item.id), ['brakes']);
});

test('remove o antigo topico de KM dos modelos ja salvos', () => {
  globalThis.window = { localStorage: { getItem: () => JSON.stringify([{ id: 'km_veiculo', label: 'KM do Veiculo', category: 'A' }, { id: 'freios', label: 'Freios', category: 'A' }]) } };
  assert.deepEqual(loadLightVehicleChecklistTopics().map((item) => item.id), ['freios']);
  delete globalThis.window;
});
