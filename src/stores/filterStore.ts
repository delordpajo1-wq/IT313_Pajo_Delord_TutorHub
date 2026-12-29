import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SessionCategory } from '@/types/tutoring';

type FilterState = {
  query: string;
  category: SessionCategory;
  setQuery: (query: string) => void;
  setCategory: (category: SessionCategory) => void;
  clear: () => void;
};

export const useFilterStore = create<FilterState>()(
  persist(
    (set) => ({
      query: '',
      category: 'All',
      setQuery: (query) => set({ query }),
      setCategory: (category) => set({ category }),
      clear: () => set({ query: '', category: 'All' }),
    }),
    {
      name: 'tutorhub-filters',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

// Selectors
export const selectQuery = (state: FilterState) => state.query;
export const selectCategory = (state: FilterState) => state.category;