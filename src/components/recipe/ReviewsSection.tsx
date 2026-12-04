import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { StarRating } from '../shared/StarRating';

export const ReviewsSection: React.FC<{ recipeId: string }> = ({ recipeId }) => {
  const { reviews, addReview } = useApp();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const recipeReviews = reviews.filter((r) => r.recipeId === recipeId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !comment.trim()) return;
    setSubmitting(true);
    await addReview(recipeId, rating, comment.trim());
    setComment('');
    setRating(5);
    setSubmitting(false);
  };

  return (
    <section className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-2.5">
        <MessageSquare className="w-5 h-5 text-[#E06D3B]" />
        <h2 className="font-display text-2xl font-bold text-[#241E1A]">
          {t.recipe.reviewsTitle} ({recipeReviews.length})
        </h2>
      </div>

      {user ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[#241E1A]">{t.recipe.writeReview}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#64584E]">{t.recipe.yourRating}:</span>
              <StarRating rating={rating} size="md" interactive onChange={setRating} />
            </div>
          </div>

          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t.recipe.yourComment}
            className="w-full px-4 py-3 rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm text-[#241E1A] placeholder:text-[#8B7D70] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/35"
          />

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{t.recipe.submitReview}</span>
          </button>
        </form>
      ) : (
        <div className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#64584E]">{t.recipe.loginToReview}</p>
          <Link
            to="/auth"
            className="px-5 py-2 rounded-full bg-[#241E1A] hover:bg-[#E06D3B] text-white text-xs font-semibold transition-colors"
          >
            {t.nav.login}
          </Link>
        </div>
      )}

      {recipeReviews.length === 0 ? (
        <p className="text-sm text-[#64584E] italic">{t.recipe.noReviews}</p>
      ) : (
        <div className="space-y-3">
          {recipeReviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-2xl bg-[#FDFBF7] border border-[#E2D6C3] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#5F7A61] text-white text-xs font-bold flex items-center justify-center">
                    {rev.userName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#241E1A]">{rev.userName}</p>
                    <p className="text-[11px] text-[#8B7D70]">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <StarRating rating={rev.rating} size="sm" />
              </div>
              <p className="text-sm text-[#64584E] leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
