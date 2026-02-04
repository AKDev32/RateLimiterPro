// Rate Limiting Algorithms
// Implementation of all 4 major rate limiting algorithms

// 1. TOKEN BUCKET ALGORITHM
class TokenBucket {
    constructor(capacity = 100, refillRate = 10) {
        this.capacity = capacity;
        this.tokens = capacity;
        this.refillRate = refillRate; // tokens per second
        this.lastRefill = Date.now();
    }

    // Refill tokens based on time passed
    refill() {
        const now = Date.now();
        const timePassed = (now - this.lastRefill) / 1000; // seconds
        const tokensToAdd = timePassed * this.refillRate;
        this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
        this.lastRefill = now;
    }

    // Check if request is allowed
    allow(tokens = 1) {
        this.refill();
        
        if (this.tokens >= tokens) {
            this.tokens -= tokens;
            return {
                allowed: true,
                remaining: Math.floor(this.tokens),
                capacity: this.capacity
            };
        }
        
        return {
            allowed: false,
            remaining: Math.floor(this.tokens),
            capacity: this.capacity
        };
    }

    // Get current status
    getStatus() {
        this.refill();
        return {
            tokens: Math.floor(this.tokens),
            capacity: this.capacity,
            percentage: (this.tokens / this.capacity) * 100
        };
    }
}

// 2. LEAKY BUCKET ALGORITHM
class LeakyBucket {
    constructor(capacity = 50, outflowRate = 5) {
        this.capacity = capacity;
        this.queue = [];
        this.outflowRate = outflowRate; // requests per second
        this.lastProcess = Date.now();
        this.processing = false;
    }

    // Start processing queue
    startProcessing() {
        if (this.processing) return;
        this.processing = true;
        
        setInterval(() => {
            const now = Date.now();
            const timePassed = (now - this.lastProcess) / 1000;
            const itemsToProcess = Math.floor(timePassed * this.outflowRate);
            
            for (let i = 0; i < itemsToProcess && this.queue.length > 0; i++) {
                this.queue.shift(); // Remove from queue (FIFO)
            }
            
            this.lastProcess = now;
        }, 100); // Check every 100ms
    }

    // Check if request is allowed
    allow() {
        if (this.queue.length < this.capacity) {
            this.queue.push(Date.now());
            if (!this.processing) this.startProcessing();
            
            return {
                allowed: true,
                queueSize: this.queue.length,
                capacity: this.capacity
            };
        }
        
        return {
            allowed: false,
            queueSize: this.queue.length,
            capacity: this.capacity
        };
    }

    // Get current status
    getStatus() {
        return {
            queueSize: this.queue.length,
            capacity: this.capacity,
            percentage: (this.queue.length / this.capacity) * 100
        };
    }
}

// 3. SLIDING WINDOW COUNTER ALGORITHM
class SlidingWindowCounter {
    constructor(windowSize = 60, limit = 100) {
        this.windowSize = windowSize * 1000; // Convert to milliseconds
        this.limit = limit;
        this.previousWindow = { count: 0, timestamp: Date.now() };
        this.currentWindow = { count: 0, timestamp: Date.now() };
    }

    // Check if request is allowed
    allow() {
        const now = Date.now();
        
        // Check if we need to move to a new window
        if (now - this.currentWindow.timestamp >= this.windowSize) {
            this.previousWindow = this.currentWindow;
            this.currentWindow = { count: 0, timestamp: now };
        }
        
        // Calculate weighted count using sliding window formula
        const prevWeight = Math.max(0, 1 - (now - this.previousWindow.timestamp) / this.windowSize);
        const estimatedCount = this.previousWindow.count * prevWeight + this.currentWindow.count;
        
        if (estimatedCount < this.limit) {
            this.currentWindow.count++;
            return {
                allowed: true,
                count: Math.floor(estimatedCount),
                limit: this.limit
            };
        }
        
        return {
            allowed: false,
            count: Math.floor(estimatedCount),
            limit: this.limit
        };
    }

    // Get current status
    getStatus() {
        const now = Date.now();
        const prevWeight = Math.max(0, 1 - (now - this.previousWindow.timestamp) / this.windowSize);
        const estimatedCount = this.previousWindow.count * prevWeight + this.currentWindow.count;
        
        return {
            count: Math.floor(estimatedCount),
            limit: this.limit,
            percentage: (estimatedCount / this.limit) * 100
        };
    }
}

// 4. FIXED WINDOW COUNTER ALGORITHM
class FixedWindowCounter {
    constructor(windowSize = 60, limit = 100) {
        this.windowSize = windowSize * 1000; // Convert to milliseconds
        this.limit = limit;
        this.counter = 0;
        this.windowStart = Date.now();
    }

    // Check if request is allowed
    allow() {
        const now = Date.now();
        
        // Reset counter if window has passed
        if (now - this.windowStart >= this.windowSize) {
            this.counter = 0;
            this.windowStart = now;
        }
        
        if (this.counter < this.limit) {
            this.counter++;
            return {
                allowed: true,
                count: this.counter,
                limit: this.limit
            };
        }
        
        return {
            allowed: false,
            count: this.counter,
            limit: this.limit
        };
    }

    // Get current status
    getStatus() {
        const now = Date.now();
        
        // Reset if window has passed
        if (now - this.windowStart >= this.windowSize) {
            this.counter = 0;
            this.windowStart = now;
        }
        
        return {
            count: this.counter,
            limit: this.limit,
            percentage: (this.counter / this.limit) * 100,
            windowRemaining: Math.max(0, this.windowSize - (now - this.windowStart)) / 1000
        };
    }
}

// RATE LIMITER MANAGER
// Manages all algorithms and processes requests
class RateLimiterManager {
    constructor() {
        this.algorithms = {
            'token-bucket': new TokenBucket(100, 10),
            'leaky-bucket': new LeakyBucket(50, 5),
            'sliding-window': new SlidingWindowCounter(60, 100),
            'fixed-window': new FixedWindowCounter(60, 100)
        };
        
        this.activeAlgorithm = 'token-bucket';
        
        this.stats = {
            totalRequests: 0,
            allowedRequests: 0,
            blockedRequests: 0,
            latencies: []
        };
    }

    // Process a request through selected algorithm
    processRequest(algorithm = this.activeAlgorithm) {
        const startTime = performance.now();
        
        // Use Redis for distributed rate limiting
        const key = `ratelimit:${algorithm}`;
        redis.incr(key);
        
        const limiter = this.algorithms[algorithm];
        const result = limiter.allow();
        
        const latency = performance.now() - startTime;
        
        // Update statistics
        this.stats.totalRequests++;
        if (result.allowed) {
            this.stats.allowedRequests++;
        } else {
            this.stats.blockedRequests++;
        }
        
        this.stats.latencies.push(latency);
        if (this.stats.latencies.length > 100) {
            this.stats.latencies.shift();
        }
        
        return {
            ...result,
            latency: latency.toFixed(3),
            algorithm,
            statusCode: result.allowed ? 200 : 429
        };
    }

    // Get overall statistics
    getStats() {
        const avgLatency = this.stats.latencies.length > 0
            ? this.stats.latencies.reduce((a, b) => a + b, 0) / this.stats.latencies.length
            : 0;
        
        const successRate = this.stats.totalRequests > 0
            ? (this.stats.allowedRequests / this.stats.totalRequests) * 100
            : 100;
        
        return {
            ...this.stats,
            avgLatency: avgLatency.toFixed(3),
            successRate: successRate.toFixed(2)
        };
    }

    // Get status of specific algorithm
    getAlgorithmStatus(name) {
        return this.algorithms[name].getStatus();
    }

    // Update algorithm configuration
    updateConfig(algorithm, config) {
        switch (algorithm) {
            case 'token-bucket':
                this.algorithms[algorithm] = new TokenBucket(config.capacity, config.refillRate);
                break;
            case 'leaky-bucket':
                this.algorithms[algorithm] = new LeakyBucket(config.capacity, config.outflowRate);
                break;
            case 'sliding-window':
                this.algorithms[algorithm] = new SlidingWindowCounter(config.windowSize, config.limit);
                break;
            case 'fixed-window':
                this.algorithms[algorithm] = new FixedWindowCounter(config.windowSize, config.limit);
                break;
        }
    }

    // Reset all statistics
    reset() {
        this.stats = {
            totalRequests: 0,
            allowedRequests: 0,
            blockedRequests: 0,
            latencies: []
        };
        redis.clear();
    }

    // Set active algorithm
    setActiveAlgorithm(algorithm) {
        this.activeAlgorithm = algorithm;
    }
}

// Create global rate limiter instance
const rateLimiter = new RateLimiterManager();