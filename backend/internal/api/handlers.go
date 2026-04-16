package api

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"polymarket/internal/models"
	"polymarket/internal/polymarket"
)

var client = polymarket.NewClient()

// RegisterRoutes wires all REST endpoints
func RegisterRoutes(r *gin.Engine) {
	v1 := r.Group("/api/v1")

	// Markets
	v1.GET("/markets", getMarkets)
	v1.GET("/markets/:conditionID", getMarket)

	// Order book & prices
	v1.GET("/orderbook/:tokenID", getOrderBook)
	v1.GET("/spread/:tokenID", getSpread)
	v1.GET("/price/:tokenID", getPrice)

	// Trading (auth required)
	v1.GET("/orders", getOrders)
	v1.POST("/orders", placeOrder)
	v1.DELETE("/orders/:orderID", cancelOrder)
	v1.GET("/trades", getTrades)

	// Health
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})
}

// ─── Market handlers ──────────────────────────────────────────────────────────

func getMarkets(c *gin.Context) {
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	offset, _ := strconv.Atoi(c.DefaultQuery("offset", "0"))
	query := c.Query("q")

	markets, err := client.GetMarkets(limit, offset, query)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": markets, "count": len(markets)})
}

func getMarket(c *gin.Context) {
	market, err := client.GetMarket(c.Param("conditionID"))
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, market)
}

// ─── Order book & price handlers ─────────────────────────────────────────────

func getOrderBook(c *gin.Context) {
	ob, err := client.GetOrderBook(c.Param("tokenID"))
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, ob)
}

func getSpread(c *gin.Context) {
	spread, err := client.GetSpread(c.Param("tokenID"))
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, spread)
}

func getPrice(c *gin.Context) {
	price, err := client.GetPrice(c.Param("tokenID"))
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"token_id": c.Param("tokenID"), "price": price})
}

// ─── Trading handlers ─────────────────────────────────────────────────────────

func getOrders(c *gin.Context) {
	status := c.DefaultQuery("status", "LIVE")
	orders, err := client.GetOrders(status)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": orders})
}

func placeOrder(c *gin.Context) {
	var req models.OrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request: " + err.Error()})
		return
	}

	order, err := client.PlaceOrder(&req)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, order)
}

func cancelOrder(c *gin.Context) {
	if err := client.CancelOrder(c.Param("orderID")); err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "cancelled"})
}

func getTrades(c *gin.Context) {
	trades, err := client.GetTrades()
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": trades})
}
