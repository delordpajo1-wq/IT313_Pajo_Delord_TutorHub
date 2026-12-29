import { TutoringSession, SessionCategory } from '@/types/tutoring';

export function filterSessions(
  sessions: TutoringSession[],
  query: string,
  category: SessionCategory,
): TutoringSession[] {
  const normalizedQuery = query.trim().toLowerCase();

  return sessions.filter((session) => {
    const matchesQuery =
      normalizedQuery === '' ||
      session.subject.toLowerCase().includes(normalizedQuery) ||
      session.tutor.toLowerCase().includes(normalizedQuery);

    const matchesCategory =
      category === 'All' || session.category === category;

    return matchesQuery && matchesCategory;
  });
}