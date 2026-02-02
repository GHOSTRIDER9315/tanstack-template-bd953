import { useState } from 'react';
import { Check, X, ChevronRight, RotateCcw, Trophy } from 'lucide-react';

export interface QuizQuestion {
  question: string;
  options: string[];
  correct: string;
  explanation: string;
}

interface QuizViewProps {
  quiz: QuizQuestion[];
  onClose?: () => void;
}

export const QuizView = ({ quiz, onClose }: QuizViewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<number>>(new Set());
  const [isComplete, setIsComplete] = useState(false);

  const currentQuestion = quiz[currentIndex];
  const progress = ((currentIndex + 1) / quiz.length) * 100;

  const handleAnswer = (answer: string) => {
    if (showResult || answeredQuestions.has(currentIndex)) return;

    setSelectedAnswer(answer);
    setShowResult(true);

    const isCorrect = answer.charAt(0) === currentQuestion.correct;
    if (isCorrect) {
      setScore(score + 1);
    }

    setAnsweredQuestions(new Set([...answeredQuestions, currentIndex]));
  };

  const goToNext = () => {
    if (currentIndex < quiz.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setIsComplete(true);
    }
  };

  const resetQuiz = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);
    setAnsweredQuestions(new Set());
    setIsComplete(false);
  };

  const getOptionStyle = (option: string) => {
    if (!showResult) {
      return 'border-gray-600 bg-gray-800/50 hover:border-purple-500/50 hover:bg-gray-800';
    }

    const optionLetter = option.charAt(0);
    const isCorrect = optionLetter === currentQuestion.correct;
    const isSelected = option === selectedAnswer;

    if (isCorrect) {
      return 'border-green-500 bg-green-500/20';
    }
    if (isSelected && !isCorrect) {
      return 'border-red-500 bg-red-500/20';
    }
    return 'border-gray-700 bg-gray-800/30 opacity-50';
  };

  if (quiz.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        No quiz questions available
      </div>
    );
  }

  if (isComplete) {
    const percentage = Math.round((score / quiz.length) * 100);
    const getMessage = () => {
      if (percentage >= 90) return { text: 'Excellent!', color: 'text-green-400' };
      if (percentage >= 70) return { text: 'Great job!', color: 'text-blue-400' };
      if (percentage >= 50) return { text: 'Good effort!', color: 'text-yellow-400' };
      return { text: 'Keep studying!', color: 'text-orange-400' };
    };
    const message = getMessage();

    return (
      <div className="w-full max-w-2xl mx-auto text-center">
        <div className="p-8 border rounded-2xl bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-purple-500/20">
          <Trophy className="w-16 h-16 mx-auto mb-4 text-yellow-400" />
          <h2 className={`text-3xl font-bold mb-2 ${message.color}`}>{message.text}</h2>
          <p className="mb-6 text-gray-400">You completed the quiz!</p>

          <div className="p-6 mb-6 rounded-xl bg-gray-800/50">
            <div className="text-5xl font-bold text-white">{score}/{quiz.length}</div>
            <div className="mt-2 text-gray-400">Questions Correct</div>
            <div className="mt-4">
              <div className="h-4 overflow-hidden rounded-full bg-gray-700/50">
                <div
                  className={`h-full transition-all duration-500 ${
                    percentage >= 70 ? 'bg-green-500' : percentage >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <div className="mt-2 text-2xl font-semibold text-white">{percentage}%</div>
            </div>
          </div>

          <button
            onClick={resetQuiz}
            className="flex items-center gap-2 px-6 py-3 mx-auto text-white transition-colors bg-purple-600 rounded-lg hover:bg-purple-700"
          >
            <RotateCcw className="w-5 h-5" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2 text-sm text-gray-400">
          <span>Question {currentIndex + 1} of {quiz.length}</span>
          <span className="flex items-center gap-1 text-green-400">
            Score: {score}/{answeredQuestions.size}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-gray-700/50">
          <div
            className="h-full transition-all duration-300 bg-gradient-to-r from-purple-500 to-pink-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="p-6 mb-6 border rounded-2xl bg-gray-800/50 border-purple-500/20">
        <h3 className="text-xl font-medium text-white">{currentQuestion.question}</h3>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {currentQuestion.options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleAnswer(option)}
            disabled={showResult}
            className={`w-full p-4 text-left transition-all duration-200 border rounded-xl ${getOptionStyle(option)}`}
          >
            <div className="flex items-center gap-3">
              <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-gray-700/50 text-sm font-medium text-gray-300">
                {option.charAt(0)}
              </span>
              <span className="text-white">{option.slice(3)}</span>
              {showResult && option.charAt(0) === currentQuestion.correct && (
                <Check className="w-5 h-5 ml-auto text-green-400" />
              )}
              {showResult && option === selectedAnswer && option.charAt(0) !== currentQuestion.correct && (
                <X className="w-5 h-5 ml-auto text-red-400" />
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Explanation */}
      {showResult && (
        <div className="p-4 mt-6 border rounded-xl bg-blue-900/20 border-blue-500/20">
          <h4 className="mb-2 font-medium text-blue-400">Explanation</h4>
          <p className="text-gray-300">{currentQuestion.explanation}</p>
        </div>
      )}

      {/* Next button */}
      {showResult && (
        <div className="flex justify-end mt-6">
          <button
            onClick={goToNext}
            className="flex items-center gap-2 px-6 py-3 text-white transition-colors bg-purple-600 rounded-lg hover:bg-purple-700"
          >
            {currentIndex === quiz.length - 1 ? 'See Results' : 'Next Question'}
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};
