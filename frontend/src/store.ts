import { create } from 'zustand';
import type { Market, OrderBook, Spread, Order, Trade } from '../types';

interface AppState {
  // Selected market
  selectedMarket: Market | null;
  selectedTokenID: string | null;
  setSelectedMarket: (market: Market, tokenID: string) => void;

  // Live data
  orderBook: OrderBook | null;
  setOrderBook: (ob: OrderBook) => void;

  spreads: Record<string, Spread>;
  updateSpread: (spread: Spread) => void;

  // Portfolio
  orders: Order[];
  setOrders: (orders: Order[]) => void;
  removeOrder: (orderID: string) => void;

  trades: Trade[];
  setTrades: (trades: Trade[]) => void;

  // UI
  activeTab: 'markets' | 'trading' | 'portfolio';
  setActiveTab: (tab: 'markets' | 'trading' | 'portfolio') => void;
}

export const useStore = create<AppState>((set) => ({
  selectedMarket: null,
  selectedTokenID: null,
  setSelectedMarket: (market, tokenID) =>
    set({ selectedMarket: market, selectedTokenID: tokenID }),

  orderBook: null,
  setOrderBook: (ob) => set({ orderBook: ob }),

  spreads: {},
  updateSpread: (spread) =>
    set((s) => ({ spreads: { ...s.spreads, [spread.token_id]: spread } })),

  orders: [],
  setOrders: (orders) => set({ orders }),
  removeOrder: (orderID) =>
    set((s) => ({ orders: s.orders.filter((o) => o.order_id !== orderID) })),

  trades: [],
  setTrades: (trades) => set({ trades }),

  activeTab: 'markets',
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
