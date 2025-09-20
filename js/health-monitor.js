/**
 * HealthMonitor - Application health monitoring and diagnostics
 */

class HealthMonitor {
    constructor() {
        this.healthChecks = new Map();
        this.healthHistory = [];
        this.maxHistoryLength = 50;
        this.checkInterval = 30000; // 30 seconds
        this.monitoringActive = false;
        this.intervalId = null;
        
        // Health status levels
        this.healthLevels = {
            HEALTHY: 'healthy',
            WARNING: 'warning',
            CRITICAL: 'critical',
            UNKNOWN: 'unknown'
        };
        
        // Initialize health checks
        this.setupHealthChecks();
    }
    
    /**
     * Setup all health checks
     */
    setupHealthChecks() {
        // Camera health check
        this.addHealthCheck('camera', {
            name: 'Camera System',
            check: () => this.checkCameraHealth(),
            critical: true,
            interval: 10000 // Check every 10 seconds
        });
        
        // Model health check
        this.addHealthCheck('models', {
            name: 'AI Models',
            check: () => this.checkModelHealth(),
            critical: true,
            interval: 30000 // Check every 30 seconds
        });
        
        // Performance health check
        this.addHealthCheck('performance', {
            name: 'Performance',
            check: () => this.checkPerformanceHealth(),
            critical: false,
            interval: 5000 // Check every 5 seconds
        });
        
        // Memory health check
        this.addHealthCheck('memory', {
            name: 'Memory Usage',
            check: () => this.checkMemoryHealth(),
            critical: false,
            interval: 15000 // Check every 15 seconds
        });
        
        // Network health check
        this.addHealthCheck('network', {
            name: 'Network Connectivity',
            check: () => this.checkNetworkHealth(),
            critical: false,
            interval: 60000 // Check every minute
        });
        
        // Browser compatibility check
        this.addHealthCheck('browser', {
            name: 'Browser Compatibility',
            check: () => this.checkBrowserHealth(),
            critical: true,
            interval: 0 // Check once only
        });
    }
    
    /**
     * Add a health check
     * @param {string} id - Health check ID
     * @param {Object} config - Health check configuration
     */
    addHealthCheck(id, config) {
        this.healthChecks.set(id, {
            ...config,
            lastCheck: 0,
            lastResult: null,
            status: this.healthLevels.UNKNOWN
        });
    }
    
    /**
     * Start health monitoring
     */
    startMonitoring() {
        if (this.monitoringActive) return;
        
        console.log('Starting health monitoring...');
        this.monitoringActive = true;
        
        // Run initial health check
        this.runAllHealthChecks();
        
        // Set up periodic monitoring
        this.intervalId = setInterval(() => {
            this.runPeriodicHealthChecks();
        }, 5000); // Check every 5 seconds
        
        console.log('Health monitoring started');
    }
    
    /**
     * Stop health monitoring
     */
    stopMonitoring() {
        if (!this.monitoringActive) return;
        
        console.log('Stopping health monitoring...');
        this.monitoringActive = false;
        
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        
        console.log('Health monitoring stopped');
    }
    
    /**
     * Run all health checks
     */
    async runAllHealthChecks() {
        const results = {};
        
        for (const [id, check] of this.healthChecks) {
            try {
                results[id] = await this.runHealthCheck(id);
            } catch (error) {
                console.error(`Health check ${id} failed:`, error);
                results[id] = {
                    status: this.healthLevels.CRITICAL,
                    message: `Health check failed: ${error.message}`,
                    timestamp: Date.now()
                };
            }
        }
        
        // Record overall health
        this.recordHealthSnapshot(results);
        
        return results;
    }
    
    /**
     * Run periodic health checks based on intervals
     */
    async runPeriodicHealthChecks() {
        const now = Date.now();
        
        for (const [id, check] of this.healthChecks) {
            // Skip if interval is 0 (run once only) and already checked
            if (check.interval === 0 && check.lastCheck > 0) {
                continue;
            }
            
            // Check if it's time to run this check
            if (now - check.lastCheck >= check.interval) {
                try {
                    await this.runHealthCheck(id);
                } catch (error) {
                    console.error(`Periodic health check ${id} failed:`, error);
                }
            }
        }
    }
    
    /**
     * Run a specific health check
     * @param {string} id - Health check ID
     */
    async runHealthCheck(id) {
        const check = this.healthChecks.get(id);
        if (!check) {
            throw new Error(`Health check ${id} not found`);
        }
        
        const startTime = Date.now();
        
        try {
            const result = await check.check();
            
            // Update check record
            check.lastCheck = startTime;
            check.lastResult = result;
            check.status = result.status;
            
            // Log if status changed
            if (check.previousStatus && check.previousStatus !== result.status) {
                console.log(`Health check ${id} status changed: ${check.previousStatus} -> ${result.status}`);
            }
            check.previousStatus = result.status;
            
            return result;
            
        } catch (error) {
            const result = {
                status: this.healthLevels.CRITICAL,
                message: `Check failed: ${error.message}`,
                timestamp: startTime,
                error: error.message
            };
            
            check.lastCheck = startTime;
            check.lastResult = result;
            check.status = result.status;
            
            return result;
        }
    }
    
    /**
     * Check camera health
     */
    async checkCameraHealth() {
        if (!window.app || !window.app.videoStreamManager) {
            return {
                status: this.healthLevels.UNKNOWN,
                message: 'Video stream manager not available',
                timestamp: Date.now()
            };
        }
        
        const videoManager = window.app.videoStreamManager;
        const status = videoManager.getStatus();
        
        if (!status.hasMediaStream && window.app.isRunning) {
            return {
                status: this.healthLevels.CRITICAL,
                message: 'Camera stream lost while application is running',
                timestamp: Date.now(),
                details: status
            };
        }
        
        if (status.isStreaming && status.videoReady) {
            const metrics = videoManager.getPerformanceMetrics();
            
            if (metrics.currentFps < 10) {
                return {
                    status: this.healthLevels.WARNING,
                    message: `Low frame rate: ${metrics.currentFps} FPS`,
                    timestamp: Date.now(),
                    details: metrics
                };
            }
            
            return {
                status: this.healthLevels.HEALTHY,
                message: `Camera working normally (${metrics.currentFps} FPS)`,
                timestamp: Date.now(),
                details: metrics
            };
        }
        
        return {
            status: this.healthLevels.HEALTHY,
            message: 'Camera ready but not active',
            timestamp: Date.now(),
            details: status
        };
    }
    
    /**
     * Check AI models health
     */
    async checkModelHealth() {
        if (!window.app) {
            return {
                status: this.healthLevels.UNKNOWN,
                message: 'Application not available',
                timestamp: Date.now()
            };
        }
        
        const issues = [];
        let overallStatus = this.healthLevels.HEALTHY;
        
        // Check hand detection engine
        if (window.app.handDetectionEngine) {
            if (!window.app.handDetectionEngine.isInitialized) {
                issues.push('Hand detection engine not initialized');
                overallStatus = this.healthLevels.CRITICAL;
            }
        } else {
            issues.push('Hand detection engine not available');
            overallStatus = this.healthLevels.CRITICAL;
        }
        
        // Check gesture classifier
        if (window.app.gestureClassifier) {
            if (!window.app.gestureClassifier.isModelLoaded) {
                issues.push('Gesture classifier model not loaded');
                if (overallStatus !== this.healthLevels.CRITICAL) {
                    overallStatus = this.healthLevels.WARNING;
                }
            }
        } else {
            issues.push('Gesture classifier not available');
            overallStatus = this.healthLevels.CRITICAL;
        }
        
        return {
            status: overallStatus,
            message: issues.length > 0 ? issues.join(', ') : 'All AI models working normally',
            timestamp: Date.now(),
            details: {
                handDetection: window.app.handDetectionEngine?.isInitialized || false,
                gestureClassifier: window.app.gestureClassifier?.isModelLoaded || false,
                issues
            }
        };
    }
    
    /**
     * Check performance health
     */
    async checkPerformanceHealth() {
        if (!window.app || !window.app.performanceMonitor) {
            return {
                status: this.healthLevels.UNKNOWN,
                message: 'Performance monitor not available',
                timestamp: Date.now()
            };
        }
        
        const summary = window.app.performanceMonitor.getPerformanceSummary();
        const issues = [];
        let status = this.healthLevels.HEALTHY;
        
        // Check FPS
        if (summary.fps.current > 0 && summary.fps.current < 15) {
            issues.push(`Low FPS: ${summary.fps.current}`);
            status = this.healthLevels.WARNING;
        }
        
        // Check inference time
        if (summary.inferenceTime.current > 150) {
            issues.push(`Slow inference: ${summary.inferenceTime.current}ms`);
            if (status !== this.healthLevels.WARNING) {
                status = this.healthLevels.WARNING;
            }
        }
        
        // Check memory usage
        if (summary.memory.percentage > 85) {
            issues.push(`High memory usage: ${summary.memory.percentage}%`);
            status = this.healthLevels.CRITICAL;
        } else if (summary.memory.percentage > 70) {
            issues.push(`Elevated memory usage: ${summary.memory.percentage}%`);
            if (status === this.healthLevels.HEALTHY) {
                status = this.healthLevels.WARNING;
            }
        }
        
        return {
            status,
            message: issues.length > 0 ? issues.join(', ') : 'Performance is good',
            timestamp: Date.now(),
            details: summary
        };
    }
    
    /**
     * Check memory health
     */
    async checkMemoryHealth() {
        const memoryInfo = {
            available: false,
            used: 0,
            total: 0,
            percentage: 0
        };
        
        if (performance.memory) {
            memoryInfo.available = true;
            memoryInfo.used = Math.round(performance.memory.usedJSHeapSize / 1024 / 1024);
            memoryInfo.total = Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024);
            memoryInfo.percentage = Math.round((performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100);
        }
        
        let status = this.healthLevels.HEALTHY;
        let message = 'Memory usage is normal';
        
        if (memoryInfo.available) {
            if (memoryInfo.percentage > 90) {
                status = this.healthLevels.CRITICAL;
                message = `Critical memory usage: ${memoryInfo.percentage}% (${memoryInfo.used}MB/${memoryInfo.total}MB)`;
            } else if (memoryInfo.percentage > 75) {
                status = this.healthLevels.WARNING;
                message = `High memory usage: ${memoryInfo.percentage}% (${memoryInfo.used}MB/${memoryInfo.total}MB)`;
            } else {
                message = `Memory usage: ${memoryInfo.percentage}% (${memoryInfo.used}MB/${memoryInfo.total}MB)`;
            }
        } else {
            status = this.healthLevels.UNKNOWN;
            message = 'Memory information not available';
        }
        
        return {
            status,
            message,
            timestamp: Date.now(),
            details: memoryInfo
        };
    }
    
    /**
     * Check network health
     */
    async checkNetworkHealth() {
        const networkInfo = {
            online: navigator.onLine,
            connection: null,
            effectiveType: 'unknown',
            downlink: 0
        };
        
        if (navigator.connection) {
            networkInfo.connection = true;
            networkInfo.effectiveType = navigator.connection.effectiveType || 'unknown';
            networkInfo.downlink = navigator.connection.downlink || 0;
        }
        
        let status = this.healthLevels.HEALTHY;
        let message = 'Network connection is good';
        
        if (!networkInfo.online) {
            status = this.healthLevels.WARNING;
            message = 'Device is offline';
        } else if (networkInfo.effectiveType === 'slow-2g' || networkInfo.effectiveType === '2g') {
            status = this.healthLevels.WARNING;
            message = `Slow network connection: ${networkInfo.effectiveType}`;
        }
        
        return {
            status,
            message,
            timestamp: Date.now(),
            details: networkInfo
        };
    }
    
    /**
     * Check browser compatibility
     */
    async checkBrowserHealth() {
        const compatibility = {
            getUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
            webgl: this.checkWebGLSupport(),
            webAssembly: typeof WebAssembly !== 'undefined',
            serviceWorker: 'serviceWorker' in navigator,
            speechSynthesis: 'speechSynthesis' in window,
            indexedDB: 'indexedDB' in window
        };
        
        const issues = [];
        let status = this.healthLevels.HEALTHY;
        
        if (!compatibility.getUserMedia) {
            issues.push('Camera access not supported');
            status = this.healthLevels.CRITICAL;
        }
        
        if (!compatibility.webgl) {
            issues.push('WebGL not supported');
            status = this.healthLevels.CRITICAL;
        }
        
        if (!compatibility.webAssembly) {
            issues.push('WebAssembly not supported');
            if (status !== this.healthLevels.CRITICAL) {
                status = this.healthLevels.WARNING;
            }
        }
        
        if (!compatibility.speechSynthesis) {
            issues.push('Speech synthesis not supported');
            if (status === this.healthLevels.HEALTHY) {
                status = this.healthLevels.WARNING;
            }
        }
        
        return {
            status,
            message: issues.length > 0 ? `Browser compatibility issues: ${issues.join(', ')}` : 'Browser fully compatible',
            timestamp: Date.now(),
            details: compatibility
        };
    }
    
    /**
     * Check WebGL support
     */
    checkWebGLSupport() {
        try {
            const canvas = document.createElement('canvas');
            return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
        } catch (e) {
            return false;
        }
    }
    
    /**
     * Record health snapshot
     * @param {Object} results - Health check results
     */
    recordHealthSnapshot(results) {
        const snapshot = {
            timestamp: Date.now(),
            overall: this.calculateOverallHealth(results),
            checks: results
        };
        
        this.healthHistory.push(snapshot);
        
        // Keep history size manageable
        if (this.healthHistory.length > this.maxHistoryLength) {
            this.healthHistory.shift();
        }
        
        // Dispatch health update event
        const event = new CustomEvent('healthUpdate', { detail: snapshot });
        document.dispatchEvent(event);
    }
    
    /**
     * Calculate overall health status
     * @param {Object} results - Health check results
     */
    calculateOverallHealth(results) {
        const statuses = Object.values(results).map(r => r.status);
        
        if (statuses.includes(this.healthLevels.CRITICAL)) {
            return this.healthLevels.CRITICAL;
        }
        
        if (statuses.includes(this.healthLevels.WARNING)) {
            return this.healthLevels.WARNING;
        }
        
        if (statuses.includes(this.healthLevels.UNKNOWN)) {
            return this.healthLevels.UNKNOWN;
        }
        
        return this.healthLevels.HEALTHY;
    }
    
    /**
     * Get current health status
     */
    getCurrentHealth() {
        if (this.healthHistory.length === 0) {
            return {
                overall: this.healthLevels.UNKNOWN,
                message: 'No health data available',
                timestamp: Date.now()
            };
        }
        
        return this.healthHistory[this.healthHistory.length - 1];
    }
    
    /**
     * Get health summary
     */
    getHealthSummary() {
        const current = this.getCurrentHealth();
        const checks = {};
        
        for (const [id, check] of this.healthChecks) {
            checks[id] = {
                name: check.name,
                status: check.status,
                lastCheck: check.lastCheck,
                lastResult: check.lastResult,
                critical: check.critical
            };
        }
        
        return {
            overall: current.overall,
            timestamp: current.timestamp,
            checks,
            history: this.healthHistory.slice(-10), // Last 10 snapshots
            monitoring: this.monitoringActive
        };
    }
    
    /**
     * Generate diagnostic report
     */
    generateDiagnosticReport() {
        const summary = this.getHealthSummary();
        const userAgent = navigator.userAgent;
        const url = window.location.href;
        
        return {
            timestamp: new Date().toISOString(),
            userAgent,
            url,
            health: summary,
            performance: window.app?.performanceMonitor?.getPerformanceSummary() || null,
            errors: window.errorHandler?.getErrorStatistics() || null
        };
    }
}

// Create global health monitor instance
window.healthMonitor = new HealthMonitor();