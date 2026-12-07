'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';

export interface HumanCheckValue {
  a: number;
  b: number;
  answer: string;
  honeypot: string;
  verified: boolean;
}

interface Props {
  onChange: (val: HumanCheckValue) => void;
}

function makeChallenge() {
  const a = Math.floor(Math.random() * 9) + 2; // 2..10
  const b = Math.floor(Math.random() * 8) + 1; // 1..8
  return { a, b };
}

export default function HumanCheck({ onChange }: Props) {
  const [nums, setNums] = useState<{ a: number; b: number }>({ a: 4, b: 3 });
  const [answer, setAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    const fresh = makeChallenge();
    setNums(fresh);
    onChange({
      a: fresh.a,
      b: fresh.b,
      answer: '',
      honeypot: '',
      verified: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateAnswer(nextAnswer: string) {
    setAnswer(nextAnswer);
    const parsed = Number(nextAnswer.trim());
    onChange({
      a: nums.a,
      b: nums.b,
      answer: nextAnswer.trim(),
      honeypot,
      verified: nextAnswer.trim().length > 0 && parsed === nums.a + nums.b && honeypot === '',
    });
  }

  function refresh() {
    const fresh = makeChallenge();
    setNums(fresh);
    setAnswer('');
    onChange({
      a: fresh.a,
      b: fresh.b,
      answer: '',
      honeypot,
      verified: false,
    });
  }

  const isSolved = answer.trim().length > 0 && Number(answer.trim()) === nums.a + nums.b;

  return (
    <div className="rounded-xl border border-kisahomi-forest/15 bg-kisahomi-cream/80 p-3.5">
      {/* Hidden anti-bot honeypot field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="ksh-website-hp">Leave this field empty</label>
        <input
          id="ksh-website-hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => {
            setHoneypot(e.target.value);
            onChange({
              a: nums.a,
              b: nums.b,
              answer: answer.trim(),
              honeypot: e.target.value,
              verified: false,
            });
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck
            className={`h-4 w-4 ${isSolved ? 'text-kisahomi-leaf' : 'text-kisahomi-forest'}`}
          />
          <span className="text-xs font-semibold text-kisahomi-forest">
            Security Check: What is {nums.a} + {nums.b}?
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            required
            placeholder="Answer"
            aria-label="Human verification sum"
            value={answer}
            onChange={(e) => updateAnswer(e.target.value)}
            className="w-20 rounded-lg border border-kisahomi-forest/20 bg-white px-2.5 py-1.5 text-center text-xs font-bold text-kisahomi-forest outline-none focus:border-kisahomi-leaf"
          />
          <button
            type="button"
            onClick={refresh}
            title="New challenge"
            className="rounded-lg border border-kisahomi-forest/15 bg-white p-1.5 text-kisahomi-muted hover:text-kisahomi-forest"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
