// Main Application
// Handles UI interactions and system management

class RateLimiterApp {
    constructor() {
        this.startTime = Date.now();
        this.updateInterval = null;
        this.activityLog = [];
        this.init();
    }

    init() {
        this.setupNavigation();
        this.setupEventListeners();
        this.startUpdates();
        
        console.log('%c🚀 RateLimiter Pro v2.0', 'font-size: 20px; color: #00d4ff; font-weight: bold');
        console.log('%cFAANG-Level Rate Limiting System', 'color: #00ff88');
        console.log('%c- Token Bucket Algorithm ✓', 'color: #9ca3af');
        console.log('%c- Leaky Bucket Algorithm ✓', 'color: #9ca3af');
        console.log('%c- Sliding Window Counter ✓', 'color: #9ca3af');
        console.log('%c- Fixed Window Counter ✓', 'color: #9ca3af');
        console.log('%c- Redis Simulation ✓', 'color: #9ca3af');
        console.log('%c- Distributed Architecture ✓', 'color: #9ca3af');
    }

    setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', () => {
                // Update active nav
                document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
                
                btn.classList.add('active');
                document.getElementById(`${btn.dataset.view}-view`).classList.add('active');
            });
        });
    }

    setupEventListeners() {
        // Pattern selector
        document.querySelectorAll('.pattern-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.pattern-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }

    startUpdates() {
        this.updateInterval = setInterval(() => {
            this.updateStats();
            this.updateAlgorithmStatus();
            this.updateUptime();
        }, 1000);
    }

    updateStats() {
        const stats = rateLimiter.getStats();
        
        document.getElementById('total-requests').textContent = stats.totalRequests.toLocaleString();
        document.getElementById('allowed-requests').textContent = stats.allowedRequests.toLocaleString();
        document.getElementById('blocked-requests').textContent = stats.blockedRequests.toLocaleString();
        document.getElementById('avg-latency').textContent = stats.avgLatency + 'ms';
        document.getElementById('redis-ops').textContent = redis.getOpsPerSecond();
        document.getElementById('memory-usage').textContent = redis.getMemoryUsage() + ' MB';
        document.getElementById('success-rate').textContent = stats.successRate + '%';
    }

    updateAlgorithmStatus() {
        const algos = ['token-bucket', 'leaky-bucket', 'sliding-window', 'fixed-window'];
        const prefixes = ['tb', 'lb', 'sw', 'fw'];
        
        algos.forEach((algo, index) => {
            const status = rateLimiter.getAlgorithmStatus(algo);
            const prefix = prefixes[index];
            
            if (algo === 'token-bucket') {
                document.getElementById(`${prefix}-current`).textContent = status.tokens;
                document.getElementById(`${prefix}-progress`).style.width = status.percentage + '%';
            } else if (algo === 'leaky-bucket') {
                document.getElementById(`${prefix}-queue`).textContent = status.queueSize;
                document.getElementById(`${prefix}-progress`).style.width = status.percentage + '%';
            } else {
                document.getElementById(`${prefix}-count`).textContent = status.count;
                document.getElementById(`${prefix}-progress`).style.width = status.percentage + '%';
            }
        });
    }

    updateUptime() {
        const uptime = Date.now() - this.startTime;
        const hours = Math.floor(uptime / 3600000);
        const minutes = Math.floor((uptime % 3600000) / 60000);
        const seconds = Math.floor((uptime % 60000) / 1000);
        
        document.getElementById('uptime').textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    addActivity(result) {
        const feed = document.getElementById('activity-feed');
        if (!feed) return;

        const empty = feed.querySelector('.empty-state');
        if (empty) empty.remove();

        const item = document.createElement('div');
        item.className = `activity-item ${result.allowed ? 'allowed' : 'blocked'}`;
        item.innerHTML = `
            <span class="timestamp">${new Date().toLocaleTimeString()}</span>
            <span class="status-dot"></span>
            <span class="message">${result.allowed ? 'Request allowed' : 'Request blocked (429)'} - ${result.algorithm}</span>
        `;
        
        feed.insertBefore(item, feed.firstChild);
        
        // Keep only last 50 items
        while (feed.children.length > 50) {
            feed.removeChild(feed.lastChild);
        }
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Initialize app
let app;
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        app = new RateLimiterApp();
    });
} else {
    app = new RateLimiterApp();
}

// Global Functions

function toggleTheme() {
    document.body.classList.toggle('light-theme');
    const toggle = document.querySelector('.theme-toggle');
    toggle.textContent = document.body.classList.contains('light-theme') ? '☀️' : '🌙';
    app.showToast('Theme changed', 'info');
}

function refreshStats() {
    app.updateStats();
    app.showToast('Statistics refreshed', 'success');
}

function runDemo() {
    app.showToast('Running demo...', 'info');
    
    let count = 0;
    const demoInterval = setInterval(() => {
        if (count++ >= 100) {
            clearInterval(demoInterval);
            app.showToast('Demo completed!', 'success');
            return;
        }
        
        const result = rateLimiter.processRequest('token-bucket');
        app.addActivity(result);
    }, 50);
}

function clearActivity() {
    const feed = document.getElementById('activity-feed');
    feed.innerHTML = '<div class="empty-state"><p>⏳ Waiting for activity...</p></div>';
    app.showToast('Activity cleared', 'info');
}

// Algorithm Configuration Functions

function applyTokenBucketConfig() {
    const capacity = parseInt(document.getElementById('tb-capacity').value);
    const refillRate = parseInt(document.getElementById('tb-refill').value);
    
    rateLimiter.updateConfig('token-bucket', { capacity, refillRate });
    app.showToast('Token Bucket configured', 'success');
}

function applyLeakyBucketConfig() {
    const capacity = parseInt(document.getElementById('lb-size').value);
    const outflowRate = parseInt(document.getElementById('lb-rate').value);
    
    rateLimiter.updateConfig('leaky-bucket', { capacity, outflowRate });
    app.showToast('Leaky Bucket configured', 'success');
}

function applySlidingWindowConfig() {
    const windowSize = parseInt(document.getElementById('sw-window').value);
    const limit = parseInt(document.getElementById('sw-limit').value);
    
    rateLimiter.updateConfig('sliding-window', { windowSize, limit });
    app.showToast('Sliding Window configured', 'success');
}

function applyFixedWindowConfig() {
    const windowSize = parseInt(document.getElementById('fw-window').value);
    const limit = parseInt(document.getElementById('fw-limit').value);
    
    rateLimiter.updateConfig('fixed-window', { windowSize, limit });
    app.showToast('Fixed Window configured', 'success');
}

// Simulator Functions

function startSimulation() {
    const pattern = document.querySelector('.pattern-btn.active').dataset.pattern;
    const rps = parseInt(document.getElementById('sim-rps').value);
    const duration = parseInt(document.getElementById('sim-duration').value);
    const algorithm = document.getElementById('sim-algorithm').value;
    
    simulator.reset();
    simulator.start(pattern, rps, duration, algorithm);
    
    app.showToast(`Simulation started: ${pattern} pattern`, 'info');
}

function stopSimulation() {
    simulator.stop();
    app.showToast('Simulation stopped', 'warning');
}

// Distributed Testing

function testDistributed() {
    const strategy = document.getElementById('sync-strategy').value;
    app.showToast(`Testing distributed system with ${strategy}`, 'info');
    
    // Simulate distributed load
    let count = 0;
    const interval = setInterval(() => {
        if (count++ >= 50) {
            clearInterval(interval);
            app.showToast('Distributed test completed', 'success');
            return;
        }
        
        const limiter = Math.floor(Math.random() * 3) + 1;
        const load = Math.floor(Math.random() * 100);
        
        document.getElementById(`l${limiter}-load`).textContent = load + '%';
        document.getElementById('redis-ops-dist').textContent = redis.getOpsPerSecond();
    }, 100);
}

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        switch(e.key) {
            case 'd':
                e.preventDefault();
                runDemo();
                break;
            case 'r':
                e.preventDefault();
                refreshStats();
                break;
        }
    }
});

console.log('%cKeyboard Shortcuts:', 'font-weight: bold; color: #00d4ff');
console.log('%cCtrl+D - Run Demo', 'color: #9ca3af');
console.log('%cCtrl+R - Refresh Stats', 'color: #9ca3af');