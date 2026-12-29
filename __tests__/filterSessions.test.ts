import { filterSessions } from '@/utils/filterSessions';
import { SAMPLE_SESSIONS } from '@/data/sessions';

describe('filterSessions', () => {
  it('returns all sessions for empty query and All', () => {
    expect(filterSessions(SAMPLE_SESSIONS, '', 'All')).toHaveLength(8);
  });

  it('filters by subject case-insensitively', () => {
    const result = filterSessions(SAMPLE_SESSIONS, 'data structures', 'All');
    expect(result).toHaveLength(1);
    expect(result[0].subject).toBe('Data Structures');
  });

  it('filters by tutor', () => {
    const result = filterSessions(SAMPLE_SESSIONS, 'Ana Cruz', 'All');
    expect(result).toHaveLength(1);
  });

  it('filters by category', () => {
    const result = filterSessions(SAMPLE_SESSIONS, '', 'Math');
    expect(result.every((s) => s.category === 'Math')).toBe(true);
  });

  it('combines query and category', () => {
    const result = filterSessions(SAMPLE_SESSIONS, 'math', 'Math');
    expect(result.length).toBeGreaterThan(0);
  });

  it('returns empty when no match', () => {
    expect(filterSessions(SAMPLE_SESSIONS, 'zzzzz', 'All')).toHaveLength(0);
  });
});