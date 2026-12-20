import React, { useMemo } from 'react';
import { Code2, Flame, Layers, Skull } from 'lucide-react';

interface WelcomeScreenProps {
  copiumLevel: number;
  onSelectPrompt: (prompt: string) => void;
}

const SUGGESTIONS = [
  {
    text: 'Write a clean Python function to sort a list',
    icon: Code2,
  },
  {
    text: 'Why are all 6 Copium models the same?',
    icon: Layers,
  },
  {
    text: 'Should I study tonight or scroll TikTok?',
    icon: Flame,
  },
  {
    text: 'You are so dumb (dare me)',
    icon: Skull,
  },
];

const SUBTITLES = [
  'How can I confidently mislead you today?',
  'Ask for code, get pure unfiltered chaos.',
  'Running on 0.14 braincells and infinite vibes.',
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  copiumLevel,
  onSelectPrompt,
}) => {
  const subtitle = useMemo(() => {
    if (copiumLevel >= 85) return 'Copium tank pressurized. Reality filter disabled.';
    return SUBTITLES[Math.floor(Math.random() * SUBTITLES.length)];
  }, [copiumLevel]);

  return (
    <div className="welcome-container">
      <div className="welcome-heading-wrap">
        <h1 className="welcome-greeting">Hello, Human</h1>
        <p className="welcome-subtitle">{subtitle}</p>
      </div>

      <div className="suggestion-grid">
        {SUGGESTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.text}
              className="suggestion-card"
              onClick={() => onSelectPrompt(item.text)}
            >
              <span className="suggestion-card-text">{item.text}</span>
              <span className="suggestion-card-icon">
                <Icon size={17} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
