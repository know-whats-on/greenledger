import React from 'react';

export function Footer() {
  return (
    <div className="fixed bottom-0 left-0 w-full z-50 bg-bg-deep/90 backdrop-blur-xl border-t border-border-green px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-center text-xs text-text-secondary shadow-[0_-10px_30px_rgba(0,0,0,0.4)]">
      Created for 🌏 with 💚 by <a href="https://knowwhatson.com" target="_blank" rel="noopener noreferrer" className="text-green-primary font-bold hover:text-green-400 hover:underline transition-colors">What's On!</a>
    </div>
  );
}