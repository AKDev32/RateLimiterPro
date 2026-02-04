// Traffic Simulator
// Simulates different traffic patterns for testing rate limiters

class TrafficSimulator {
    constructor() {
        this.running = false;
        this.interval = null;
        
        // Traffic patterns
        this.patterns = {
            constant: (rps, elapsed) => rps,
            burst: (rps, elapsed) => {
                // Burst every 10 seconds
                const second = Math.floor(elapsed) % 10;
                return second < 2 ? rps * 3 : rps * 0.3;
            },
            spike: (rps, elapsed) => {
                // Single spike at 15 seconds
                const second = Math.floor(elapsed);
                return second === 15 ? rps * 5 : rps;
            },
            gradual: (rps, elapsed) => {
                // Gradually increase
                return rps * (1 + elapsed / 30);
            }
        };
        
        this.currentPattern = 'constant';
        this.stats = {
            total: 0,
            allowed: 0,
            blocked: 0
        };
    }

    // Start simulation
    start(pattern, rps, duration, algorithm) {
        if (this.running) return;
        
        this.running = true;
        this.currentPattern = pattern;
        this.stats = { total: 0, allowed: 0, blocked: 0 };
        
        const startTime = Date.now();
        const endTime = startTime + (duration * 1000);
        
        this.interval = setInterval(() => {
            if (Date.now() >= endTime) {
                this.stop();
                return;
            }
            
            const elapsed = (Date.now() - startTime) / 1000;
            const currentRps = this.patterns[pattern](rps, elapsed);
            
            // Send requests
            const requestsToSend = Math.floor(currentRps / 10); // Per 100ms
            for (let i = 0; i < requestsToSend; i++) {
                const result = rateLimiter.processRequest(algorithm);
                
                this.stats.total++;
                if (result.allowed) {
                    this.stats.allowed++;
                } else {
                    this.stats.blocked++;
                }
                
                // Update UI
                this.updateUI();
            }
        }, 100);
    }

    // Stop simulation
    stop() {
        this.running = false;
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }

    // Update UI with current stats
    updateUI() {
        document.getElementById('sim-total').textContent = this.stats.total;
        document.getElementById('sim-allowed').textContent = this.stats.allowed;
        document.getElementById('sim-blocked').textContent = this.stats.blocked;
        
        const rate = this.stats.total > 0
            ? ((this.stats.allowed / this.stats.total) * 100).toFixed(1)
            : 0;
        document.getElementById('sim-rate').textContent = rate + '%';
    }

    // Get current statistics
    getStats() {
        return { ...this.stats };
    }

    // Reset statistics
    reset() {
        this.stats = { total: 0, allowed: 0, blocked: 0 };
        this.updateUI();
    }
}

// Create global simulator instance
const simulator = new TrafficSimulator();