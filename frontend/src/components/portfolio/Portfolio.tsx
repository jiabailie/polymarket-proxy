import React, { useEffect } from 'react';
import { useStore } from '../../store';
import { fetchOrders, fetchTrades, cancelOrder } from '../../services/api';

export function Portfolio() {
  const { orders, setOrders, removeOrder, trades, setTrades } = useStore();

  useEffect(() => {
    fetchOrders('LIVE').then((r) => setOrders(r.data.data || [])).catch(() => {});
    fetchTrades().then((r) => setTrades(r.data.data || [])).catch(() => {});
  }, []);

  const handleCancel = async (orderID: string) => {
    try {
      await cancelOrder(orderID);
      removeOrder(orderID);
    } catch (e) {
      alert('Failed to cancel order');
    }
  };

  return (
    <div className="portfolio-panel">
      {/* Open orders */}
      <div className="panel">
        <div className="panel-title">Open Orders</div>
        {orders.length === 0 ? (
          <div className="empty-state">No open orders</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Side</th>
                  <th>Type</th>
                  <th>Price</th>
                  <th>Size</th>
                  <th>Remaining</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.order_id}>
                    <td className="mono">{order.token_id.slice(0, 12)}…</td>
                    <td className={`side ${order.side.toLowerCase()}`}>{order.side}</td>
                    <td>{order.type}</td>
                    <td>{order.price.toFixed(4)}</td>
                    <td>{order.original_size}</td>
                    <td>{order.remaining_size}</td>
                    <td>
                      <span className={`badge ${order.status.toLowerCase()}`}>{order.status}</span>
                    </td>
                    <td>
                      <button
                        className="cancel-btn"
                        onClick={() => handleCancel(order.order_id)}
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Trade history */}
      <div className="panel" style={{ marginTop: '1.5rem' }}>
        <div className="panel-title">Trade History</div>
        {trades.length === 0 ? (
          <div className="empty-state">No trade history</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Trade ID</th>
                  <th>Token</th>
                  <th>Side</th>
                  <th>Price</th>
                  <th>Size</th>
                  <th>Value</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((trade) => (
                  <tr key={trade.trade_id}>
                    <td className="mono">{trade.trade_id.slice(0, 10)}…</td>
                    <td className="mono">{trade.token_id.slice(0, 12)}…</td>
                    <td className={`side ${trade.side.toLowerCase()}`}>{trade.side}</td>
                    <td>{trade.price.toFixed(4)}</td>
                    <td>{trade.size}</td>
                    <td>{(trade.price * trade.size).toFixed(2)}</td>
                    <td>{new Date(trade.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
