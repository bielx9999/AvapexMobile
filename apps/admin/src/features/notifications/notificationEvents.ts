export type NotificationSource = 'driver-checklists' | 'light-checklists' | 'equipment-inspections' | 'receipts' | 'incidents' | 'trip-responses' | 'trip-proofs' | 'route-alerts';
export type NotificationEvent = { id: string; title: string; description: string; timestamp: number; driverId?: string; page?: 'checklists' | 'light-vehicle-checklists' | 'equipment-checklists' | 'receipts' | 'scheduling' | 'deliveries'; alert: boolean };

function string(value: unknown): string { return typeof value === 'string' ? value.trim() : ''; }
function dateMillis(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof value.toDate === 'function') return (value.toDate() as Date).getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Date.parse(value);
  return NaN;
}

export function notificationFromRecord(source: NotificationSource, id: string, data: Record<string, unknown>): NotificationEvent | null {
  const field = source === 'trip-responses' ? 'driverRespondedAt' : source === 'trip-proofs' ? 'proofSubmittedAt' : source === 'route-alerts' ? 'occurredAt' : 'createdAt';
  const timestamp = dateMillis(data[field]);
  if (!Number.isFinite(timestamp)) return null;
  const vehicle = string(data.vehiclePlate) || string(data.vehicleFleet);
  const person = string(data.driverName) || string(data.responsibleName) || string(data.responsibleDriverName) || string(data.actorName);
  const context = [vehicle, person].filter(Boolean).join(' · ');
  const base = { id: `${source}:${id}:${timestamp}`, timestamp, alert: false };
  switch (source) {
    case 'driver-checklists': return { ...base, title: 'Checklist do motorista', description: context || 'Checklist enviado pelo motorista.', page: 'checklists', alert: data.hasCriticalFailure === true };
    case 'light-checklists': return { ...base, title: 'Checklist de veículo leve', description: context || 'Checklist semanal realizado.', page: 'light-vehicle-checklists', alert: data.status === 'attention' };
    case 'equipment-inspections': return data.inspectionType === 'admin_monthly' ? { ...base, title: 'Inspeção de equipamentos', description: context || 'Inspeção realizada.', page: 'equipment-checklists', alert: data.status === 'divergence' } : null;
    case 'receipts': return { ...base, title: 'Comprovante enviado', description: [string(data.orderNumber) ? `Pedido ${string(data.orderNumber)}` : '', context].filter(Boolean).join(' · ') || 'Comprovante enviado pelo motorista.', page: 'receipts' };
    case 'incidents': return { ...base, title: 'Ocorrência do motorista', description: string(data.description) || 'Nova ocorrência registrada.', driverId: string(data.driverId), alert: true };
    case 'trip-responses': {
      if (data.driverResponse !== 'accepted' && data.driverResponse !== 'rejected') return null;
      const rejection = data.driverRejection && typeof data.driverRejection === 'object' ? data.driverRejection as Record<string, unknown> : {};
      const rejected = data.driverResponse === 'rejected';
      return { ...base, title: rejected ? 'Viagem recusada' : 'Viagem aceita', description: [context, rejected ? string(rejection.reasonLabel) : ''].filter(Boolean).join(' · ') || 'Resposta do motorista registrada.', page: 'scheduling', alert: rejected };
    }
    case 'trip-proofs': return { ...base, title: 'Comprovante de viagem enviado', description: context || 'Comprovante anexado pelo motorista.', page: 'scheduling' };
    case 'route-alerts': return data.source === 'driver' && (data.type === 'delivery_failed' || data.type === 'note_added') ? { ...base, title: data.type === 'delivery_failed' ? 'Ocorrência na entrega' : 'Alerta do motorista', description: string(data.message) || context || 'Atualização registrada pelo motorista.', page: 'deliveries', alert: true } : null;
  }
}
