import axios from 'axios';
import type { Market, OrderBook, Spread, Order, Trade, OrderRequest } from '../types';

const api = axios.create({ baseURL: '/api/v1' });

// Markets
export const fetchMarkets = (limit = 20, offset = 0, q = '') =>
  api.get<{ data: Market[]; count: number }>('/markets', { params: { limit, offset, q } });

export const fetchMarket = (conditionID: string) =>
  api.get<Market>(`/markets/${conditionID}`);

// Order book & prices
export const fetchOrderBook = (tokenID: string) =>
  api.get<OrderBook>(`/orderbook/${tokenID}`);

export const fetchSpread = (tokenID: string) =>
  api.get<Spread>(`/spread/${tokenID}`);

export const fetchPrice = (tokenID: string) =>
  api.get<{ token_id: string; price: string }>(`/price/${tokenID}`);

// Orders
export const fetchOrders = (status = 'LIVE') =>
  api.get<{ data: Order[] }>('/orders', { params: { status } });

export const placeOrder = (req: OrderRequest) =>
  api.post<Order>('/orders', req);

export const cancelOrder = (orderID: string) =>
  api.delete(`/orders/${orderID}`);

// Trades
export const fetchTrades = () =>
  api.get<{ data: Trade[] }>('/trades');
