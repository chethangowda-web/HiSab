import { useState, type FormEvent } from 'react';
import type { User } from '../domain/types';
import type { AuthResult } from '../db/auth';
import { useApp } from './AppContext';
import Avatar from './Avatar';
import Orb from './Orb';

function authErrorMessage(error: Extract<AuthResult, { ok: false }>['error'], t: ReturnType<typeof useApp>['t']): string {
  switch (error) {
    case 'name_required':
      return t.loginErrName;
    case 'invalid_pin':
      return t.loginErrInvalidPin;
    case 'pin_required':
      return t.loginErrPinRequired;
    case 'wrong_pin':
      return t.loginErrWrongPin;
    default:
      return t.loginErrWrongPin;
  }
}

function QuickUserCard({ user }: { user: User }) {
  const { t, loginSavedUser } = useApp();
  const [askPin, setAskPin] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const attempt = async (pinValue: string) => {
    setBusy(true);
    setError('');
    const res = await loginSavedUser(user.id, pinValue);
    setBusy(false);
    if (!res.ok) {
      if (res.error === 'pin_required') setAskPin(true);
      setError(authErrorMessage(res.error, t));
    }
  };

  return (
    <li className="well flex flex-col gap-2.5 p-3">
      <div className="flex items-center gap-3">
        <Avatar name={user.name} size="h-11 w-11 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-extrabold text-[#F5F3FA]">{user.name}</p>
          <p className="text-xs text-[#9E97B5]">
            {user.phone ? `${user.phone} · ` : ''}
            {user.pinHash ? `🔒 ${t.pinLockedLabel}` : t.pinNoneLabel}
          </p>
        </div>
        {!askPin && (
          <button
            type="button"
            disabled={busy}
            aria-label={user.pinHash ? `Unlock ${user.name}` : `Open ${user.name}`}
            onClick={() => (user.pinHash ? setAskPin(true) : void attempt(''))}
            className="btn btn-primary h-10 px-4 text-xs"
          >
            {user.pinHash ? '🔒 Unlock' : 'Open →'}
          </button>
        )}
      </div>

      {askPin && (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            void attempt(pin);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(ev) => setPin(ev.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder={t.enterPinPrompt}
            aria-label={`${user.name} PIN`}
            className="input h-11 flex-1 text-center text-base font-bold tracking-[0.35em]"
          />
          <button type="submit" disabled={busy} className="btn btn-primary h-11 px-4 text-xs">
            Open →
          </button>
          <button
            type="button"
            onClick={() => {
              setAskPin(false);
              setPin('');
              setError('');
            }}
            className="glass-circle h-11 w-11 text-sm text-[#ABA5BD]"
          >
            ✕
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs font-semibold text-[#FB7185]">
          {error}
        </p>
      )}
    </li>
  );
}

export default function LoginScreen() {
  const { t, users, loginOrCreate } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    setError('');
    const res = await loginOrCreate({ name, phone, pin });
    setBusy(false);
    if (!res.ok) setError(authErrorMessage(res.error, t));
  };

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pb-8 pt-2">
      <div className="flex flex-col items-center pt-1 text-center">
        <div className="relative h-28 w-28">
          <Orb size={112} mood="idle" />
        </div>
        <h2 className="mt-1 text-2xl font-black tracking-tight text-white">{t.loginTitle}</h2>
        <p className="mt-1 max-w-xs text-sm text-[#ABA5BD]">{t.loginSub}</p>
      </div>

      {users.length > 0 && (
        <section className="card flex flex-col gap-2.5 p-4">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#9E97B5]">{t.savedAccountsTitle}</h3>
          <ul className="flex flex-col gap-2">
            {users.map((u) => (
              <QuickUserCard key={u.id} user={u} />
            ))}
          </ul>
        </section>
      )}

      <section className="card flex flex-col gap-3 p-4">
        <h3 className="text-base font-extrabold text-[#F5F3FA]">{t.newAccountTitle}</h3>
        <form onSubmit={(ev) => void onSubmit(ev)} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold text-[#ABA5BD]">{t.yourName}</span>
            <input
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              placeholder="e.g. Chethan"
              aria-label={t.yourName}
              autoComplete="name"
              className="input h-12 text-base font-semibold"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[#ABA5BD]">{t.phoneOptional}</span>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(ev) => setPhone(ev.target.value)}
                placeholder="98XXXXXXXX"
                aria-label={t.phoneOptional}
                className="input h-12 text-sm font-semibold"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[#ABA5BD]">{t.pinOptional}</span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(ev) => setPin(ev.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder={t.pinPlaceholder}
                aria-label={t.pinOptional}
                className="input h-12 text-center text-sm font-bold tracking-[0.25em]"
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/12 px-3 py-2 text-xs font-semibold text-[#FDA4AF]">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn btn-primary h-12 text-base font-extrabold">
            {t.openKhataBtn}
          </button>
        </form>
      </section>
    </div>
  );
}
