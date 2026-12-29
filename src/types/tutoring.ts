export type SessionCategory =
  | 'All'
  | 'Programming'
  | 'Math'
  | 'Science'
  | 'Languages'
  | 'Business';

export type TutoringSession = {
  id: number;
  subject: string;
  tutor: string;
  course: string;
  category: Exclude<SessionCategory, 'All'>;
  schedule: string;
  room: string;
  description: string;
  seats: number;
  color: string;
  latitude?: number;
  longitude?: number;
  date?: string;
  startTime?: string;
  endTime?: string;
};

export type BookingStatus = 'booked' | 'cancelled' | 'completed';

export type Booking = {
  id: string;
  userId: string;
  sessionId: number;
  topic: string;
  status: BookingStatus;
  checkedIn: boolean;
  createdAt: string;
  session?: TutoringSession;
};