import { isValidStudentId, isValidTopic, isValidEmail } from '@/utils/validation';

describe('validation', () => {
  it('accepts 10-digit student id', () => {
    expect(isValidStudentId('1234567890')).toBe(true);
  });

  it('rejects short student id', () => {
    expect(isValidStudentId('123')).toBe(false);
  });

  it('accepts topic with 5+ chars', () => {
    expect(isValidTopic('hello')).toBe(true);
  });

  it('rejects short topic', () => {
    expect(isValidTopic('hi')).toBe(false);
  });

  it('validates email', () => {
    expect(isValidEmail('a@b.com')).toBe(true);
    expect(isValidEmail('bad')).toBe(false);
  });
});