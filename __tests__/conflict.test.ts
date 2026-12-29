import { hasConflict } from '@/utils/conflict';

describe('hasConflict', () => {
  it('returns null when no overlap', () => {
    const candidate = { date: '2026-01-01', startTime: '10:00', endTime: '11:00' };
    const booked = [{ date: '2026-01-01', startTime: '11:00', endTime: '12:00' }];
    expect(hasConflict(candidate, booked)).toBeNull();
  });

  it('detects overlapping ranges', () => {
    const candidate = { date: '2026-01-01', startTime: '10:30', endTime: '11:30' };
    const booked = [{ date: '2026-01-01', startTime: '10:00', endTime: '11:00', subject: 'A' }];
    const result = hasConflict(candidate, booked);
    expect(result).not.toBeNull();
    expect(result?.subject).toBe('A');
  });

  it('ignores different dates', () => {
    const candidate = { date: '2026-01-01', startTime: '10:00', endTime: '11:00' };
    const booked = [{ date: '2026-01-02', startTime: '10:00', endTime: '11:00' }];
    expect(hasConflict(candidate, booked)).toBeNull();
  });

  it('boundary touch does not conflict', () => {
    const candidate = { date: '2026-01-01', startTime: '11:00', endTime: '12:00' };
    const booked = [{ date: '2026-01-01', startTime: '10:00', endTime: '11:00' }];
    expect(hasConflict(candidate, booked)).toBeNull();
  });
});