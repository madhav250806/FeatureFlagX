import axiosClient from './axiosClient';
import { USE_MOCK } from '../config';
import { clone, delay, mockAuditLogs } from '../mock/mockData';

/**
 * Fetches paginated, filterable audit logs.
 */
export async function getAuditLogs(params = {}) {
  if (USE_MOCK) {
    await delay();
    const {
      user = '',
      action = '',
      entity = '',
      dateFrom = '',
      dateTo = '',
      page = 1,
      pageSize = 8,
    } = params;

    let filtered = [...mockAuditLogs];

    if (user.trim()) {
      const q = user.trim().toLowerCase();
      filtered = filtered.filter((log) => log.user.toLowerCase().includes(q));
    }

    if (action && action !== 'ALL') {
      filtered = filtered.filter((log) => log.action === action);
    }

    if (entity.trim()) {
      const q = entity.trim().toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.entity.toLowerCase().includes(q) ||
          log.details.toLowerCase().includes(q)
      );
    }

    if (dateFrom) {
      const fromTime = new Date(dateFrom).setHours(0, 0, 0, 0);
      filtered = filtered.filter((log) => new Date(log.timestamp).getTime() >= fromTime);
    }

    if (dateTo) {
      const toTime = new Date(dateTo).setHours(23, 59, 59, 999);
      filtered = filtered.filter((log) => new Date(log.timestamp).getTime() <= toTime);
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return clone({
      items,
      total,
      page: safePage,
      pageSize,
      totalPages,
    });
  }

  const { data } = await axiosClient.get('/audit-logs', { params });
  return data;
}
