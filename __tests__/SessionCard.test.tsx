import React from 'react';
import { render } from '@testing-library/react-native';
import { SessionCard } from '@/components/SessionCard';
import { SAMPLE_SESSIONS } from '@/data/sessions';

describe('SessionCard', () => {
  it('renders subject and tutor', async () => {
    const session = SAMPLE_SESSIONS[0];
    const { getByText } = await render(<SessionCard session={session} />);
    expect(getByText(session.subject)).toBeTruthy();
    expect(getByText(`${session.tutor} · ${session.course}`)).toBeTruthy();
  });

  it('shows booked badge when booked', async () => {
    const session = SAMPLE_SESSIONS[0];
    const { getByText } = await render(<SessionCard session={session} booked />);
    expect(getByText('Booked')).toBeTruthy();
  });
});