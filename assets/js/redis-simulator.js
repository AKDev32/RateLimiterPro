// Redis Simulator
// Simulates Redis in-memory operations for rate limiting

class RedisSimulator {
    constructor() {
        this.storage = new Map();
        this.operations = 0;
        this.startTime = Date.now();
    }

    // INCR - Increment counter by 1
    incr(key) {
        this.operations++;
        const value = (this.storage.get(key) || 0) + 1;
        this.storage.set(key, value);
        return value;
    }

    // EXPIRE - Set expiration time for key
    expire(key, seconds) {
        this.operations++;
        setTimeout(() => {
            this.storage.delete(key);
        }, seconds * 1000);
    }

    // GET - Retrieve value
    get(key) {
        this.operations++;
        return this.storage.get(key) || 0;
    }

    // SET - Store value
    set(key, value) {
        this.operations++;
        this.storage.set(key, value);
    }

    // DELETE - Remove key
    delete(key) {
        this.operations++;
        return this.storage.delete(key);
    }

    // Get operations per second
    getOpsPerSecond() {
        const elapsed = (Date.now() - this.startTime) / 1000;
        return Math.round(this.operations / elapsed);
    }

    // Get memory usage (simulated)
    getMemoryUsage() {
        return Math.round(this.storage.size * 0.1); // MB
    }

    // Clear all data
    clear() {
        this.storage.clear();
        this.operations = 0;
    }

    // Get storage size
    size() {
        return this.storage.size;
    }
}

// Create global Redis instance
const redis = new RedisSimulator();