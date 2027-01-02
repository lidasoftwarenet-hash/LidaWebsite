import { CATALOG_VERIFIED } from './plans.js';

const CLAUDE_PRICING = 'https://claude.com/pricing';
const OPENAI_BUSINESS_PRICING = 'https://learn.chatgpt.com/docs/pricing';
const COPILOT_BILLING = 'https://docs.github.com/en/copilot/concepts/billing-and-usage/organizations-and-enterprises/seats-and-billing-cycles';
const GOOGLE_PRICING = 'https://gemini.google/us/subscriptions/?hl=en';
const CREDIT_CAP = 500;

const createSeat = (id, name, monthlyPrice, annualPrice, creditPerSeat = 0) => ({ id, name, monthlyPrice, annualPrice, creditPerSeat });
const createTeamPlan = (id, productId, name, sourceUrl, seats, details = {}) => ({
  id, productId, name, sourceUrl, verified: CATALOG_VERIFIED, seats, minimumSeats: 1, maximumSeats: null, flatPrice: null, credit: null, note: null, ...details,
});

export const TEAM_PLANS = [
  createTeamPlan('claude-team', 'claude', 'Claude Team', CLAUDE_PRICING, [createSeat('standard', 'Standard', 25, 20, 20), createSeat('premium', 'Premium', 125, 100, 100)], {
    minimumSeats: 2, maximumSeats: 150, credit: { provider: 'Anthropic', cap: CREDIT_CAP }, note: 'Each seat is for one named person. Limits cannot be shared between seats.' }),
  createTeamPlan('claude-enterprise', 'claude', 'Claude Enterprise', CLAUDE_PRICING, [createSeat('seat', 'Seat', null, 20)], {
    minimumSeats: 20, note: 'Usage is billed on top at API rates, so add it under API spending.' }),
  createTeamPlan('chatgpt-business', 'chatgpt', 'ChatGPT Business', OPENAI_BUSINESS_PRICING, [createSeat('standard', 'Standard', 25, 20, 20), createSeat('premium', 'Premium', null, null, 100)], {
    minimumSeats: 2, credit: { provider: 'OpenAI', cap: CREDIT_CAP }, note: 'We found no US dollar price for the Premium seat. OpenAI may show one in your local currency.' }),
  createTeamPlan('copilot-business', 'copilot', 'Copilot Business', COPILOT_BILLING, [createSeat('seat', 'Seat', 19, null)], {
    note: 'Each seat adds $19 of AI credits to a shared pool.' }),
  createTeamPlan('copilot-enterprise', 'copilot', 'Copilot Enterprise', COPILOT_BILLING, [createSeat('seat', 'Seat', 39, null)], {
    note: 'Needs GitHub Enterprise Cloud. Each seat adds $39 of AI credits to a shared pool.' }),
  createTeamPlan('grok-teams', 'grok', 'Grok Build for Teams', 'https://docs.grok.com/x-subscription/pricing',
    [createSeat('premium', 'Premium', 30, null), createSeat('super', 'Super', 100, null), createSeat('ultra', 'Ultra', 200, null)], { note: 'Billed monthly only.' }),
  createTeamPlan('google-team', 'google', 'Google AI Team', GOOGLE_PRICING, [createSeat('standard', 'Standard', 25, 20), createSeat('premium', 'Premium', 125, 100)], {
    maximumSeats: 200, note: 'The page does not state a minimum number of seats.' }),
  createTeamPlan('google-enterprise', 'google', 'Google AI Enterprise', GOOGLE_PRICING, [createSeat('seat', 'Seat', 35, 30)], { note: 'Starting price. Google asks you to contact sales.' }),
  createTeamPlan('devin-teams', 'devin', 'Devin Teams', 'https://devin.ai/pricing', [createSeat('member', 'Member', null, null)], {
    maximumSeats: 100, flatPrice: 80, note: 'One flat price for up to 100 members. It is added to shared on-demand credits.' }),
  createTeamPlan('kiro-pool', 'kiro', 'Kiro credit pooling', 'https://kiro.dev/pricing/', [createSeat('seat', 'Seat', 20, null)], {
    minimumSeats: 2, note: 'Each seat adds 500 credits a month to a shared pool.' }),
  createTeamPlan('zed-business', 'zed', 'Zed Business', 'https://zed.dev/pricing', [createSeat('seat', 'Seat', 30, null)]),
];

export const findTeamPlan = (planId) => TEAM_PLANS.find(({ id }) => id === planId) ?? null;
export const hasAnnualBilling = ({ seats }) => seats.some(({ annualPrice }) => annualPrice !== null);
export const hasMonthlyBilling = ({ seats, flatPrice }) => flatPrice !== null || seats.some(({ monthlyPrice }) => monthlyPrice !== null);
