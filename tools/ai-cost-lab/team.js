import { findTeamPlan, hasMonthlyBilling } from './team-plans.js';

const PERCENT = 100;
const DEFAULT_DEVELOPERS = 5;

export const createTeam = () => ({ developers: DEFAULT_DEVELOPERS, plans: [], apiSpending: { Anthropic: 0, OpenAI: 0, other: 0 }, claimedCredits: [], heavyDevelopers: 1, heavySharePercent: 50 });

export function createTeamEntry(planId, developers) {
  const plan = findTeamPlan(planId);
  return { planId, seatPrices: {}, billing: hasMonthlyBilling(plan) ? 'monthly' : 'annual', seats: Object.fromEntries(plan.seats.map(({ id }, index) => [id, index === 0 ? developers : 0])) };
}

export const findSeatPrice = ({ annualPrice, monthlyPrice }, billing) => (billing === 'annual' ? annualPrice : monthlyPrice);

const countSeats = (seats) => Object.values(seats).reduce((sum, count) => sum + count, 0);

export function calculateTeamPlan({ planId, billing, seats, seatPrices }) {
  const plan = findTeamPlan(planId);
  const usedSeats = countSeats(seats);
  const isOverMaximum = plan.maximumSeats !== null && usedSeats > plan.maximumSeats;
  const describe = (monthly, billedSeats, missingSeats = []) => ({ plan, usedSeats, billedSeats, monthly, missingSeats, isOverMaximum, unusedSeats: plan.flatPrice === null ? billedSeats - usedSeats : 0 });
  if (usedSeats === 0) return describe(0, 0);
  if (isOverMaximum) return describe(null, usedSeats);
  if (plan.flatPrice !== null) return describe(plan.flatPrice, usedSeats);
  const findPrice = (seat) => findSeatPrice(seat, billing) ?? seatPrices[seat.id] ?? null;
  const usedTypes = plan.seats.filter(({ id }) => seats[id] > 0);
  const missingSeats = usedTypes.filter((seat) => findPrice(seat) === null).map(({ name }) => name);
  const billedSeats = Math.max(usedSeats, plan.minimumSeats);
  if (missingSeats.length > 0) return describe(null, billedSeats, missingSeats);
  const cheapestPrice = Math.min(...plan.seats.map(findPrice).filter((price) => price !== null));
  const usedCost = usedTypes.reduce((sum, seat) => sum + findPrice(seat) * seats[seat.id], 0);
  return describe(usedCost + (billedSeats - usedSeats) * cheapestPrice, billedSeats);
}

export function calculateTeamCredit({ planId, seats }) {
  const { credit, seats: seatTypes } = findTeamPlan(planId);
  if (!credit) return null;
  return { provider: credit.provider, amount: Math.min(credit.cap, seatTypes.reduce((sum, { id, creditPerSeat }) => sum + creditPerSeat * seats[id], 0)) };
}

export function calculateTeam(team) {
  const plans = team.plans.map((entry) => ({ entry, ...calculateTeamPlan(entry), credit: calculateTeamCredit(entry) }));
  const credits = plans.filter(({ credit }) => credit?.amount > 0).map(({ plan, credit }) => {
    const saving = Math.min(credit.amount, team.apiSpending[credit.provider]);
    return { planId: plan.id, name: plan.name, ...credit, saving, isClaimed: team.claimedCredits.includes(plan.id) };
  });
  const seatCost = plans.reduce((sum, { monthly }) => sum + (monthly ?? 0), 0);
  const apiCost = Object.values(team.apiSpending).reduce((sum, amount) => sum + amount, 0);
  const creditSaving = credits.filter(({ isClaimed }) => isClaimed).reduce((sum, { saving }) => sum + saving, 0);
  const monthly = seatCost + apiCost - creditSaving;
  return { plans, credits, seatCost, apiCost, creditSaving, monthly, perDeveloper: monthly / team.developers, isLowerBound: plans.some((plan) => plan.monthly === null) };
}

export function resizeTeam(team, developers) {
  const difference = developers - team.developers;
  const plans = team.plans.map((entry) => {
    const seats = { ...entry.seats };
    let remaining = difference;
    for (const seatId of Object.keys(seats)) {
      const change = remaining > 0 ? remaining : Math.max(remaining, -seats[seatId]);
      seats[seatId] += change;
      remaining -= change;
    }
    return { ...entry, seats };
  });
  return { ...team, developers, plans };
}

export function splitTeamUsage({ developers, heavyDevelopers, heavySharePercent }, apiCost) {
  const heavyCount = Math.min(heavyDevelopers, developers);
  const otherCount = developers - heavyCount;
  const heavyCost = heavyCount === 0 ? 0 : otherCount === 0 ? apiCost : (apiCost * heavySharePercent) / PERCENT;
  return { heavyCount, otherCount, perHeavy: heavyCount > 0 ? heavyCost / heavyCount : null, perOther: otherCount > 0 ? (apiCost - heavyCost) / otherCount : null };
}
