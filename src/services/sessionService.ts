import { supabase } from '@/lib/supabase';
import { TutoringSession, SessionCategory } from '@/types/tutoring';

type SessionRow = {
  id: number;
  tutor_id: string | null;
  tutor_name: string | null;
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
  profiles: { full_name: string | null }[] | null;
};

function formatTime(value: string): string {
  const [h, m] = value.split(':');
  const hour = Number(h);
  const minute = m ?? '00';
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${period}`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function mapRow(row: SessionRow): TutoringSession {
  return {
    id: row.id,
    subject: row.subject,
    tutor: row.profiles?.[0]?.full_name ?? row.tutor_name ?? 'Tutor',
    course: row.course ?? '',
    category: (row.category as Exclude<SessionCategory, 'All'> | null) ?? 'Programming',
    schedule: `${formatDate(row.date)}, ${formatTime(row.start_time)} - ${formatTime(row.end_time)}`,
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

export async function fetchSessions(): Promise<TutoringSession[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, tutor_id, tutor_name, subject, description, date, start_time, end_time, location, course, category, seats, color, latitude, longitude, profiles(full_name)')
    .order('date', { ascending: true });

  if (error) {
    throw error;
  }

  return ((data as unknown as SessionRow[] | null) ?? []).map(mapRow);
}

export async function fetchSessionById(id: number): Promise<TutoringSession | undefined> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, tutor_id, tutor_name, subject, description, date, start_time, end_time, location, course, category, seats, color, latitude, longitude, profiles(full_name)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) return undefined;
  return mapRow(data as unknown as SessionRow);
}