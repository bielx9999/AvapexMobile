import type { LightChecklistTopic } from './lightVehicleChecklistConfig';

export function getMissingChecklistTopics(topics: LightChecklistTopic[], items: Record<string, string | undefined>) {
  return topics.filter((topic) => !['ok', 'not_ok', 'na'].includes(items[topic.id] ?? ''));
}

export function getIncompleteNonconformities(topics: LightChecklistTopic[], items: Record<string, string | undefined>, details: Record<string, { description: string; photo: unknown }>) {
  return topics.filter((topic) => items[topic.id] === 'not_ok' && (!details[topic.id]?.description.trim() || !details[topic.id]?.photo));
}
