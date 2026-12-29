import { supabase } from '@/lib/supabase';
import { Booking, BookingStatus, TutoringSession } from '@/types/tutoring';

type BookingRow = {
  id: string;
  user_id: string;
  session_id: number;
  topic: string | null;
  status: string | null;
  checked_in: boolean | null;
  created_at: string;
  sessions: {
    id: number;
    subject: string;
    description: string | null;
    date: string;
    start_time: string;
    end_time: string;
    location: string | null;
    course: string | null;
    category: string | null;
    seats: number | null;
    color: string | null;
    latitude: number | null;
    longitude: number | null;
    tutor_name: string | null;
    profiles: { full_name: string | null }[] | null;
  } | null;
};

function mapSession(row: NonNullable<BookingRow['sessions']>): TutoringSession {
  return {
    id: row.id,
    subject: row.subject,
    tutor: row.profiles?.[0]?.full_name ?? row.tutor_name ?? 'Tutor',
    course: row.course ?? '',
    category: (row.category as TutoringSession['category']) ?? 'Programming',
    schedule: `${row.date}, ${row.start_time} - ${row.end_time}`,
    room: row.location ?? '',
    description: row.description ?? '',
    seats: row.seats ?? 0,
    color: row.color ?? '#2563EB',
    latitude: row.latitude ?? undefined,
    longitude: row.longitude ?? undefined,
    date: row.date,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
  };
}

function mapBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    sessionId: row.session_id,
    topic: row.topic ?? '',
    status: (row.status as BookingStatus) ?? 'booked',
    checkedIn: row.checked_in ?? false,
    createdAt: row.created_at,
    session: row.sessions ? mapSession(row.sessions) : undefined,
  };
}

export async function fetchUserBookings(userId: string): Promise<Booking[]> {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, user_id, session_id, topic, status, checked_in, created_at, sessions(id, subject, description, date, start_time, end_time, location, course, category, seats, color, latitude, longitude, tutor_name, profiles(full_name))')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }
  return ((data as unknown as BookingRow[] | null) ?? []).map(mapBooking);
}

export async function createBooking(userId: string, sessionId: number, topic: string): Promise<Booking> {
  const { data: existing, error: existingError } = await supabase
    .from('bookings')
    .select('id')
    .eq('user_id', userId)
    .eq('session_id', sessionId)
    .eq('status', 'booked')
    .maybeSingle();

  if (existingError) {
    throw existingError;
  }
  if (existing) {
    throw new Error('You already have an active booking for this session.');
  }

  const { data, error } = await supabase
    .from('bookings')
    .insert({
      user_id: userId,
      session_id: sessionId,
      topic,
      status: 'booked',
      checked_in: false,
    })
    .select('id, user_id, session_id, topic, status, checked_in, created_at, sessions(id, subject, description, date, start_time, end_time, location, course, category, seats, color, latitude, longitude, tutor_name, profiles(full_name))')
    .single();

  if (error) {
    throw error;
  }
  return mapBooking(data as unknown as BookingRow);
}

export async function cancelBooking(bookingId: string): Promise<void> {
  const { error } = await supabase
    .from('bookings')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', bookingId);

  if (error) {
    throw error;
  }
}

export async function checkInBooking(bookingId: string): Promise<void> {
  const { error } = await supabase
    .from('bookings')
    .update({ checked_in: true, updated_at: new Date().toISOString() })
    .eq('id', bookingId);

  if (error) {
    throw error;
  }
}

export async function findActiveBooking(userId: string, sessionId: number): Promise<Booking | null> {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, user_id, session_id, topic, status, checked_in, created_at')
    .eq('user_id', userId)
    .eq('session_id', sessionId)
    .eq('status', 'booked')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) return null;
  return mapBooking(data as unknown as BookingRow);
}