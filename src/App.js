import React, { useEffect, useState } from 'react';
import './App.css';
import BallSortGame from './components/BallSortGame';
import LobbyPuzzle from './components/LobbyPuzzle';
import ThemeToggle from './components/ThemeToggle';
import { BALLSORT_API } from './lobby/lobbyClient';

const LOBBY_HASH = '#lobby';
const LOCAL_HASH = '#local';
const currentMode = () => (BALLSORT_API && window.location.hash !== LOCAL_HASH ? 'lobby' : 'local');

function App() {
  const [mode, setMode] = useState(currentMode);

  useEffect(() => {
    const onHashChange = () => setMode(currentMode());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>試管倒球遊戲</h1>
        <div className="header-actions">
          {BALLSORT_API && (
            <nav className="mode-tabs" aria-label="遊戲模式">
              <a href={LOCAL_HASH} data-testid="mode-local" aria-current={mode === 'local' ? 'page' : undefined}>本機遊戲</a>
              <a href={LOBBY_HASH} data-testid="mode-lobby" aria-current={mode === 'lobby' ? 'page' : undefined}>大廳帳號</a>
            </nav>
          )}
          <ThemeToggle />
        </div>
      </header>
      <main>
        {mode === 'lobby' ? <LobbyPuzzle /> : <BallSortGame />}
      </main>
      <footer className="App-footer">
        <p>&copy; 2025 試管倒球遊戲 | <a href="https://github.com/yanchen184/ball-sort-puzzle" target="_blank" rel="noopener noreferrer">GitHub</a></p>
      </footer>
    </div>
  );
}

export default App;
