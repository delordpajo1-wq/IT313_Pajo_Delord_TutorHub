import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useBookings } from '@/context/BookingsContext';
import { useAuth } from '@/context/AuthContext';
import { fetchSessionById } from '@/services/sessionService';
import { findActiveBooking, checkInBooking } from '@/services/bookingService';
import { RootStackParamList } from '@/navigation/types';
import { isWithinCheckInRadius, haversineMeters } from '@/utils/haversine';

type Route = RouteProp<RootStackParamList, 'SessionDetails'>;
type Navigation = NativeStackNavigationProp<RootStackParamList>;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function SessionDetailsScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Navigation>();
  const { isBooked } = useBookings();
  const { user } = useAuth();

  const sessionQuery = useQuery({
    queryKey: ['session', route.params.sessionId],
    queryFn: () => fetchSessionById(route.params.sessionId),
  });

  const session = sessionQuery.data;
  const [reminderId, setReminderId] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);

  if (sessionQuery.isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.notFound}>Loading session...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={styles.notFound}>Session not found.</Text>
      </View>
    );
  }

  const booked = isBooked(session.id);

  const onCheckIn = async () => {
    if (!booked) {
      Alert.alert('Not booked', 'You must book this session before checking in.');
      return;
    }
    setCheckingIn(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Location permission denied', 'Enable location to check in.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      if (session.latitude == null || session.longitude == null) {
        Alert.alert('No location', 'This session has no location.');
        return;
      }
      const distance = haversineMeters(
        position.coords.latitude,
        position.coords.longitude,
        session.latitude,
        session.longitude,
      );
      if (
        isWithinCheckInRadius(
          position.coords.latitude,
          position.coords.longitude,
          session.latitude,
          session.longitude,
        )
      ) {
        // Update booking checked-in status.
        if (user) {
          const booking = await findActiveBooking(user.id, session.id);
          if (booking) {
            await checkInBooking(booking.id);
          }
        }
        Alert.alert('Checked in', `You are ${Math.round(distance)} m away. Check-in successful.`);
      } else {
        Alert.alert('Too far', `You are ${Math.round(distance)} m away. Must be within 200 m.`);
      }
    } catch (error) {
      Alert.alert('Check-in failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setCheckingIn(false);
    }
  };

  const onToggleReminder = async () => {
    if (reminderId) {
      await Notifications.cancelScheduledNotificationAsync(reminderId);
      setReminderId(null);
      Alert.alert('Reminder cancelled');
      return;
    }
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Notification permission denied');
      return;
    }
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'TutorHub Reminder',
        body: `${session.subject} with ${session.tutor} starts soon in ${session.room}.`,
      },
      trigger: { seconds: 60, type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL },
    });
    setReminderId(id);
    Alert.alert('Reminder set', 'You will be notified in 1 minute (demo).');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.circle, { backgroundColor: session.color }]}>
        <Text style={styles.circleText}>{session.subject.charAt(0).toUpperCase()}</Text>
      </View>

      <Text style={styles.subject}>{session.subject}</Text>
      <Text style={styles.tutor}>
        {session.tutor} · {session.course}
      </Text>

      <View style={styles.row}>
        <Text style={styles.label}>Category</Text>
        <Text style={styles.value}>{session.category}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Schedule</Text>
        <Text style={styles.value}>{session.schedule}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Room</Text>
        <Text style={styles.value}>{session.room}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Seats</Text>
        <Text style={styles.value}>{session.seats}</Text>
      </View>

      <Text style={styles.descriptionLabel}>Description</Text>
      <Text style={styles.description}>{session.description}</Text>

      <View style={styles.buttonWrapper}>
        {booked ? (
          <Text style={styles.bookedText}>You have booked this session.</Text>
        ) : (
          <PrimaryButton
            title="Book Session"
            onPress={() => navigation.navigate('BookSession', { sessionId: session.id })}
          />
        )}
      </View>

      <View style={styles.secondaryActions}>
        <PrimaryButton
          title={checkingIn ? 'Checking in...' : 'Check In (within 200m)'}
          onPress={onCheckIn}
          disabled={checkingIn}
        />
        <View style={{ height: 10 }} />
        <PrimaryButton
          title={reminderId ? 'Cancel Reminder' : 'Set Reminder'}
          onPress={onToggleReminder}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 24, alignItems: 'center' },
  circle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  circleText: { color: '#FFFFFF', fontSize: 30, fontWeight: '700' },
  subject: { fontSize: 22, fontWeight: '700', color: '#1E2A3B', marginBottom: 4, textAlign: 'center' },
  tutor: { fontSize: 15, color: '#4B5563', marginBottom: 20, textAlign: 'center' },
  row: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  label: { fontSize: 14, fontWeight: '600', color: '#374151' },
  value: { fontSize: 14, color: '#111827', flexShrink: 1, textAlign: 'right' },
  descriptionLabel: { alignSelf: 'flex-start', marginTop: 16, marginBottom: 6, fontSize: 14, fontWeight: '600', color: '#374151' },
  description: { alignSelf: 'flex-start', fontSize: 14, color: '#374151', lineHeight: 20 },
  buttonWrapper: { width: '100%', marginTop: 24 },
  bookedText: { textAlign: 'center', fontSize: 15, fontWeight: '600', color: '#166534' },
  notFound: { textAlign: 'center', marginTop: 40, fontSize: 16, color: '#6B7280' },
  secondaryActions: { width: '100%', marginTop: 16 },
});