import React, { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { fetchMarkets } from '../../services/api';
import type { Market } from '../../types';

export function MarketsList() {
  const PAGE_SIZE = 20;
  const { setSelectedMarket, setActiveTab, selectedMarket } = useStore();
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const getMarketId = (market: Market, index?: number) =>
    market.condition_id || market.question_id || market.market_slug || market.question || `idx-${index ?? 0}`;

  useEffect(() => {
    setLoading(true);
    fetchMarkets(PAGE_SIZE, page * PAGE_SIZE, search)
      .then((r) => {
        const payload = r.data as unknown;
        if (Array.isArray(payload)) {
          setMarkets(payload as Market[]);
          return;
        }
        const wrapped = payload as { data?: Market[] };
        setMarkets(Array.isArray(wrapped?.data) ? wrapped.data : []);
      })
      .catch(() => setMarkets([]))
      .finally(() => setLoading(false));
  }, [page, search]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(0);
  };

  const selectMarket = (market: Market) => {
    const tokens = Array.isArray(market.tokens) ? market.tokens : [];
    const yesToken =
      tokens.find((t) => t.outcome?.toLowerCase() === 'yes') || tokens[0];
    if (yesToken) {
      setSelectedMarket(market, yesToken.token_id);
      setActiveTab('trading');
    }
  };

  return (
    <div className="markets-panel">
      <div className="markets-header">
        <h2>Markets</h2>
        <input
          className="search-input"
          placeholder="Search markets..."
          value={search}
          onChange={handleSearch}
        />
      </div>

      {loading ? (
        <div className="loading-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="market-card skeleton" />
          ))}
        </div>
      ) : (
        <div className="markets-grid">
          {markets.map((market, idx) => {
            const tokens = Array.isArray(market.tokens) ? market.tokens : [];
            const yesToken = tokens.find((t) => t.outcome?.toLowerCase() === 'yes');
            const noToken = tokens.find((t) => t.outcome?.toLowerCase() === 'no');
            const isSelected = selectedMarket && getMarketId(selectedMarket) === getMarketId(market);

            return (
              <div
                key={getMarketId(market, idx)}
                className={`market-card ${isSelected ? 'selected' : ''}`}
                onClick={() => selectMarket(market)}
              >
                <div className="market-question">{market.question}</div>

                <div className="market-tokens">
                  {yesToken && (
                    <div className="token yes">
                      <span>YES</span>
                      <span className="token-price">
                        {(yesToken.price * 100).toFixed(1)}¢
                      </span>
                    </div>
                  )}
                  {noToken && (
                    <div className="token no">
                      <span>NO</span>
                      <span className="token-price">
                        {(noToken.price * 100).toFixed(1)}¢
                      </span>
                    </div>
                  )}
                </div>

                <div className="market-meta">
                  <span className="vol">Vol: ${(market.volume_24hr || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  {market.end_date_iso && (
                    <span className="expiry">
                      {new Date(market.end_date_iso).toLocaleDateString()}
                    </span>
                  )}
                </div>

                {market.tags?.length > 0 && (
                  <div className="market-tags">
                    {market.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="tag">{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="pagination">
        <button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Prev</button>
        <span>Page {page + 1}</span>
        <button disabled={markets.length < PAGE_SIZE} onClick={() => setPage((p) => p + 1)}>Next →</button>
      </div>
    </div>
  );
}
