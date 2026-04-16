import React, { useState, useEffect } from 'react';
import { useStore } from '../../store';
import { placeOrder, fetchSpread } from '../../services/api';
import type { OrderRequest } from '../../types';

export function TradingPanel() {
  const { selectedMarket, selectedTokenID, spreads, updateSpread } = useStore();
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'LIMIT' | 'MARKET'>('LIMIT');
  const [price, setPrice] = useState('');
  const [size, setSize] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const spread = selectedTokenID ? spreads[selectedTokenID] : null;

  // Load spread for selected token
  useEffect(() => {
    if (!selectedTokenID) return;
    fetchSpread(selectedTokenID)
      .then((r) => updateSpread(r.data))
      .catch(() => {});
  }, [selectedTokenID]);

  // Pre-fill price from spread
  useEffect(() => {
    if (spread && orderType === 'LIMIT') {
      setPrice(
        side === 'BUY'
          ? spread.best_bid.toFixed(4)
          : spread.best_ask.toFixed(4)
      );
    }
  }, [spread, side, orderType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTokenID) return;

    const req: OrderRequest = {
      token_id: selectedTokenID,
      side,
      type: orderType,
      size: parseFloat(size),
      ...(orderType === 'LIMIT' ? { price: parseFloat(price) } : {}),
    };

    setLoading(true);
    setStatus(null);
    try {
      await placeOrder(req);
      setStatus({ type: 'success', msg: `${side} order placed successfully!` });
      setSize('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Order failed';
      setStatus({ type: 'error', msg });
    } finally {
      setLoading(false);
    }
  };

  if (!selectedMarket) {
    return (
      <div className="panel">
        <div className="panel-title">Trade</div>
        <div className="empty-state">Select a market to start trading</div>
      </div>
    );
  }

  const tokens = Array.isArray(selectedMarket.tokens) ? selectedMarket.tokens : [];
  const yesToken = tokens.find((t) => t.outcome?.toLowerCase() === 'yes');
  const noToken = tokens.find((t) => t.outcome?.toLowerCase() === 'no');

  return (
    <div className="panel trading-panel">
      <div className="panel-title">Trade</div>

      {/* Market info */}
      <div className="market-info-box">
        <div className="market-info-question">{selectedMarket.question}</div>
        <div className="token-switcher">
          <button
            className={`token-btn yes ${selectedTokenID === yesToken?.token_id ? 'active' : ''}`}
            onClick={() => yesToken && useStore.getState().setSelectedMarket(selectedMarket, yesToken.token_id)}
          >
            YES {yesToken && `${(yesToken.price * 100).toFixed(1)}¢`}
          </button>
          <button
            className={`token-btn no ${selectedTokenID === noToken?.token_id ? 'active' : ''}`}
            onClick={() => noToken && useStore.getState().setSelectedMarket(selectedMarket, noToken.token_id)}
          >
            NO {noToken && `${(noToken.price * 100).toFixed(1)}¢`}
          </button>
        </div>
      </div>

      {/* Spread info */}
      {spread && (
        <div className="spread-box">
          <div className="spread-item">
            <span>Best Bid</span>
            <span className="bid-val">{spread.best_bid.toFixed(4)}</span>
          </div>
          <div className="spread-item">
            <span>Spread</span>
            <span>{spread.spread.toFixed(4)}</span>
          </div>
          <div className="spread-item">
            <span>Best Ask</span>
            <span className="ask-val">{spread.best_ask.toFixed(4)}</span>
          </div>
          <div className="spread-item">
            <span>Mid</span>
            <span>{spread.mid_price.toFixed(4)}</span>
          </div>
        </div>
      )}

      {/* Order form */}
      <form onSubmit={handleSubmit} className="order-form">
        {/* Side */}
        <div className="side-toggle">
          <button
            type="button"
            className={`side-btn buy ${side === 'BUY' ? 'active' : ''}`}
            onClick={() => setSide('BUY')}
          >
            BUY
          </button>
          <button
            type="button"
            className={`side-btn sell ${side === 'SELL' ? 'active' : ''}`}
            onClick={() => setSide('SELL')}
          >
            SELL
          </button>
        </div>

        {/* Order type */}
        <div className="form-row">
          <label>Order Type</label>
          <select
            value={orderType}
            onChange={(e) => setOrderType(e.target.value as 'LIMIT' | 'MARKET')}
            className="form-select"
          >
            <option value="LIMIT">Limit</option>
            <option value="MARKET">Market</option>
          </select>
        </div>

        {/* Price (limit only) */}
        {orderType === 'LIMIT' && (
          <div className="form-row">
            <label>Price (USDC)</label>
            <input
              type="number"
              step="0.0001"
              min="0"
              max="1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              className="form-input"
              placeholder="0.5000"
            />
          </div>
        )}

        {/* Size */}
        <div className="form-row">
          <label>Size (USDC)</label>
          <input
            type="number"
            step="1"
            min="1"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            required
            className="form-input"
            placeholder="100"
          />
        </div>

        {/* Cost preview */}
        {price && size && (
          <div className="cost-preview">
            <span>Est. Cost:</span>
            <span>{(parseFloat(price) * parseFloat(size)).toFixed(2)} USDC</span>
          </div>
        )}

        <button type="submit" disabled={loading} className={`submit-btn ${side.toLowerCase()}`}>
          {loading ? 'Placing...' : `Place ${side} Order`}
        </button>

        {status && (
          <div className={`status-msg ${status.type}`}>{status.msg}</div>
        )}
      </form>
    </div>
  );
}
