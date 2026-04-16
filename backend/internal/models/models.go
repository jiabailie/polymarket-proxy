package models

import (
	"bytes"
	"encoding/json"
	"fmt"
	"strconv"
)

// FlexFloat64 accepts either a JSON number or numeric string.
type FlexFloat64 float64

func (f *FlexFloat64) UnmarshalJSON(data []byte) error {
	data = bytes.TrimSpace(data)
	if len(data) == 0 || bytes.Equal(data, []byte("null")) {
		*f = 0
		return nil
	}

	// Numeric token
	var num float64
	if err := json.Unmarshal(data, &num); err == nil {
		*f = FlexFloat64(num)
		return nil
	}

	// Quoted numeric string
	var s string
	if err := json.Unmarshal(data, &s); err != nil {
		return fmt.Errorf("invalid numeric value %s", string(data))
	}
	if s == "" {
		*f = 0
		return nil
	}

	parsed, err := strconv.ParseFloat(s, 64)
	if err != nil {
		return fmt.Errorf("invalid numeric string %q: %w", s, err)
	}
	*f = FlexFloat64(parsed)
	return nil
}

// Market represents a Polymarket prediction market
type Market struct {
	ConditionID      string      `json:"condition_id"`
	QuestionID       string      `json:"question_id"`
	Question         string      `json:"question"`
	Description      string      `json:"description"`
	MarketSlug       string      `json:"market_slug"`
	EndDateISO       string      `json:"end_date_iso"`
	GameStartTime    string      `json:"game_start_time,omitempty"`
	Active           bool        `json:"active"`
	Closed           bool        `json:"closed"`
	Archived         bool        `json:"archived"`
	AcceptingOrders  bool        `json:"accepting_orders"`
	MinimumOrderSize FlexFloat64 `json:"minimum_order_size"`
	MinimumTickSize  FlexFloat64 `json:"minimum_tick_size"`
	Tokens           []Token     `json:"tokens"`
	Tags             []string    `json:"tags"`
	Volume           FlexFloat64 `json:"volume"`
	Volume24hr       FlexFloat64 `json:"volume_24hr"`
	Liquidity        FlexFloat64 `json:"liquidity"`
	LastTradePrice   FlexFloat64 `json:"last_trade_price"`
}

// Token represents a YES/NO outcome token
type Token struct {
	TokenID string      `json:"token_id"`
	Outcome string      `json:"outcome"`
	Price   FlexFloat64 `json:"price"`
	Winner  bool        `json:"winner"`
}

// OrderBook represents the CLOB order book for a market
type OrderBook struct {
	Market    string       `json:"market"`
	AssetID   string       `json:"asset_id"`
	Hash      string       `json:"hash"`
	Timestamp string       `json:"timestamp"`
	Bids      []PriceLevel `json:"bids"`
	Asks      []PriceLevel `json:"asks"`
}

// PriceLevel is a price/size pair in the order book
type PriceLevel struct {
	Price string `json:"price"`
	Size  string `json:"size"`
}

// Spread represents best bid/ask spread info
type Spread struct {
	TokenID   string  `json:"token_id"`
	BestBid   float64 `json:"best_bid"`
	BestAsk   float64 `json:"best_ask"`
	Spread    float64 `json:"spread"`
	MidPrice  float64 `json:"mid_price"`
	LastPrice float64 `json:"last_price"`
}

// OrderRequest is sent by the client to place an order
type OrderRequest struct {
	TokenID    string  `json:"token_id"`
	Side       string  `json:"side"`  // BUY or SELL
	Type       string  `json:"type"`  // LIMIT or MARKET
	Price      float64 `json:"price"` // for LIMIT orders
	Size       float64 `json:"size"`
	PrivateKey string  `json:"private_key,omitempty"` // optional override
}

// Order represents a placed order
type Order struct {
	OrderID       string  `json:"order_id"`
	Status        string  `json:"status"`
	TokenID       string  `json:"token_id"`
	Side          string  `json:"side"`
	Type          string  `json:"type"`
	Price         float64 `json:"price"`
	OriginalSize  float64 `json:"original_size"`
	RemainingSize float64 `json:"remaining_size"`
	CreatedAt     string  `json:"created_at"`
	UpdatedAt     string  `json:"updated_at"`
}

// Trade represents a filled trade
type Trade struct {
	TradeID   string  `json:"trade_id"`
	OrderID   string  `json:"order_id"`
	TokenID   string  `json:"token_id"`
	Side      string  `json:"side"`
	Price     float64 `json:"price"`
	Size      float64 `json:"size"`
	CreatedAt string  `json:"created_at"`
}

// Price represents a single token's current price
type Price struct {
	TokenID string `json:"token_id"`
	Price   string `json:"price"`
}

// MarketSummary is a lightweight market snapshot
type MarketSummary struct {
	TokenID string  `json:"token_id"`
	Outcome string  `json:"outcome"`
	Price   float64 `json:"price"`
	BestBid float64 `json:"best_bid"`
	BestAsk float64 `json:"best_ask"`
	Spread  float64 `json:"spread"`
}
