import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../src/App';
import { db } from '../src/db/db';
import { loginUserById, logoutUser, signInOrCreateUser } from '../src/db/auth';

beforeEach(async () => {
  await db.entries.clear();
  await db.employers.clear();
  await db.settings.clear();
  await db.clips.clear();
  await db.users.clear();
});

describe('simple local login system', () => {
  it('shows the login screen on first visit and lets a worker sign in', async () => {
    render(<App />);
    expect(await screen.findByText(/sign in to your khata/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'Chethan' } });
    fireEvent.click(screen.getByRole('button', { name: /open my khata/i }));

    expect(await screen.findByText(/what did you work on today/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /switch account/i })).toHaveTextContent('Chethan');
  });

  it('isolates ledgers per user and preserves data when switching accounts', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText(/your name/i), { target: { value: 'Chethan' } });
    fireEvent.click(screen.getByRole('button', { name: /open my khata/i }));

    // Log an entry as Chethan
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'Aaj Ramesh ke site pe 700 rupaye kaam kiya' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));
    await waitFor(async () => expect(await db.entries.count()).toBe(1));
    expect(await screen.findByTestId('owed-total')).toHaveTextContent('₹700');

    // Switch to Raviksh -> sees fresh ₹0 ledger
    fireEvent.click(screen.getByRole('button', { name: /switch account/i }));
    expect(await screen.findByText(/saved accounts on this phone/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'Raviksh' } });
    fireEvent.click(screen.getByRole('button', { name: /open my khata/i }));
    expect(await screen.findByText(/what did you work on today/i)).toBeInTheDocument();
    expect(screen.queryByTestId('owed-total')).toBeNull();

    // Log out and tap Chethan card -> restores ₹700
    fireEvent.click(screen.getByRole('button', { name: /switch account/i }));
    fireEvent.click(await screen.findByRole('button', { name: /open chethan/i }));
    expect(await screen.findByTestId('owed-total')).toHaveTextContent('₹700');
  });

  it('enforces an optional 4-digit PIN when locked', async () => {
    const res = await signInOrCreateUser({ name: 'Raju', pin: '4321' });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    await logoutUser();
    const bad = await loginUserById(res.user.id, '0000');
    expect(bad).toEqual({ ok: false, error: 'wrong_pin' });

    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /unlock raju/i }));
    fireEvent.change(screen.getByLabelText(/raju pin/i), { target: { value: '0000' } });
    fireEvent.click(screen.getByRole('button', { name: /open →/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/wrong pin/i);

    fireEvent.change(screen.getByLabelText(/raju pin/i), { target: { value: '4321' } });
    fireEvent.click(screen.getByRole('button', { name: /open →/i }));
    expect(await screen.findByText(/what did you work on today/i)).toBeInTheDocument();
  });

  it('allows setting and clearing a PIN inside Settings', async () => {
    await signInOrCreateUser({ name: 'Chethan' });
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /^settings$/i }));
    fireEvent.change(await screen.findByLabelText(/update 4-digit pin/i), { target: { value: '1234' } });
    const saveButtons = screen.getAllByRole('button', { name: /^save$/i });
    fireEvent.click(saveButtons[0]);
    expect(await screen.findByText(/pin updated/i)).toBeInTheDocument();
    expect(await screen.findByText(/4-digit pin active/i)).toBeInTheDocument();
  });
});
