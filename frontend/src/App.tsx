import React from 'react';
import { useStore } from './store';
import { MarketsList } from './components/markets/MarketsList';
import { OrderBookPanel } from './components/orderbook/OrderBook';
import { TradingPanel } from './components/trading/TradingPanel';
import { Portfolio } from './components/portfolio/Portfolio';
import { useWebSocket } from './hooks/useWebSocket';

function App() {
  const { activeTab, setActiveTab, updateSpread, selectedTokenID } = useStore();

  // Connect WebSocket
  const { subscribe, unsubscribe } = useWebSocket({
    onMessage: (msg) => {
      if (msg.type === 'spread_update') {
        updateSpread(msg.payload as Parameters<typeof updateSpread>[0]);
      }
    },
  });

  // Subscribe to selected token
  React.useEffect(() => {
    if (selectedTokenID) subscribe(selectedTokenID);
    return () => { if (selectedTokenID) unsubscribe(selectedTokenID); };
  }, [selectedTokenID]);

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-logo">
          <span className="logo-icon">◈</span>
          <span className="logo-text">polymarket-proxy</span>
        </div>
        <nav className="header-nav">
          {(['markets', 'trading', 'portfolio'] as const).map((tab) => (
            <button
              key={tab}
              className={`nav-btn ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
        <div className="header-status">
          <span className="status-dot" />
          <span>Live</span>
        </div>
      </header>

      {/* Main content */}
      <main className="main">
        {activeTab === 'markets' && <MarketsList />}

        {activeTab === 'trading' && (
          <div className="trading-layout">
            <div className="trading-left">
              <OrderBookPanel />
            </div>
            <div className="trading-right">
              <TradingPanel />
            </div>
          </div>
        )}

        {activeTab === 'portfolio' && <Portfolio />}
      </main>
    </div>
  );
}

export default App;
