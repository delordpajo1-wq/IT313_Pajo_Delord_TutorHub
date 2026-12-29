import { haversineMeters, isWithinCheckInRadius } from '@/utils/haversine';

describe('haversine', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineMeters(8.579, 124.788, 8.579, 124.788)).toBe(0);
  });

  it('returns a positive distance for different coordinates', () => {
    const d = haversineMeters(8.579, 124.788, 8.58, 124.789);
    expect(d).toBeGreaterThan(0);
    expect(d).toBeLessThan(200);
  });

  it('isWithinCheckInRadius true within 200m', () => {
    expect(isWithinCheckInRadius(8.579, 124.788, 8.579, 124.788)).toBe(true);
  });

  it('isWithinCheckInRadius false far away', () => {
    expect(isWithinCheckInRadius(8.579, 124.788, 10, 124.788)).toBe(false);
  });
});