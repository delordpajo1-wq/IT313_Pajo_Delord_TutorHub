import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FormField } from '@/components/FormField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useBookings } from '@/context/BookingsContext';
import { useAuth } from '@/context/AuthContext';
import { fetchSessions } from '@/services/sessionService';
import { RootStackParamList } from '@/navigation/types';
import { isValidStudentId, isValidTopic } from '@/utils/validation';
import { hasConflict } from '@/utils/conflict';

type Route = RouteProp<RootStackParamList, 'BookSession'>;
type Navigation = NativeStackNavigationProp<RootStackParamList>;

export function BookSessionScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Navigation>();
  const { bookSession, bookedIds } = useBookings();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [studentId, setStudentId] = useState(user?.studentId ?? '');
  const [topic, setTopic] = useState('');
  const [errors, setErrors] = useState<{ studentId?: string; topic?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const sessionsQuery = useQuery({
    queryKey: ['sessions'],
    queryFn: fetchSessions,
  });

  const targetSession = sessionsQuery.data?.find((s) => s.id === route.params.sessionId);

  const validate = () => {
    const nextErrors: { studentId?: string; topic?: string } = {};

    if (!isValidStudentId(studentId)) {
      nextErrors.studentId = 'Student ID must be exactly 10 digits.';
    }
    if (!isValidTopic(topic)) {
      nextErrors.topic = 'Topic must be at least 5 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    if (!targetSession) {
      Alert.alert('Session not found', 'Could not load this session.');
      return;
    }

    const bookedSessions = (sessionsQuery.data ?? []).filter((s) =>
      bookedIds.includes(s.id),
    );

    const conflict = hasConflict(targetSession, bookedSessions);
    if (conflict) {
      Alert.alert(
        'Schedule conflict',
        `This overlaps with ${conflict.subject} (${conflict.schedule}).`,
        [
          { text: 'Go back', style: 'cancel' },
          {
            text: 'Continue anyway',
            onPress: async () => {
              await submitBooking();
            },
          },
        ],
      );
      return;
    }

    await submitBooking();
  };

  const submitBooking = async () => {
    setSubmitting(true);
    try {
      await bookSession(route.params.sessionId, studentId, topic.trim());
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      Alert.alert('Booking confirmed', 'Your tutoring session has been booked.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Booking failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <FormField
          label="Student ID"
          value={studentId}
          onChangeText={setStudentId}
          error={errors.studentId}
          placeholder="10-digit student ID"
          keyboardType="number-pad"
        />
        <FormField
          label="Topic"
          value={topic}
          onChangeText={setTopic}
          error={errors.topic}
          placeholder="What do you need help with?"
        />

        <View style={styles.buttonWrapper}>
          <PrimaryButton
            title={submitting ? 'Booking...' : 'Confirm Booking'}
            onPress={onSubmit}
            disabled={submitting}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 24,
  },
  buttonWrapper: {
    marginTop: 8,
  },
});