import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Booking } from '@/types/tutoring';
import {
  fetchUserBookings,
  createBooking,
  cancelBooking as cancelBookingService,
} from '@/services/bookingService';

type BookingsContextValue = {
  bookings: Booking[];
  bookedIds: number[];
  isLoading: boolean;
  error: string | null;
  isBooked: (sessionId: number) => boolean;
  bookSession: (sessionId: number, studentId: string, topic: string) => Promise<void>;
  cancelBooking: (sessionId: number) => Promise<void>;
  refresh: () => Promise<void>;
};

const BookingsContext = createContext<BookingsContextValue | undefined>(undefined);

export function BookingsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setBookings([]);
      setError(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const next = await fetchUserBookings(user.id);
      setBookings(next);
    } catch (err) {
      setBookings([]);
      setError(err instanceof Error ? err.message : 'Failed to load bookings.');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const bookedIds = bookings
    .filter((booking) => booking.status === 'booked')
    .map((booking) => booking.sessionId);

  const isBooked = useCallback(
    (sessionId: number) => bookedIds.includes(sessionId),
    [bookedIds],
  );

  const bookSession = useCallback(
    async (sessionId: number, _studentId: string, topic: string) => {
      if (!user) {
        throw new Error('You must be signed in to book.');
      }
      const created = await createBooking(user.id, sessionId, topic);
      setBookings((previous) => [created, ...previous]);
    },
    [user],
  );

  const cancelBooking = useCallback(
    async (sessionId: number) => {
      if (!user) {
        throw new Error('You must be signed in.');
      }
      const target = bookings.find(
        (booking) => booking.sessionId === sessionId && booking.status === 'booked',
      );
      if (!target) return;
      await cancelBookingService(target.id);
      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === target.id ? { ...booking, status: 'cancelled' } : booking,
        ),
      );
    },
    [user, bookings],
  );

  return (
    <BookingsContext.Provider
      value={{ bookings, bookedIds, isLoading, error, isBooked, bookSession, cancelBooking, refresh }}
    >
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings(): BookingsContextValue {
  const context = useContext(BookingsContext);
  if (!context) {
    throw new Error('useBookings must be used within a BookingsProvider');
  }
  return context;
}