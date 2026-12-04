import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#241E1A] text-[#FDFBF7] shadow-xl border border-[#E2D6C3]/20 animate-fade-up"
        >
          {toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-[#E06D3B] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#8FB892] shrink-0" />
          )}
          <span className="text-sm font-medium">{toast.text}</span>
        </div>
      ))}
    </div>
  );
};
