import { Complaint, ComplaintCategory, ServiceCategory } from '../types/models';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Road Maintenance',
  'Water Supply',
  'Electricity',
  'Sanitation',
  'Streetlights',
  'Waste Management',
  'Public Infrastructure',
  'Other',
];

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Road Repair',
  'Water Supply',
  'Electricity Maintenance',
  'Streetlight Repair',
  'Garbage Collection',
  'Drainage Cleaning',
  'Public Infrastructure Maintenance',
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildMonthlyTrend(
  complaints: Complaint[]
): { month: string; submitted: number; resolved: number }[] {
  const now = new Date();
  const buckets: { key: string; month: string; submitted: number; resolved: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    buckets.push({
      key: `${yyyy}-${mm}`,
      month: MONTH_NAMES[d.getMonth()],
      submitted: 0,
      resolved: 0,
    });
  }

  for (const c of complaints) {
    const prefix = (c.submissionDate || '').slice(0, 7);
    const bucket = buckets.find((b) => b.key === prefix);
    if (bucket) {
      bucket.submitted += 1;
      if (c.status === 'Resolved') {
        bucket.resolved += 1;
      }
    }
  }

  return buckets.map(({ month, submitted, resolved }) => ({ month, submitted, resolved }));
}
