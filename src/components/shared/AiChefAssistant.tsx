import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, ChefHat, Send, Sparkles, X, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { askAiChef } from '../../lib/aiAssistant';
import type { Recipe } from '../../types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'chef';
  text: string;
  recipes?: Recipe[];
}

export const AiChefAssistantPanel: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { recipes, setAiDrawerOpen } = useApp();
  const { language, localize, t } = useLanguage();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'chef',
      text: t.ai.subtitle,
    },
  ]);

  const sendQuery = (raw: string) => {
    const text = raw.trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
    };
    const reply = askAiChef(text, recipes, language);
    const chefMsg: ChatMessage = {
      id: `c-${Date.now() + 1}`,
      sender: 'chef',
      text: reply.message,
      recipes: reply.suggestedRecipes,
    };

    setMessages((prev) => [...prev, userMsg, chefMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuery(input);
  };

  return (
    <div
      className={`flex flex-col ${
        embedded
          ? 'bg-[#FDFBF7] border border-[#E2D6C3] rounded-3xl shadow-lg overflow-hidden'
          : 'h-full bg-[#FDFBF7]'
      }`}
    >
      <div className="px-5 py-4 bg-[#241E1A] text-[#FDFBF7] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#E06D3B] flex items-center justify-center">
            <ChefHat className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold">{t.ai.title}</h3>
            <p className="text-xs text-[#E2D6C3]">{t.brand.tagline}</p>
          </div>
        </div>
        {!embedded && (
          <button
            type="button"
            onClick={() => setAiDrawerOpen(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
            aria-label="Close AI Assistant"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Prompt Chips */}
      <div className="px-4 py-3 bg-[#F6F0E6] border-b border-[#E2D6C3] flex flex-wrap gap-1.5">
        {t.ai.prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => sendQuery(prompt)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FDFBF7] hover:bg-[#E06D3B] hover:text-white border border-[#E2D6C3] text-xs font-medium text-[#241E1A] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#E06D3B] group-hover:text-white" />
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${embedded ? 'max-h-80' : ''}`}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-[#E06D3B] text-white rounded-br-sm'
                  : 'bg-[#F6F0E6] text-[#241E1A] border border-[#E2D6C3] rounded-bl-sm'
              }`}
            >
              {msg.sender === 'chef' && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5F7A61] mb-1">
                  <Bot className="w-3.5 h-3.5" />
                  <span>Little_Chef AI</span>
                </div>
              )}
              <p>{msg.text}</p>
              {msg.recipes && msg.recipes.length > 0 && (
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {msg.recipes.map((rec) => (
                    <Link
                      key={rec.id}
                      to={`/recipe/${rec.slug}`}
                      onClick={() => !embedded && setAiDrawerOpen(false)}
                      className="flex items-center gap-3 p-2 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#E06D3B] transition-colors"
                    >
                      <img
                        src={rec.image}
                        alt={localize(rec.title)}
                        className="w-12 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-xs text-[#241E1A] truncate">
                          {localize(rec.title)}
                        </p>
                        <p className="text-[11px] text-[#64584E] flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-[#E06D3B]" />
                          {rec.totalTimeMinutes} {t.recipe.minutes} · {rec.nutrition.calories} {t.recipe.kcal}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 bg-[#F6F0E6] border-t border-[#E2D6C3] flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.ai.placeholder}
          className="flex-1 px-4 py-2.5 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-sm text-[#241E1A] placeholder:text-[#8B7D70] focus:outline-none focus:ring-2 focus:ring-[#E06D3B]/40"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#5F7A61] hover:bg-[#475E49] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{t.ai.send}</span>
        </button>
      </form>
    </div>
  );
};

export const AiChefDrawer: React.FC = () => {
  const { aiDrawerOpen, setAiDrawerOpen } = useApp();
  if (!aiDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#241E1A]/50 backdrop-blur-xs">
      <div
        className="flex-1"
        onClick={() => setAiDrawerOpen(false)}
        aria-hidden="true"
      />
      <div className="w-full max-w-md h-full shadow-2xl animate-fade-up">
        <AiChefAssistantPanel />
      </div>
    </div>
  );
};
