import { TutoringSession } from '@/types/tutoring';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: undefined;
  SessionDetails: { sessionId: number };
  BookSession: { sessionId: number };
};

export type MainTabParamList = {
  Sessions: undefined;
  'My Bookings': undefined;
  Profile: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}