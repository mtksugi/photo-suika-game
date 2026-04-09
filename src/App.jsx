import GameCanvas from './components/GameCanvas'
import './App.css'
import { useEffect } from 'react'
import { getLocale, getMessages } from './utils/i18n'

function App() {
  const locale = getLocale();
  const t = getMessages();

  useEffect(() => {
    // ビューポートの高さを設定
    const setViewportHeight = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };
    
    // 初期設定
    setViewportHeight();
    document.documentElement.lang = locale;
    document.title = t.gameTitle;
    
    // リサイズイベント
    window.addEventListener('resize', setViewportHeight);
    
    return () => {
      window.removeEventListener('resize', setViewportHeight);
    };
  }, [locale, t.gameTitle]);

  return (
    <div className="App">
      <main>
        <GameCanvas />
      </main>
    </div>
  )
}

export default App