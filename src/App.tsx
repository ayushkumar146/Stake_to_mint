import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useState } from 'react';
import Connection from './components/Connection.tsx';
import UserBalance from "./components/WalletBalance.tsx";
import AirDrop from "./components/AirDrop.tsx";
import SendPage from "./components/SignandSendToken.tsx";
function App() {
  const [count, setCount] = useState(0)

  return (
   <BrowserRouter>
      <div style={{ padding: 20 }}>
        {/* Simple Navigation */}
        <Link to="/" style={{ marginRight: 20 }}>Home</Link>
        <Link to="/balance" style={{ marginRight: 20 }}>Balance</Link>
        <Link to="/airdrop" style={{ marginRight: 20 }}>Airdrop SOL</Link>
        <Link to="/send" style={{ marginRight: 20 }}>Send Tokens</Link>

        

      </div>

      <Routes>
        <Route path="/" element={<Connection />} />
        <Route path="/balance" element={<UserBalance />} />
        <Route path="/airdrop" element={<AirDrop />} />
        <Route path="/send" element={<SendPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
