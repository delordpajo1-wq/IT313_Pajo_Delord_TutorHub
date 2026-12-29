import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ProfileState = {
  fullName: string;
  studentId: string;
  email: string;
  campus: string;
  photoUri: string | null;
  setProfile: (profile: Partial<Omit<ProfileState, 'setProfile' | 'updateProfile' | 'setPhotoUri' | 'removePhoto' | 'reset'>>) => void;
  updateProfile: (updates: Partial<Pick<ProfileState, 'fullName' | 'studentId' | 'campus'>>) => void;
  setPhotoUri: (uri: string | null) => void;
  removePhoto: () => void;
  reset: () => void;
};

const initialState = {
  fullName: '',
  studentId: '',
  email: '',
  campus: 'USTP Villanueva Campus',
  photoUri: null as string | null,
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      ...initialState,
      setProfile: (profile) => set((state) => ({ ...state, ...profile })),
      updateProfile: (updates) => set((state) => ({ ...state, ...updates })),
      setPhotoUri: (uri) => set({ photoUri: uri }),
      removePhoto: () => set({ photoUri: null }),
      reset: () => set(initialState),
    }),
    {
      name: 'tutorhub-profile',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);