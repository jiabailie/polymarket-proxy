package ws

import (
	"encoding/json"
	"log"
	"net/http"
	"time"

	"github.com/gorilla/websocket"

	"polymarket/internal/polymarket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

// Client is a single WebSocket connection
type Client struct {
	hub  *Hub
	conn *websocket.Conn
	send chan []byte
	subs map[string]bool // subscribed token IDs
}

type subscriptionRequest struct {
	client  *Client
	tokenID string
}

type spreadBroadcast struct {
	tokenID string
	data    []byte
}

// Hub maintains all active WebSocket clients
type Hub struct {
	clients     map[*Client]bool
	broadcast   chan spreadBroadcast
	register    chan *Client
	unregister  chan *Client
	subscribe   chan subscriptionRequest
	unsubscribe chan subscriptionRequest
}

func NewHub() *Hub {
	return &Hub{
		broadcast:   make(chan spreadBroadcast, 256),
		register:    make(chan *Client),
		unregister:  make(chan *Client),
		subscribe:   make(chan subscriptionRequest, 256),
		unsubscribe: make(chan subscriptionRequest, 256),
		clients:     make(map[*Client]bool),
	}
}

func (h *Hub) Run() {
	poller := polymarket.NewClient()
	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case client := <-h.register:
			h.clients[client] = true
			log.Printf("WS client connected. Total: %d", len(h.clients))

		case client := <-h.unregister:
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
			}

		case req := <-h.subscribe:
			if _, ok := h.clients[req.client]; ok && req.tokenID != "" {
				req.client.subs[req.tokenID] = true
				log.Printf("Client subscribed to %s", req.tokenID)
			}

		case req := <-h.unsubscribe:
			if _, ok := h.clients[req.client]; ok && req.tokenID != "" {
				delete(req.client.subs, req.tokenID)
			}

		case message := <-h.broadcast:
			for client := range h.clients {
				if !client.subs[message.tokenID] {
					continue
				}
				select {
				case client.send <- message.data:
				default:
					close(client.send)
					delete(h.clients, client)
				}
			}

		case <-ticker.C:
			h.pollPrices(poller)
		}
	}
}

// pollPrices polls order books every 2 seconds and broadcasts updates
func (h *Hub) pollPrices(client *polymarket.Client) {
	// Collect all subscribed token IDs.
	tokens := map[string]bool{}
	for c := range h.clients {
		for t := range c.subs {
			tokens[t] = true
		}
	}

	for tokenID := range tokens {
		spread, err := client.GetSpread(tokenID)
		if err != nil {
			continue
		}

		msg := map[string]interface{}{
			"type":    "spread_update",
			"payload": spread,
		}
		data, _ := json.Marshal(msg)
		h.broadcast <- spreadBroadcast{tokenID: tokenID, data: data}
	}
}

// ServeWs upgrades HTTP to WebSocket
func ServeWs(hub *Hub, w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("WS upgrade error:", err)
		return
	}

	client := &Client{
		hub:  hub,
		conn: conn,
		send: make(chan []byte, 256),
		subs: make(map[string]bool),
	}
	hub.register <- client

	go client.writePump()
	go client.readPump()
}

func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	for {
		_, msg, err := c.conn.ReadMessage()
		if err != nil {
			break
		}

		var cmd map[string]string
		if err := json.Unmarshal(msg, &cmd); err != nil {
			continue
		}

		switch cmd["action"] {
		case "subscribe":
			if tokenID := cmd["token_id"]; tokenID != "" {
				c.hub.subscribe <- subscriptionRequest{client: c, tokenID: tokenID}
			}
		case "unsubscribe":
			if tokenID := cmd["token_id"]; tokenID != "" {
				c.hub.unsubscribe <- subscriptionRequest{client: c, tokenID: tokenID}
			}
		}
	}
}

func (c *Client) writePump() {
	defer c.conn.Close()
	for msg := range c.send {
		if err := c.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
			break
		}
	}
}
