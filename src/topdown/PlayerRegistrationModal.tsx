import { Loader2, UserPlus } from 'lucide-react';
import { useState } from 'react';

export const REGISTRATION_ENDPOINT = 'https://formspree.io/f/moewpalp';
export const REGISTRATION_STORAGE_KEY = 'wait-did-i-registered-v1';

const CONSENT_TEXT =
  'I agree to share my name and email address with the game creator for player participation tracking and project communication.';

export interface StoredRegistration {
  registered: boolean;
  guest?: boolean;
  playerName?: string;
}

export function loadStoredRegistration(): StoredRegistration {
  try {
    const raw = localStorage.getItem(REGISTRATION_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as StoredRegistration;
  } catch {
    // ignore storage errors
  }
  return { registered: false };
}

interface PlayerRegistrationModalProps {
  onComplete: (playerName?: string, isGuest?: boolean) => void;
}

export function PlayerRegistrationModal({ onComplete }: PlayerRegistrationModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || success) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Please enter your player name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setError('Please check the consent box to continue.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(REGISTRATION_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          playerName: trimmedName,
          email: trimmedEmail,
          consent: true,
          consentText: CONSENT_TEXT,
          source: 'Wait, Did I? — Player Registration',
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error || 'Could not submit registration. Please try again.');
      }

      try {
        localStorage.setItem(
          REGISTRATION_STORAGE_KEY,
          JSON.stringify({ registered: true, playerName: trimmedName }),
        );
      } catch {
        // ignore storage errors
      }

      setSuccess(true);
      window.setTimeout(() => {
        onComplete(trimmedName, false);
      }, 1100);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error. Check your connection or continue as guest.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = () => {
    if (submitting) return;
    onComplete(undefined, true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#26170e] flex items-center justify-center p-4 overflow-y-auto">
      <div className="pixel-card max-w-md w-full rounded-2xl p-6 sm:p-7 animate-bubble">
        <div className="flex items-center gap-2 text-[#b84c35] font-pixel text-[9px] mb-2">
          <UserPlus className="w-4 h-4" />
          <span>WAIT, DID I? · PLAYER REGISTRATION</span>
        </div>

        <h1 className="font-pixel text-sm sm:text-base text-[#3d2618] leading-relaxed">
          Before Your Adventure Begins...
        </h1>
        <p className="font-retro text-xl text-[#6e4b30] mt-1.5 leading-snug">
          Tell us a little about yourself before entering the world of Wait, Did I?
        </p>

        {success ? (
          <div className="mt-5 rounded-xl bg-[#a7f3d0] border-2 border-[#065f46] p-4 text-center">
            <p className="font-pixel text-[10px] text-[#064e3b]">
              YOU&apos;RE ALL SET!
            </p>
            <p className="font-retro text-xl text-[#065f46] mt-1">
              Registration saved. Starting your adventure...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block font-pixel text-[8px] text-[#3d2618] mb-1.5"
              >
                PLAYER NAME *
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav"
                className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-2 font-retro text-xl text-[#2b1a10] focus:outline-none focus:ring-2 focus:ring-[#f5b841]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block font-pixel text-[8px] text-[#3d2618] mb-1.5"
              >
                EMAIL ADDRESS *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-2 font-retro text-xl text-[#2b1a10] focus:outline-none focus:ring-2 focus:ring-[#f5b841]"
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#e05a47] shrink-0"
              />
              <span className="font-retro text-lg text-[#4a3423] leading-snug">
                {CONSENT_TEXT}
              </span>
            </label>

            {error && (
              <div className="rounded-lg bg-[#fecaca] border-2 border-[#991b1b] px-3 py-2 font-retro text-lg text-[#7f1d1d]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="pixel-btn w-full py-3 rounded-xl bg-[#f5b841] hover:bg-[#ffc959] text-[#2b1a10] font-pixel text-[10px] inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  SUBMITTING...
                </>
              ) : (
                'START ADVENTURE →'
              )}
            </button>

            <button
              type="button"
              onClick={handleGuest}
              disabled={submitting}
              className="w-full py-2 font-retro text-lg text-[#6e4b30] hover:text-[#3d2618] underline underline-offset-4"
            >
              Continue as Guest (details won&apos;t be recorded)
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
