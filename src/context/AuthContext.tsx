import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthUser } from '@/types/auth';
import {
  loginUser,
  logoutUser,
  registerUser,
  getCurrentSession,
  updateProfileRow,
} from '@/services/authService';
import { supabase } from '@/lib/supabase';
import { useProfileStore } from '@/stores/profileStore';

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, studentId: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (updates: Partial<AuthUser>) => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function syncProfileStore(session: AuthUser | null) {
  if (session) {
    useProfileStore.getState().setProfile({
      fullName: session.fullName,
      studentId: session.studentId,
      email: session.email,
      campus: session.campus,
      photoUri: session.photoUri ?? null,
    });
  } else {
    useProfileStore.getState().reset();
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;
      try {
        if (session?.user) {
          const next = await getCurrentSession();
          if (!isMounted) return;
          setUser(next);
          syncProfileStore(next);
        } else {
          if (!isMounted) return;
          setUser(null);
          syncProfileStore(null);
        }
      } catch {
        if (!isMounted) return;
        setUser(null);
        syncProfileStore(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const session = await loginUser(email, password);
    setUser(session);
    syncProfileStore(session);
  }, []);

  const signUp = useCallback(
    async (fullName: string, studentId: string, email: string, password: string) => {
      const session = await registerUser({ fullName, studentId, email, password });
      setUser(session);
      syncProfileStore(session);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await logoutUser();
    setUser(null);
    syncProfileStore(null);
  }, []);

  const updateUser = useCallback((updates: Partial<AuthUser>) => {
    setUser((previous) => {
      if (!previous) return previous;
      const next = { ...previous, ...updates };
      if (updates.fullName !== undefined || updates.studentId !== undefined || updates.campus !== undefined) {
        useProfileStore.getState().updateProfile({
          fullName: updates.fullName ?? previous.fullName,
          studentId: updates.studentId ?? previous.studentId,
          campus: updates.campus ?? previous.campus,
        });
      }
      if (updates.photoUri !== undefined) {
        if (updates.photoUri) {
          useProfileStore.getState().setPhotoUri(updates.photoUri);
        } else {
          useProfileStore.getState().removePhoto();
        }
      }
      // Persist profile changes to Supabase in the background.
      updateProfileRow(previous.id, {
        fullName: updates.fullName,
        studentId: updates.studentId,
        campus: updates.campus,
        avatarUrl: updates.photoUri === undefined ? undefined : updates.photoUri,
      }).catch(() => undefined);
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}