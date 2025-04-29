import GameCanvas from './components/GameCanvas'
import './App.css'

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>写真でスイカゲーム</h1>
      </header>
      <main>
        <GameCanvas />
      </main>
    </div>
  )
}

export default App