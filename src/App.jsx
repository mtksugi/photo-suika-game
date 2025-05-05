import GameCanvas from './components/GameCanvas'
import './App.css'
import { useEffect } from 'react'

function App() {
  useEffect(() => {
    // ビューポートの高さを設定
    const setViewportHeight = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };
    
    // 初期設定
    setViewportHeight();
    
    // リサイズイベント
    window.addEventListener('resize', setViewportHeight);
    
    return () => {
      window.removeEventListener('resize', setViewportHeight);
    };
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>推しでスイカゲーム</h1>
      </header>
      <main>
        <GameCanvas />
      </main>
    </div>
  )
}

export default App