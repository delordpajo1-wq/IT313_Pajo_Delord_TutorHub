import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { fetchSessions } from '@/services/sessionService';
import { SessionCard } from '@/components/SessionCard';
import { FilterChip } from '@/components/FilterChip';
import { StatusView } from '@/components/StatusView';
import { PrimaryButton } from '@/components/PrimaryButton';
import { filterSessions } from '@/utils/filterSessions';
import { useFilterStore, selectQuery, selectCategory } from '@/stores/filterStore';
import { RootStackParamList } from '@/navigation/types';
import { SessionCategory } from '@/types/tutoring';
import { useBookings } from '@/context/BookingsContext';

const CATEGORIES: SessionCategory[] = [
  'All',
  'Programming',
  'Math',
  'Science',
  'Languages',
  'Business',
];

type Navigation = NativeStackNavigationProp<RootStackParamList>;

export function SessionsScreen() {
  const navigation = useNavigation<Navigation>();
  const { isBooked } = useBookings();
  const query = useFilterStore(selectQuery);
  const category = useFilterStore(selectCategory);
  const setQuery = useFilterStore((state) => state.setQuery);
  const setCategory = useFilterStore((state) => state.setCategory);
  const clearFilters = useFilterStore((state) => state.clear);

  const sessionsQuery = useQuery({
    queryKey: ['sessions'],
    queryFn: fetchSessions,
  });

  const sessions = sessionsQuery.data ?? [];
  const filtered = filterSessions(sessions, query, category);

  const onRefresh = () => {
    sessionsQuery.refetch();
  };

  if (sessionsQuery.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading sessions...</Text>
      </View>
    );
  }

  if (sessionsQuery.isError) {
    return (
      <View style={styles.center}>
        <StatusView title="Failed to load" message="Could not load sessions." />
        <PrimaryButton title="Retry" onPress={() => sessionsQuery.refetch()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by subject or tutor"
          placeholderTextColor="#9CA3AF"
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <View style={styles.chipsContainer}>
        <FlatList
          data={CATEGORIES}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContent}
          renderItem={({ item }) => (
            <FilterChip
              label={item}
              selected={category === item}
              onPress={() => setCategory(item)}
            />
          )}
        />
      </View>

      <View style={styles.clearRow}>
        <TouchableOpacity onPress={clearFilters}>
          <Text style={styles.clearText}>Clear filters</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={sessionsQuery.isFetching && !sessionsQuery.isLoading}
            onRefresh={onRefresh}
          />
        }
        ListHeaderComponent={
          <Text style={styles.countHeader}>
            {filtered.length} session{filtered.length === 1 ? '' : 's'} available
          </Text>
        }
        ListEmptyComponent={
          <StatusView
            title="No sessions found"
            message="Try a different search or category."
          />
        }
        renderItem={({ item }) => (
          <SessionCard
            session={item}
            booked={isBooked(item.id)}
            onPress={() =>
              navigation.navigate('SessionDetails', { sessionId: item.id })
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 12, color: '#64748B' },
  searchContainer: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipsContainer: { paddingBottom: 8 },
  chipsContent: { paddingHorizontal: 16 },
  clearRow: { paddingHorizontal: 16, paddingBottom: 4, alignItems: 'flex-end' },
  clearText: { color: '#2563EB', fontSize: 13, fontWeight: '600' },
  listContent: { paddingBottom: 24 },
  countHeader: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
});