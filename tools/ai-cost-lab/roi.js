import { calculateStack } from './cost-engine.js';

export const MINUTES_PER_HOUR = 60;
const PERCENT = 100;

export const ROI_FIELDS = ['tasks', 'savedMinutes', 'reviewMinutes', 'correctionMinutes', 'hourlyValue'];
export const ROI_EXAMPLE = { tasks: 40, savedMinutes: 30, reviewMinutes: 8, correctionMinutes: 5, hourlyValue: 50 };

export const createRoi = () => ({ tasks: null, savedMinutes: null, reviewMinutes: null, correctionMinutes: null, hourlyValue: null, subscriptionCost: null, apiCost: null });

export function findRoiExpenses(state) {
  const { subscriptionCost, apiCost } = state.roi;
  const plans = calculateStack({ ...state, apiSpending: [] });
  const everything = calculateStack(state);
  const apiShare = { monthly: everything.monthly - plans.monthly, isLowerBound: state.apiSpending.some(({ amount }) => amount === null) };
  return {
    subscriptions: subscriptionCost ?? plans.monthly, api: apiCost ?? apiShare.monthly,
    isLowerBound: (subscriptionCost === null && plans.isLowerBound) || (apiCost === null && apiShare.isLowerBound),
  };
}

export function calculateRoi({ tasks, savedMinutes, reviewMinutes, correctionMinutes, hourlyValue }, monthlyCost, workingDays) {
  const overheadMinutes = reviewMinutes + correctionMinutes;
  const netMinutesPerTask = savedMinutes - overheadMinutes;
  const netHours = (netMinutesPerTask * tasks) / MINUTES_PER_HOUR;
  const timeValue = netHours * hourlyValue;
  return {
    netMinutesPerTask, netHours, timeValue, netResult: timeValue - monthlyCost,
    minutesPerDay: (netMinutesPerTask * tasks) / workingDays,
    costPerHour: netHours > 0 ? monthlyCost / netHours : null,
    costPerTask: tasks > 0 ? monthlyCost / tasks : null,
    returnPercent: monthlyCost > 0 ? ((timeValue - monthlyCost) / monthlyCost) * PERCENT : null,
    breakEvenHours: hourlyValue > 0 ? monthlyCost / hourlyValue : null,
    breakEvenMinutesPerTask: hourlyValue > 0 && tasks > 0 ? (monthlyCost / hourlyValue) * (MINUTES_PER_HOUR / tasks) + overheadMinutes : null,
  };
}
