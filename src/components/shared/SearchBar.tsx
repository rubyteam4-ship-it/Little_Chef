import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface SearchBarProps {
  initialValue?: string;
  onSearch?: (q: string) => void;
  variant?: 'hero' | 'compact';
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  initialValue = '',
  onSearch,
  variant = 'hero',
  className = '',
}) => {
  const [query, setQuery] = useState(initialValue);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(query.trim());
    } else {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  if (variant === 'compact') {
    return (
      <form onSubmit={handleSubmit} className={`relative flex items-center ${className}`}>
        <Search className="w-4 h-4 text-[#64584E] absolute left-3.5 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.nav.searchPlaceholder}
          className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F6F0E6] border border-[#E2D6C3] text-sm text-[#241E1A] placeholder:text-[#8B7D70] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/40 focus:border-[#E06D3B] transition-all"
        />
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-3xl sm:rounded-full bg-[#FDFBF7]/95 backdrop-blur-md shadow-xl border border-[#E2D6C3] ${className}`}
    >
      <div className="flex items-center flex-1 pl-4 pr-2 py-1.5">
        <Search className="w-5 h-5 text-[#E06D3B] shrink-0 mr-3" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.nav.searchPlaceholder}
          className="w-full bg-transparent text-[#241E1A] placeholder:text-[#8B7D70] text-sm sm:text-base focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#E06D3B] hover:bg-[#C85A28] text-white font-semibold text-sm transition-all shadow-md hover:shadow-lg cursor-pointer"
      >
        <Sparkles className="w-4 h-4" />
        <span>{t.home.heroSearchBtn}</span>
      </button>
    </form>
  );
};
