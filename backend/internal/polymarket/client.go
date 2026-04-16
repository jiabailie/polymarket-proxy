package polymarket

import (
	"bytes"
	"crypto/ecdsa"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"time"

	"polymarket/internal/models"

	"github.com/ethereum/go-ethereum/accounts"
	"github.com/ethereum/go-ethereum/common/hexutil"
	"github.com/ethereum/go-ethereum/crypto"
)

const (
	ClobBaseURL  = "https://clob.polymarket.com"
	GammaBaseURL = "https://gamma-api.polymarket.com"
)

// Client wraps HTTP calls to Polymarket APIs
type Client struct {
	http       *http.Client
	apiKey     string
	apiSecret  string
	passphrase string
	privateKey *ecdsa.PrivateKey
}

// NewClient creates a new Polymarket API client from env vars
func NewClient() *Client {
	c := &Client{
		http:       &http.Client{Timeout: 15 * time.Second},
		apiKey:     os.Getenv("POLY_API_KEY"),
		apiSecret:  os.Getenv("POLY_API_SECRET"),
		passphrase: os.Getenv("POLY_PASSPHRASE"),
	}

	if pk := os.Getenv("POLY_PRIVATE_KEY"); pk != "" {
		key, err := crypto.HexToECDSA(pk)
		if err == nil {
			c.privateKey = key
		}
	}
	return c
}

// ─── Public endpoints (no auth) ──────────────────────────────────────────────

// GetMarkets fetches active markets from Gamma API
func (c *Client) GetMarkets(limit int, offset int, query string) ([]models.Market, error) {
	if limit <= 0 {
		limit = 20
	}
	if offset < 0 {
		offset = 0
	}

	markets, err := c.getMarketsPage(limit, offset, query)
	if err != nil {
		return nil, err
	}
	if offset == 0 || len(markets) > 0 {
		return markets, nil
	}

	// Fallback for upstream responses that ignore offset.
	allMarkets, err := c.getMarketsPage(limit+offset, 0, query)
	if err != nil {
		return nil, err
	}
	if offset >= len(allMarkets) {
		return []models.Market{}, nil
	}
	end := offset + limit
	if end > len(allMarkets) {
		end = len(allMarkets)
	}
	return allMarkets[offset:end], nil
}

func (c *Client) getMarketsPage(limit int, offset int, query string) ([]models.Market, error) {
	endpoint := fmt.Sprintf("%s/markets?limit=%d&offset=%d&active=true&closed=false", GammaBaseURL, limit, offset)
	if query != "" {
		endpoint += "&question=" + url.QueryEscape(query)
	}

	var payload json.RawMessage
	if err := c.getJSON(endpoint, &payload); err != nil {
		return nil, err
	}

	payload = bytes.TrimSpace(payload)
	if len(payload) == 0 {
		return []models.Market{}, nil
	}

	// Gamma has used both top-level array and wrapped {data: [...]} shapes.
	if payload[0] == '[' {
		var markets []models.Market
		if err := json.Unmarshal(payload, &markets); err != nil {
			return nil, err
		}
		return markets, nil
	}

	var wrapped struct {
		Data []models.Market `json:"data"`
	}
	if err := json.Unmarshal(payload, &wrapped); err != nil {
		return nil, err
	}
	return wrapped.Data, nil
}

// GetMarket fetches a single market by condition ID
func (c *Client) GetMarket(conditionID string) (*models.Market, error) {
	url := fmt.Sprintf("%s/markets/%s", ClobBaseURL, conditionID)
	var m models.Market
	if err := c.getJSON(url, &m); err != nil {
		return nil, err
	}
	return &m, nil
}

// GetOrderBook fetches the order book for a token
func (c *Client) GetOrderBook(tokenID string) (*models.OrderBook, error) {
	url := fmt.Sprintf("%s/book?token_id=%s", ClobBaseURL, tokenID)
	var ob models.OrderBook
	if err := c.getJSON(url, &ob); err != nil {
		return nil, err
	}
	return &ob, nil
}

// GetSpread calculates best bid/ask spread for a token
func (c *Client) GetSpread(tokenID string) (*models.Spread, error) {
	ob, err := c.GetOrderBook(tokenID)
	if err != nil {
		return nil, err
	}

	spread := &models.Spread{TokenID: tokenID}

	if len(ob.Bids) > 0 {
		spread.BestBid, _ = strconv.ParseFloat(ob.Bids[0].Price, 64)
	}
	if len(ob.Asks) > 0 {
		spread.BestAsk, _ = strconv.ParseFloat(ob.Asks[0].Price, 64)
	}
	if spread.BestBid > 0 && spread.BestAsk > 0 {
		spread.Spread = spread.BestAsk - spread.BestBid
		spread.MidPrice = (spread.BestBid + spread.BestAsk) / 2
	}

	// Get last traded price
	price, err := c.GetPrice(tokenID)
	if err == nil {
		spread.LastPrice, _ = strconv.ParseFloat(price, 64)
	}

	return spread, nil
}

// GetPrice gets last traded price for a token
func (c *Client) GetPrice(tokenID string) (string, error) {
	url := fmt.Sprintf("%s/price?token_id=%s&side=BUY", ClobBaseURL, tokenID)
	var result struct {
		Price string `json:"price"`
	}
	if err := c.getJSON(url, &result); err != nil {
		return "0", err
	}
	return result.Price, nil
}

// GetPrices gets prices for multiple tokens
func (c *Client) GetPrices(tokenIDs []string) ([]models.Price, error) {
	url := fmt.Sprintf("%s/prices-history", ClobBaseURL)
	body, _ := json.Marshal(map[string]interface{}{"token_ids": tokenIDs})
	var result []models.Price
	if err := c.postJSON(url, body, &result); err != nil {
		return nil, err
	}
	return result, nil
}

// ─── Authenticated endpoints ──────────────────────────────────────────────────

// GetOrders fetches open orders for the authenticated user
func (c *Client) GetOrders(status string) ([]models.Order, error) {
	url := fmt.Sprintf("%s/orders?status=%s", ClobBaseURL, status)
	var orders []models.Order
	if err := c.getJSONAuth(url, &orders); err != nil {
		return nil, err
	}
	return orders, nil
}

// GetTrades fetches trade history
func (c *Client) GetTrades() ([]models.Trade, error) {
	url := fmt.Sprintf("%s/trades", ClobBaseURL)
	var trades []models.Trade
	if err := c.getJSONAuth(url, &trades); err != nil {
		return nil, err
	}
	return trades, nil
}

// PlaceOrder places a limit or market order via the CLOB
func (c *Client) PlaceOrder(req *models.OrderRequest) (*models.Order, error) {
	if c.privateKey == nil {
		return nil, fmt.Errorf("no private key configured")
	}

	// Build order payload
	orderPayload := map[string]interface{}{
		"token_id": req.TokenID,
		"side":     req.Side,
		"type":     req.Type,
		"size":     strconv.FormatFloat(req.Size, 'f', 4, 64),
	}
	if req.Type == "LIMIT" {
		orderPayload["price"] = strconv.FormatFloat(req.Price, 'f', 4, 64)
	}

	// Sign the order
	sig, err := c.signOrder(orderPayload)
	if err != nil {
		return nil, fmt.Errorf("signing failed: %w", err)
	}
	orderPayload["signature"] = sig

	body, _ := json.Marshal(orderPayload)
	var result models.Order
	if err := c.postJSONAuth(fmt.Sprintf("%s/order", ClobBaseURL), body, &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// CancelOrder cancels an open order
func (c *Client) CancelOrder(orderID string) error {
	url := fmt.Sprintf("%s/order/%s", ClobBaseURL, orderID)
	req, _ := http.NewRequest("DELETE", url, nil)
	c.addAuthHeaders(req)
	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("cancel order error %d: %s", resp.StatusCode, string(b))
	}
	return nil
}

// ─── Signing ─────────────────────────────────────────────────────────────────

func (c *Client) signOrder(payload map[string]interface{}) (string, error) {
	data, _ := json.Marshal(payload)
	hash := accounts.TextHash(data)
	sig, err := crypto.Sign(hash, c.privateKey)
	if err != nil {
		return "", err
	}
	sig[64] += 27 // Transform V from 0/1 to 27/28
	return hexutil.Encode(sig), nil
}

// ─── HTTP helpers ─────────────────────────────────────────────────────────────

func (c *Client) getJSON(url string, out interface{}) error {
	resp, err := c.http.Get(url)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("GET %s -> %d: %s", url, resp.StatusCode, string(b))
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func (c *Client) getJSONAuth(url string, out interface{}) error {
	req, _ := http.NewRequest("GET", url, nil)
	c.addAuthHeaders(req)
	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("GET %s -> %d: %s", url, resp.StatusCode, string(b))
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func (c *Client) postJSON(url string, body []byte, out interface{}) error {
	resp, err := c.http.Post(url, "application/json", bytes.NewReader(body))
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	return json.NewDecoder(resp.Body).Decode(out)
}

func (c *Client) postJSONAuth(url string, body []byte, out interface{}) error {
	req, _ := http.NewRequest("POST", url, bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	c.addAuthHeaders(req)
	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		b, _ := io.ReadAll(resp.Body)
		return fmt.Errorf("POST %s -> %d: %s", url, resp.StatusCode, string(b))
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func (c *Client) addAuthHeaders(req *http.Request) {
	ts := strconv.FormatInt(time.Now().Unix(), 10)
	req.Header.Set("POLY-API-KEY", c.apiKey)
	req.Header.Set("POLY-API-SECRET", c.apiSecret)
	req.Header.Set("POLY-PASSPHRASE", c.passphrase)
	req.Header.Set("POLY-TIMESTAMP", ts)
}
