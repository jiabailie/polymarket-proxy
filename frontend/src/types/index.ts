export interface Token {
  token_id: string;
  outcome: string;
  price: number;
  winner: boolean;
}

export interface Market {
  condition_id: string;
  question_id: string;
  question: string;
  description: string;
  market_slug: string;
  end_date_iso: string;
  active: boolean;
  closed: boolean;
  accepting_orders: boolean;
  tokens: Token[];
  volume: number;
  volume_24hr: number;
  liquidity: number;
  last_trade_price: number;
  tags: string[];
}

export interface PriceLevel {
  price: string;
  size: string;
}

export interface OrderBook {
  market: string;
  asset_id: string;
  bids: PriceLevel[];
  asks: PriceLevel[];
  timestamp: string;
}

export interface Spread {
  token_id: string;
  best_bid: number;
  best_ask: number;
  spread: number;
  mid_price: number;
  last_price: number;
}

export interface Order {
  order_id: string;
  status: string;
  token_id: string;
  side: string;
  type: string;
  price: number;
  original_size: number;
  remaining_size: number;
  created_at: string;
  updated_at: string;
}

export interface Trade {
  trade_id: string;
  order_id: string;
  token_id: string;
  side: string;
  price: number;
  size: number;
  created_at: string;
}

export interface OrderRequest {
  token_id: string;
  side: 'BUY' | 'SELL';
  type: 'LIMIT' | 'MARKET';
  price?: number;
  size: number;
}
