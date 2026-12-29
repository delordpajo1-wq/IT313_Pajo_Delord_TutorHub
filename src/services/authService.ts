import { AuthUser, RegisterInput } from '@/types/auth';
import { supabase } from '@/lib/supabase';

type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  student_id: string | null;
  campus: string | null;
};

function mapProfile(authUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }, profile: ProfileRow | null): AuthUser {
  const metadata = authUser.user_metadata ?? {};
  return {
    id: authUser.id,
    fullName:
      profile?.full_name ?? (typeof metadata.full_name === 'string' ? metadata.full_name : '') ?? '',
    studentId:
      profile?.student_id ?? (typeof metadata.student_id === 'string' ? metadata.student_id : '') ?? '',
    email: authUser.email ?? profile?.email ?? '',
    campus: profile?.campus ?? 'USTP Villanueva Campus',
    photoUri: profile?.avatar_url ?? null,
  };
}

async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, avatar_url, bio, student_id, campus')
    .eq('id', userId)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return (data as ProfileRow | null) ?? null;
}

export async function registerUser(input: RegisterInput): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
        student_id: input.studentId,
      },
    },
  });

  if (error) {
    throw error;
  }
  if (!data.user) {
    throw new Error('Registration failed. Please try again.');
  }

  const userId = data.user.id;

  // Profile creation is handled by the database trigger (handle_new_user).
  // Fetching here may return null if email confirmation is still pending.
  const profile = await fetchProfile(userId).catch(() => null);

  if (!data.session) {
    throw new Error('Registration successful. Please confirm your email before signing in.');
  }

  return mapProfile(data.user, profile);
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw error;
  }
  if (!data.user) {
    throw new Error('Login failed. Please try again.');
  }
  const profile = await fetchProfile(data.user.id);
  return mapProfile(data.user, profile);
}

export async function logoutUser(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function getCurrentSession(): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  const session = data.session;
  if (!session?.user) {
    return null;
  }
  const profile = await fetchProfile(session.user.id);
  return mapProfile(session.user, profile);
}

export async function updateProfileRow(
  userId: string,
  updates: { fullName?: string; studentId?: string; campus?: string; bio?: string; avatarUrl?: string | null },
): Promise<void> {
  const payload: Record<string, unknown> = { id: userId };
  if (updates.fullName !== undefined) payload.full_name = updates.fullName;
  if (updates.studentId !== undefined) payload.student_id = updates.studentId;
  if (updates.campus !== undefined) payload.campus = updates.campus;
  if (updates.bio !== undefined) payload.bio = updates.bio;
  if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

  const { error } = await supabase.from('profiles').upsert(payload);
  if (error) {
    throw error;
  }
}