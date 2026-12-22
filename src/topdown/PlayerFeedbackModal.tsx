import { Loader2, MessageSquareHeart, Star, X } from 'lucide-react';
import { useState } from 'react';

export const FEEDBACK_ENDPOINT = 'https://formspree.io/f/xpproalb';

interface PlayerFeedbackModalProps {
  defaultName?: string;
  onClose: () => void;
}

export function PlayerFeedbackModal({
  defaultName = '',
  onClose,
}: PlayerFeedbackModalProps) {
  const [name, setName] = useState(defaultName);
  const [rating, setRating] = useState(0);
  const [enjoyedMost, setEnjoyedMost] = useState('');
  const [confusing, setConfusing] = useState('');
  const [bugs, setBugs] = useState('');
  const [favoriteLevel, setFavoriteLevel] = useState('');
  const [improvements, setImprovements] = useState('');
  const [suggestions, setSuggestions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || success) return;

    if (rating < 1 || rating > 5) {
      setError('Please select an overall experience rating (1 to 5 stars).');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          playerName: name.trim() || 'Anonymous',
          overallRating: `${rating}/5`,
          enjoyedMost: enjoyedMost.trim(),
          confusingOrDifficult: confusing.trim(),
          bugsEncountered: bugs.trim(),
          favoriteLevel,
          improvements: improvements.trim(),
          additionalSuggestions: suggestions.trim(),
          source: 'Wait, Did I? — Chapter 1 Feedback',
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error || 'Could not send feedback. Please try again.');
      }

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error while sending feedback. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1a100a]/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="pixel-card max-w-lg w-full rounded-2xl p-6 animate-bubble my-6">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-[#b84c35] font-pixel text-[9px]">
            <MessageSquareHeart className="w-4 h-4" />
            <span>PLAYER FEEDBACK</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#3d2618] hover:text-[#b84c35]"
            aria-label="Close feedback"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 className="font-pixel text-sm text-[#3d2618] leading-relaxed">
          Help Us Make the Next Adventure Better!
        </h2>
        <p className="font-retro text-xl text-[#6e4b30] mt-1">
          You&apos;ve experienced the adventure. Tell us what you think!
        </p>

        {success ? (
          <div className="mt-5 rounded-xl bg-[#a7f3d0] border-2 border-[#065f46] p-5 text-center">
            <p className="font-pixel text-[10px] text-[#064e3b]">THANK YOU!</p>
            <p className="font-retro text-2xl text-[#065f46] mt-1">
              Your feedback helps shape Chapter 2.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 pixel-btn px-6 py-2 rounded-lg bg-[#fff4dc] font-pixel text-[9px] text-[#3d2618]"
            >
              BACK TO GAME
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3 max-h-[65vh] overflow-y-auto pr-1">
            <div>
              <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                OVERALL EXPERIENCE *
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-1"
                    aria-label={`Rate ${s} stars`}
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        rating >= s
                          ? 'text-[#f59e0b] fill-[#f59e0b]'
                          : 'text-[#b5a38d]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                  PLAYER NAME (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-1.5 font-retro text-lg text-[#2b1a10]"
                />
              </div>
              <div>
                <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                  FAVORITE LEVEL
                </label>
                <select
                  value={favoriteLevel}
                  onChange={(e) => setFavoriteLevel(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-2 py-1.5 font-retro text-lg text-[#2b1a10]"
                >
                  <option value="">Select...</option>
                  <option value="Level 1 - Leaving Home">Level 1 - Leaving Home</option>
                  <option value="Level 2 - Hotel Checkout">Level 2 - Hotel Checkout</option>
                  <option value="Level 3 - Scooty Breakdown">Level 3 - Scooty Breakdown</option>
                  <option value="Level 4 - Bus Journey">Level 4 - Bus Journey</option>
                  <option value="Level 5 - Home Again">Level 5 - Home Again</option>
                  <option value="Level 6 - Getting the Scooty Back">Level 6 - Getting the Scooty Back</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                WHAT DID YOU ENJOY MOST?
              </label>
              <textarea
                rows={2}
                value={enjoyedMost}
                onChange={(e) => setEnjoyedMost(e.target.value)}
                className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-1.5 font-retro text-lg text-[#2b1a10]"
              />
            </div>

            <div>
              <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                WAS ANYTHING CONFUSING OR DIFFICULT?
              </label>
              <textarea
                rows={2}
                value={confusing}
                onChange={(e) => setConfusing(e.target.value)}
                className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-1.5 font-retro text-lg text-[#2b1a10]"
              />
            </div>

            <div>
              <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                DID YOU ENCOUNTER ANY BUGS?
              </label>
              <textarea
                rows={2}
                value={bugs}
                onChange={(e) => setBugs(e.target.value)}
                className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-1.5 font-retro text-lg text-[#2b1a10]"
              />
            </div>

            <div>
              <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                WHAT WOULD YOU LIKE TO SEE IMPROVED?
              </label>
              <textarea
                rows={2}
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-1.5 font-retro text-lg text-[#2b1a10]"
              />
            </div>

            <div>
              <label className="block font-pixel text-[8px] text-[#3d2618] mb-1">
                ADDITIONAL SUGGESTIONS
              </label>
              <textarea
                rows={2}
                value={suggestions}
                onChange={(e) => setSuggestions(e.target.value)}
                className="w-full rounded-lg border-2 border-[#3d2618] bg-[#fffaf0] px-3 py-1.5 font-retro text-lg text-[#2b1a10]"
              />
            </div>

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
                  SENDING...
                </>
              ) : (
                'SEND FEEDBACK'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
