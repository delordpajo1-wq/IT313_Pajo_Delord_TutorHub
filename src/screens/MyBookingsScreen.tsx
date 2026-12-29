import React from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ActivityIndicator } from 'react-native';
import { SessionCard } from '@/components/SessionCard';
import { StatusView } from '@/components/StatusView';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useBookings } from '@/context/BookingsContext';
import { RootStackParamList } from '@/navigation/types';

type Navigation = NativeStackNavigationProp<RootStackParamList>;

export function MyBookingsScreen() {
  const navigation = useNavigation<Navigation>();
  const { bookings, isLoading, error, cancelBooking, refresh } = useBookings();

  const activeBookings = bookings.filter((booking) => booking.status === 'booked');

  const onCancel = (sessionId: number) => {
    Alert.alert('Cancel booking', 'Cancel this tutoring session?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelBooking(sessionId);
            await refresh();
          } catch (err) {
            Alert.alert('Cancel failed', err instanceof Error ? err.message : 'Unknown error');
          }
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading bookings...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <StatusView title="Failed to load" message={error} />
        <PrimaryButton title="Retry" onPress={refresh} />
      </View>
    );
  }

  if (activeBookings.length === 0) {
    return (
      <View style={styles.container}>
        <StatusView
          title="No bookings yet"
          message="Book a tutoring session from the Sessions tab to see it here."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={activeBookings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        onRefresh={refresh}
        refreshing={isLoading}
        renderItem={({ item }) => {
          const session = item.session;
          if (!session) return null;
          return (
            <View>
              <SessionCard
                session={session}
                booked
                onPress={() =>
                  navigation.navigate('SessionDetails', { sessionId: session.id })
                }
              />
              <View style={styles.statusRow}>
                <Text style={styles.statusText}>Status: {item.status}</Text>
                {item.checkedIn ? <Text style={styles.checkedIn}>Checked in</Text> : null}
              </View>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => onCancel(item.sessionId)}
              >
                <Text style={styles.cancelText}>Cancel booking</Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 12, color: '#64748B' },
  listContent: { paddingTop: 8, paddingBottom: 24 },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  statusText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  checkedIn: { fontSize: 12, color: '#166534', fontWeight: '600' },
  cancelButton: {
    marginHorizontal: 16,
    marginBottom: 8,
    alignSelf: 'flex-end',
  },
  cancelText: { color: '#DC2626', fontSize: 13, fontWeight: '600' },
});