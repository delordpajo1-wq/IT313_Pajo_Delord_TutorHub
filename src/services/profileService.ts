import { supabase } from '@/lib/supabase';

export type ProfileData = {
  id: string;
  fullName: string;
  email: string;
  studentId: string;
  campus: string;
  bio: string;
  avatarUrl: string | null;
};

type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  student_id: string | null;
  campus: string | null;
};

function mapRow(row: ProfileRow): ProfileData {
  return {
    id: row.id,
    fullName: row.full_name ?? '',
    email: row.email ?? '',
    studentId: row.student_id ?? '',
    campus: row.campus ?? 'USTP Villanueva Campus',
    bio: row.bio ?? '',
    avatarUrl: row.avatar_url ?? null,
  };
}

export async function fetchProfile(userId: string): Promise<ProfileData | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, avatar_url, bio, student_id, campus')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) return null;
  return mapRow(data as ProfileRow);
}

export async function updateProfile(userId: string, updates: Partial<Omit<ProfileData, 'id' | 'email'>>): Promise<ProfileData | null> {
  const payload: Record<string, unknown> = { id: userId };
  if (updates.fullName !== undefined) payload.full_name = updates.fullName;
  if (updates.studentId !== undefined) payload.student_id = updates.studentId;
  if (updates.campus !== undefined) payload.campus = updates.campus;
  if (updates.bio !== undefined) payload.bio = updates.bio;
  if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload)
    .select('id, full_name, email, avatar_url, bio, student_id, campus')
    .single();

  if (error) {
    throw error;
  }
  return mapRow(data as ProfileRow);
}

export async function uploadAvatar(userId: string, fileUri: string): Promise<string> {
  const fileName = `${userId}/${Date.now()}.jpg`;
  const file = { uri: fileUri, name: 'avatar.jpg', type: 'image/jpeg' };

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(fileName, file as unknown as Blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
  return data.publicUrl;
}