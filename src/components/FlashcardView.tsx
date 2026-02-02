import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Check, X } from 'lucide-react';

export interface Flashcard {
  front: string;
  back: string;
}

interface FlashcardViewProps {
  flashcards: Flashcard[];
  onClose?: () => void;
}

export const FlashcardView = ({ flashcards, onClose }: FlashcardViewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownCards, setKnownCards] = useState<Set<number>>(new Set());
  const [unknownCards, setUnknownCards] = useState<Set<number>>(new Set());

  const currentCard = flashcards[currentIndex];
  const progress = ((currentIndex + 1) / flashcards.length) * 100;

  const goToNext = () => {
    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
    }
  };

  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setIsFlipped(false);
    }
  };

  const markAsKnown = () => {
    setKnownCards(new Set([...knownCards, currentIndex]));
    unknownCards.delete(currentIndex);
    setUnknownCards(new Set(unknownCards));
    goToNext();
  };

  const markAsUnknown = () => {
    setUnknownCards(new Set([...unknownCards, currentIndex]));
    knownCards.delete(currentIndex);
    setKnownCards(new Set(knownCards));
    goToNext();
  };

  const resetProgress = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setKnownCards(new Set());
    setUnknownCards(new Set());
  };

  if (flashcards.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        No flashcards available
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2 text-sm text-gray-400">
          <span>Card {currentIndex + 1} of {flashcards.length}</span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-green-400">
              <Check className="w-4 h-4" /> {knownCards.size}
            </span>
            <span className="flex items-center gap-1 text-red-400">
              <X className="w-4 h-4" /> {unknownCards.size}
            </span>
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-gray-700/50">
          <div
            className="h-full transition-all duration-300 bg-gradient-to-r from-purple-500 to-pink-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Flashcard */}
      <div
        className="relative h-64 cursor-pointer perspective-1000"
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div
          className={`absolute inset-0 w-full h-full transition-transform duration-500 preserve-3d ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0)',
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 flex items-center justify-center p-6 border rounded-2xl bg-gradient-to-br from-purple-900/50 to-pink-900/50 border-purple-500/20 backface-hidden"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className="text-center">
              <span className="mb-2 text-xs font-medium tracking-wider text-purple-400 uppercase">
                Question
              </span>
              <p className="text-xl font-medium text-white">{currentCard.front}</p>
              <p className="mt-4 text-sm text-gray-400">Click to reveal answer</p>
            </div>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 flex items-center justify-center p-6 border rounded-2xl bg-gradient-to-br from-green-900/50 to-teal-900/50 border-green-500/20"
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            <div className="text-center">
              <span className="mb-2 text-xs font-medium tracking-wider text-green-400 uppercase">
                Answer
              </span>
              <p className="text-xl font-medium text-white">{currentCard.back}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between mt-6">
        <button
          onClick={goToPrev}
          disabled={currentIndex === 0}
          className="flex items-center gap-1 px-4 py-2 text-gray-300 transition-colors rounded-lg bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-5 h-5" />
          Previous
        </button>

        <div className="flex gap-2">
          <button
            onClick={markAsUnknown}
            className="flex items-center gap-1 px-4 py-2 text-white transition-colors rounded-lg bg-red-600/80 hover:bg-red-600"
          >
            <X className="w-4 h-4" />
            Still Learning
          </button>
          <button
            onClick={markAsKnown}
            className="flex items-center gap-1 px-4 py-2 text-white transition-colors rounded-lg bg-green-600/80 hover:bg-green-600"
          >
            <Check className="w-4 h-4" />
            Got It!
          </button>
        </div>

        <button
          onClick={goToNext}
          disabled={currentIndex === flashcards.length - 1}
          className="flex items-center gap-1 px-4 py-2 text-gray-300 transition-colors rounded-lg bg-gray-800/50 hover:bg-gray-700/50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Reset button */}
      <div className="flex justify-center mt-4">
        <button
          onClick={resetProgress}
          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-400 transition-colors hover:text-gray-300"
        >
          <RotateCcw className="w-4 h-4" />
          Start Over
        </button>
      </div>
    </div>
  );
};
