// After a mission: stars and leaves, the planet card, a bonus quiz question and (the first time) a prize.
import { useEffect, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { speak, stopSpeaking } from '../../audio/speech';
import type { Kid } from '../../core/types';
import { kidGrade } from '../../core/useRound';
import { Confetti } from '../../ui/Confetti';
import { ItemArt } from '../../ui/ItemArt';
import { Cosmo } from '../art/Characters';
import { Starfield } from '../art/Starfield';
import { LEVEL_BY_ID, type QuizQ } from '../levels';
import { awardQuiz, QUIZ_BONUS, type MissionResult } from '../progress';
import { cardSpeech, PlanetCardView } from './PlanetCards';

type Step = 'stars' | 'card' | 'quiz' | 'prize';

function useCountUp(to: number, ms = 1200) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setV(Math.round(to * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return v;
}

export function MissionReport({ kid, result, onNext, onAgain, onMap }: {
  kid: Kid; result: MissionResult; onNext: () => void; onAgain: () => void; onMap: () => void;
}) {
  const level = LEVEL_BY_ID[result.level];
  const grade = kidGrade(kid, 'science');
  const quiz: QuizQ = grade === 'PK' || grade === 'K' || grade === '1' ? level.quiz.young : level.quiz.old;
  const [order] = useState(() => quiz.options.map((_, k) => k).sort(() => Math.random() - 0.5));
  const steps: Step[] = ['stars', 'card', 'quiz', ...(result.prize ? ['prize' as Step] : [])];
  const [step, setStep] = useState<Step>('stars');
  const [picked, setPicked] = useState<number[]>([]);
  const solved = picked.includes(quiz.answer);
  const firstTry = picked[0] === quiz.answer;
  const leaves = useCountUp(result.earned + (firstTry ? QUIZ_BONUS : 0));
  const newBest = result.stars > result.bestBefore && result.bestBefore > 0;

  useEffect(() => {
    if (step === 'stars') speak(result.firstClear ? `You explored ${level.name}! You earned ${result.earned} leaves!` : `You earned ${result.earned} leaves!`, 'celebrate');
    if (step === 'card') { sfx.open(); speak(`${result.firstClear ? 'New planet card! ' : ''}${cardSpeech(level)}`); }
    if (step === 'quiz') speak(`Bonus question! ${quiz.q} ${quiz.options.map((o) => o.text).join('? ')}?`, 'question');
    if (step === 'prize' && result.prize) { sfx.levelUp(); speak(`A prize for you! ${result.prize.name}! Find it in your ${result.prize.category === 'clothes' ? 'closet' : 'house'}.`, 'celebrate'); }
  }, [step, level, quiz, result]);
  useEffect(() => () => stopSpeaking(), []);

  function pick(k: number) {
    if (solved || picked.includes(k)) return;
    setPicked((p) => [...p, k]);
    if (k === quiz.answer) {
      sfx.correct();
      if (picked.length === 0) { awardQuiz(kid, result.roundId); sfx.coin(); }
      speak(`${picked.length === 0 ? 'Yes! ' : 'That’s it! '}${quiz.why}`, 'praise');
    } else {
      sfx.boop();
      speak('Not quite. Try another one!', 'encourage');
    }
  }

  const idx = steps.indexOf(step);
  const last = idx === steps.length - 1;
  const canGoOn = step !== 'quiz' || solved;
  return (
    <div className="screen sp-report" style={{ ['--pc' as string]: level.color }}>
      <Starfield />
      {step === 'stars' && <Confetti count={result.stars * 25} />}
      {step === 'quiz' && firstTry && <Confetti count={40} key="q" />}
      <div className="sp-report-steps">{steps.map((s, k) => <i key={s} className={k <= idx ? 'on' : ''} />)}</div>

      {step === 'stars' && (
        <div className="sp-report-card" key="stars">
          <span className="sp-report-cosmo"><Cosmo mood="cheer" /></span>
          <h1>{result.firstClear ? `${level.name} explored!` : 'Mission complete!'}</h1>
          <div className="sp-win-stars big">
            {[0, 1, 2].map((k) => <span key={k} className={k < result.stars ? 'on' : ''} style={{ animationDelay: `${0.2 + k * 0.3}s` }}>★</span>)}
          </div>
          {newBest && <span className="sp-newbest">New best! 🎉</span>}
          <ul className="sp-payout">
            {result.lines.map((l) => <li key={l.label}><span>{l.label}</span><b>+{l.amount}</b></li>)}
          </ul>
          <div className="sp-leaves">🍃 <b>{leaves}</b> leaves</div>
        </div>
      )}

      {step === 'card' && (
        <div className="sp-report-cardwrap" key="card">
          <span className="sp-report-tag">{result.firstClear ? '✨ New planet card!' : '🃏 Planet card'}</span>
          <PlanetCardView l={level} fresh />
        </div>
      )}

      {step === 'quiz' && (
        <div className="sp-report-card sp-quiz" key="quiz">
          <span className="sp-report-tag">🧠 Bonus question · +{QUIZ_BONUS} 🍃</span>
          <h2>{quiz.q}</h2>
          <div className="sp-quiz-opts">
            {order.map((k) => {
              const o = quiz.options[k];
              const state = picked.includes(k) ? (k === quiz.answer ? 'right' : 'wrong') : '';
              return (
                <button key={k} className={`sp-quiz-opt ${state}`} onClick={() => pick(k)} disabled={solved && k !== quiz.answer}>
                  <span className="sp-quiz-emoji">{o.emoji}</span>
                  <span>{o.text}</span>
                </button>
              );
            })}
          </div>
          {solved && <p className="sp-quiz-why">💡 {quiz.why}</p>}
          <button className="icon-btn sp-say" onClick={() => speak(`${quiz.q} ${quiz.options.map((o) => o.text).join('? ')}?`)} aria-label="Read it again">🔊</button>
        </div>
      )}

      {step === 'prize' && result.prize && (
        <div className="sp-report-card sp-prize" key="prize">
          <Confetti count={60} />
          <span className="sp-report-tag">🎁 Mission prize!</span>
          <div className="sp-prize-art"><span className="sp-prize-rays" /><ItemArt item={result.prize} size={130} /></div>
          <h2>{result.prize.name}</h2>
          <p>Find it in your {result.prize.category === 'clothes' ? 'closet 👕' : 'house 🏠'}!</p>
        </div>
      )}

      <div className="sp-report-actions">
        {!last && (
          <button className="big-btn go" disabled={!canGoOn} onClick={() => { sfx.tap(); stopSpeaking(); setStep(steps[idx + 1]); }}>
            {canGoOn ? 'Next ▶' : 'Pick an answer!'}
          </button>
        )}
        {last && (
          <>
            <button className="big-btn alt" onClick={() => { sfx.tap(); onAgain(); }}>🔁 Play again</button>
            {result.firstClear
              ? <button className="big-btn go" onClick={() => { sfx.tap(); onNext(); }}>{result.level === 'europa' ? 'The ending ▶' : 'What happens next? ▶'}</button>
              : <button className="big-btn go" onClick={() => { sfx.tap(); onMap(); }}>🗺️ Map</button>}
          </>
        )}
      </div>
    </div>
  );
}
