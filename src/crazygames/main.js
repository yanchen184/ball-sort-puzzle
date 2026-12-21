import React from 'react';
import ReactDOM from 'react-dom/client';
import './vialtide.css';
import VialtideApp from './VialtideApp';
import { bridge } from './bridge';
import { SAVE_KEY, parseSave, touchStreak, ensureGoals, dayKey } from './progress';

const boot = async () => {
  const cg = bridge();
  await cg.init();
  cg.loadingStart();
  const today = dayKey(new Date());
  let raw = null;
  try {
    raw = cg.storage.getItem(SAVE_KEY);
  } catch (err) {
    raw = null;
  }
  const streak = touchStreak(parseSave(raw), today);
  const initialSave = ensureGoals(streak.save, today);
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(<VialtideApp initialSave={initialSave} today={today} streakGift={streak.rewarded} />);
  cg.loadingStop();
};

boot();
