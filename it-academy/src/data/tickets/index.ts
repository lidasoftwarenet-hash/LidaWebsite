import type { TicketScenario } from '../../types/helpdesk';
import { ACCOUNT_SCENARIOS } from './account-issues';
import { EMAIL_CLOUD_SCENARIOS } from './email-cloud';
import { CONNECTIVITY_SCENARIOS } from './connectivity';
import { SECURITY_SCENARIOS } from './security';
import { DEVICE_MGMT_SCENARIOS } from './device-mgmt';

export const ALL_SCENARIOS: TicketScenario[] = [
  // Easy tickets first
  ...ACCOUNT_SCENARIOS.filter(s => s.difficulty === 'easy'),
  ...EMAIL_CLOUD_SCENARIOS.filter(s => s.difficulty === 'easy'),
  ...CONNECTIVITY_SCENARIOS.filter(s => s.difficulty === 'easy'),
  ...DEVICE_MGMT_SCENARIOS.filter(s => s.difficulty === 'easy'),
  // Medium tickets
  ...ACCOUNT_SCENARIOS.filter(s => s.difficulty === 'medium'),
  ...EMAIL_CLOUD_SCENARIOS.filter(s => s.difficulty === 'medium'),
  ...CONNECTIVITY_SCENARIOS.filter(s => s.difficulty === 'medium'),
  ...DEVICE_MGMT_SCENARIOS.filter(s => s.difficulty === 'medium'),
  // Hard/critical tickets last
  ...ACCOUNT_SCENARIOS.filter(s => s.difficulty === 'hard'),
  ...EMAIL_CLOUD_SCENARIOS.filter(s => s.difficulty === 'hard'),
  ...CONNECTIVITY_SCENARIOS.filter(s => s.difficulty === 'hard'),
  ...DEVICE_MGMT_SCENARIOS.filter(s => s.difficulty === 'hard'),
  ...SECURITY_SCENARIOS,
];

export function getScenarioById(id: string): TicketScenario | undefined {
  return ALL_SCENARIOS.find(s => s.id === id);
}

export const SHORT_SHIFT_SCENARIO_IDS = ALL_SCENARIOS.slice(0, 10).map(s => s.id);
export const EXTENDED_SHIFT_SCENARIO_IDS = ALL_SCENARIOS.map(s => s.id);
