import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  size?: 'sm' | 'md';
  interactive?: boolean;
  onChange?: (val: number) => void;
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  size = 'sm',
  interactive = false,
  onChange,
}) => {
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';

  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rating ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange?.(star)}
            className={`${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} p-0.5`}
            aria-label={interactive ? `Rate ${star} stars` : undefined}
          >
            <Star
              className={`${iconClass} ${
                filled ? 'fill-[#E06D3B] text-[#E06D3B]' : 'text-[#D4C7B4]'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};
