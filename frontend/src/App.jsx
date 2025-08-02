import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import InventoryDashboard from './components/InventoryDashboard'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div>
      <InventoryDashboard />
    </div>
  )
}

export default App
