import React, { useEffect } from 'react';
import { useStore } from '../../store';
import { fetchOrderBook } from '../../services/api';
import type { PriceLevel } from '../../types';

function DepthBar({ size, maxSize, side }: { size: number; maxSize: number; side: 'bid' | 'ask' }) {
  const pct = maxSize > 0 ? (size / maxSize) * 100 : 0;
  return (
    <div className="depth-bar-wrap">
      <div
        className={`depth-bar ${side}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function OrderBookPanel() {
  const { selectedTokenID, orderBook, setOrderBook } = useStore();

  useEffect(() => {
    if (!selectedTokenID) return;
    const load = () =>
      fetchOrderBook(selectedTokenID).then((r) => setOrderBook(r.data)).catch(() => {});
    load();
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, [selectedTokenID, setOrderBook]);

  if (!orderBook) {
    return (
      <div className="panel">
        <div className="panel-title">Order Book</div>
        <div className="empty-state">Select a market to view the order book</div>
      </div>
    );
  }

  const topBids = orderBook.bids.slice(0, 12);
  const topAsks = orderBook.asks.slice(0, 12).reverse();

  const maxBidSize = Math.max(...topBids.map((b) => parseFloat(b.size)), 0);
  const maxAskSize = Math.max(...topAsks.map((a) => parseFloat(a.size)), 0);
  const maxSize = Math.max(maxBidSize, maxAskSize);

  const bestBid = topBids[0] ? parseFloat(topBids[0].price) : null;
  const bestAsk = orderBook.asks[0] ? parseFloat(orderBook.asks[0].price) : null;
  const spread = bestBid && bestAsk ? (bestAsk - bestBid).toFixed(4) : '—';

  return (
    <div className="panel">
      <div className="panel-title">Order Book</div>

      <div className="ob-header">
        <span>Price (USDC)</span>
        <span>Size</span>
        <span>Total</span>
      </div>

      {/* Asks (sell orders) */}
      <div className="ob-asks">
        {topAsks.map((level: PriceLevel, i) => {
          const size = parseFloat(level.size);
          const total = topAsks
            .slice(topAsks.length - i - 1)
            .reduce((s, l) => s + parseFloat(l.size), 0);
          return (
            <div key={i} className="ob-row ask">
              <DepthBar size={size} maxSize={maxSize} side="ask" />
              <span className="ob-price ask">{parseFloat(level.price).toFixed(4)}</span>
              <span className="ob-size">{size.toFixed(2)}</span>
              <span className="ob-total">{total.toFixed(2)}</span>
            </div>
          );
        })}
      </div>

      {/* Spread indicator */}
      <div className="ob-spread">
        <span>Spread</span>
        <span className="spread-value">{spread}</span>
        {bestBid && bestAsk && (
          <span className="mid-price">Mid: {((bestBid + bestAsk) / 2).toFixed(4)}</span>
        )}
      </div>

      {/* Bids (buy orders) */}
      <div className="ob-bids">
        {topBids.map((level: PriceLevel, i) => {
          const size = parseFloat(level.size);
          const total = topBids
            .slice(0, i + 1)
            .reduce((s, l) => s + parseFloat(l.size), 0);
          return (
            <div key={i} className="ob-row bid">
              <DepthBar size={size} maxSize={maxSize} side="bid" />
              <span className="ob-price bid">{parseFloat(level.price).toFixed(4)}</span>
              <span className="ob-size">{size.toFixed(2)}</span>
              <span className="ob-total">{total.toFixed(2)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
