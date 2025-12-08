import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

// Components
import Navigation from './components/Navigation';
import Dashboard from './pages/Dashboard';
import Ventes from './pages/Ventes';
import Stocks from './pages/Stocks';
import Analytics from './pages/Analytics';
import Marges from './pages/Marges';

function App() {
  return (
    <Router>
      <div className="App">
        <Navigation />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/ventes" element={<Ventes />} />
            <Route path="/stocks" element={<Stocks />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/marges" element={<Marges />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;