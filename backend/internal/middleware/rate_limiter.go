package middleware

import (
	"log/slog"
	"sync"
	"time"

	"github.com/gbart/fcabl-api/internal/observability"
	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

// client tracks the limiter and the last time it was seen
type client struct {
	limiter  *rate.Limiter
	lastSeen time.Time
}

// IpRateLimiter manages rate limiting for clients based on their IP addresses
type IpRateLimiter struct {
	name string
	ips  map[string]*client
	mu   sync.Mutex
	r    rate.Limit
	b    int
}

// NewIpRateLimiter initializes a new IpRateLimiter with the given rate and burst size
func NewIpRateLimiter(name string, r rate.Limit, b int) *IpRateLimiter {
	i := &IpRateLimiter{
		name: name,
		ips:  make(map[string]*client),
		r:    r,
		b:    b,
	}

	go i.cleanup()
	return i
}

func (i *IpRateLimiter) cleanup() {
	for {
		time.Sleep(time.Minute)
		i.mu.Lock()
		for ip, v := range i.ips {
			if time.Since(v.lastSeen) > 3*time.Minute {
				delete(i.ips, ip)
			}
		}
		i.mu.Unlock()
	}
}

// getLimiter retrieves the rate limiter for a given IP address, creating one if it doesn't exist
func (i *IpRateLimiter) GetLimiter(ip string) *rate.Limiter {
	i.mu.Lock()
	defer i.mu.Unlock()

	v, exists := i.ips[ip]
	if !exists {
		limiter := rate.NewLimiter(i.r, i.b)
		i.ips[ip] = &client{limiter: limiter, lastSeen: time.Now()}
		return limiter
	}

	v.lastSeen = time.Now()
	return v.limiter
}

func RateLimitMiddleware(ipRateLimiter *IpRateLimiter) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := c.Request.Context()
		ip := c.ClientIP()
		limiter := ipRateLimiter.GetLimiter(ip)

		if !limiter.Allow() {
			slog.WarnContext(ctx, "Rate limit exceeded",
				observability.AppendContextFields(ctx,
					"limiter", ipRateLimiter.name,
					"path", c.Request.URL.Path,
					"method", c.Request.Method,
					"client_ip", ip,
				)...,
			)
			c.AbortWithStatusJSON(429, gin.H{
				"error": "Too many requests. Please try again later.",
			})
			return
		}

		c.Next()
	}
}
