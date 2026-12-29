import { TutoringSession } from '@/types/tutoring';

type ConflictCandidate = Pick<TutoringSession, 'date' | 'startTime' | 'endTime'> & {
  subject?: string;
  schedule?: string;
};

function toMinutes(time: string): number {
  const parts = time.split(':');
  const hours = Number(parts[0]);
  const minutes = Number(parts[1] ?? 0);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
  return hours * 60 + minutes;
}

export function hasConflict<T extends ConflictCandidate>(
  candidate: T,
  bookedSessions: T[],
): T | null {
  if (!candidate.date || !candidate.startTime || !candidate.endTime) {
    return null;
  }

  const candidateStart = toMinutes(candidate.startTime);
  const candidateEnd = toMinutes(candidate.endTime);

  for (const booked of bookedSessions) {
    if (booked.date !== candidate.date) continue;
    if (!booked.startTime || !booked.endTime) continue;

    const bookedStart = toMinutes(booked.startTime);
    const bookedEnd = toMinutes(booked.endTime);

    // Touching boundaries do not count as a conflict.
    if (candidateStart < bookedEnd && bookedStart < candidateEnd) {
      return booked;
    }
  }

  return null;
}