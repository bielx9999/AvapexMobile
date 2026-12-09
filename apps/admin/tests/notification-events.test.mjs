import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationFromRecord } from '../src/features/notifications/notificationEvents.ts';

const createdAt = new Date('2026-11-30T12:00:00Z');

test('categoriza checklists e apenas inspeções administrativas', () => {
  assert.equal(notificationFromRecord('driver-checklists', 'c1', { createdAt, hasCriticalFailure: true }).alert, true);
  assert.equal(notificationFromRecord('light-checklists', 'l1', { createdAt, vehiclePlate: 'ABC1234' }).page, 'light-vehicle-checklists');
  assert.equal(notificationFromRecord('equipment-inspections', 'e1', { createdAt, inspectionType: 'driver_checklist' }), null);
  assert.equal(notificationFromRecord('equipment-inspections', 'e2', { createdAt, inspectionType: 'admin_monthly', status: 'divergence' }).alert, true);
});

test('inclui comprovantes, ocorrências e recusas com seus dados', () => {
  assert.match(notificationFromRecord('receipts', 'r1', { createdAt, orderNumber: '42' }).description, /42/);
  const incident = notificationFromRecord('incidents', 'i1', { createdAt, driverId: 'driver', description: 'Pneu danificado' });
  assert.equal(incident.driverId, 'driver');
  assert.equal(incident.description, 'Pneu danificado');
  const rejection = notificationFromRecord('trip-responses', 't1', { driverRespondedAt: createdAt, driverResponse: 'rejected', driverRejection: { reasonLabel: 'Indisponível' } });
  assert.equal(rejection.alert, true);
  assert.match(rejection.description, /Indisponível/);
  assert.equal(notificationFromRecord('trip-responses', 't2', { driverRespondedAt: createdAt, driverResponse: 'pending' }), null);
});

test('restringe alertas de rota aos registros do motorista e exige data', () => {
  assert.equal(notificationFromRecord('route-alerts', 'a1', { occurredAt: createdAt, type: 'delivery_failed', source: 'admin' }), null);
  assert.equal(notificationFromRecord('route-alerts', 'a2', { occurredAt: createdAt, type: 'delivery_failed', source: 'driver' }).page, 'deliveries');
  assert.equal(notificationFromRecord('trip-proofs', 't1', {}), null);
  assert.notEqual(notificationFromRecord('trip-responses', 't3', { driverRespondedAt: createdAt, driverResponse: 'accepted' }).id, notificationFromRecord('trip-responses', 't3', { driverRespondedAt: new Date(createdAt.getTime() + 1000), driverResponse: 'rejected' }).id);
});
