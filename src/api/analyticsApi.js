import axiosClient from './axiosClient';
import { USE_MOCK } from '../config';
import { buildMockAnalyticsSummary, clone, delay } from '../mock/mockData';

/**
 * Fetches summary metrics, 7-day trend, evaluations per flag, status breakdown, and rollout progress.
 */
export async function getAnalyticsSummary() {
  if (USE_MOCK) {
    await delay();
    return clone(buildMockAnalyticsSummary());
  }

  const { data } = await axiosClient.get('/analytics/summary');
  return data;
}
