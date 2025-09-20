/**
 * PerformanceMonitor - Comprehensive performance monitoring and display system
 */

class PerformanceMonitor {
    constructor() {
        // Performance metrics storage
        this.metrics = {
            fps: {
                current: 0,
                average: 0,
                min: Infinity,
                max: 0,
                history: [],
                target: 30
            },
            inferenceTime: {
                current: 0,
                average: 0,
                min: Infinity,
                max: 0,
                history: [],
                target: 100 // ms
            },
            memoryUsage: {
                used: 0,
                total: 0,
                limit: 0,
                percentage: 0,
                history: []
            },
            gestureAccuracy: {
                totalGestures: 0,
                confidenceSum: 0,
                averageConfidence: 0,
                highConfidenceCount: 0,
                lowConfidenceCount: 0
            },
            systemHealth: {
                cameraActive: false,
                modelLoaded: false,
                networkStatus: 'online',
                batteryLevel: null,
                thermalState: 'normal'
            }
        };
        
        // Performance thresholds
        this.thresholds = {
            fps: {
                good: 25,
                warning: 15,
                critical: 10
            },
            inferenceTime: {
                good: 50,
                warning: 100,
                critical: 200
            },
            memory: {
                warning: 0.7,
                critical: 0.85
            },
            confidence: {
                high: 0.8,
                medium: 0.6,
                low: 0.4
            }
        };
        
        // UI elements for performance display
        this.elements = {
            fpsCounter: document.getElementById('fpsCounter'),
            inferenceTime: document.getElementById('inferenceTime'),
            memoryUsage: document.getElementById('memoryUsage'),
            confidenceScore: document.getElementById('confidenceScore'),
            confidenceBar: document.getElementById('confidenceBar'),
            performanceWarning: document.getElementById('performanceWarning'),
            systemStatus: document.getElementById('systemStatus'),
            detailedMetrics: document.getElementById('detailedMetrics')
        };
        
        // Performance monitoring state
        this.isMonitoring = false;
        this.monitoringInterval = null;
        this.warningTimeout = null;
        
        // History management
        this.maxHistoryLength = 100;
        this.updateInterval = 1000; // 1 second
        
        // Performance warnings
        this.activeWarnings = new Set();
        this.warningCallbacks = new Map();
        
        this.initialize();
    }
    
    /**
     * Initialize performance monitoring
     */
    initialize() {
        console.log('Initializing Performance Monitor...');
        
        // Create additional UI elements if they don't exist
        this.createMissingUIElements();
        
        // Set up performance observers
        this.setupPerformanceObservers();
        
        // Set up system monitoring
        this.setupSystemMonitoring();
        
        // Start monitoring
        this.startMonitoring();
        
        console.log('Performance Monitor initialized');
    }
    
    /**
     * Create missing UI elements for performance display
     */
    createMissingUIElements() {
        // Create memory usage display if it doesn't exist
        if (!this.elements.memoryUsage) {
            const performanceSection = document.querySelector('.bg-white.rounded-lg.shadow-lg:has(#fpsCounter)');
            if (performanceSection) {
                const memoryDiv = document.createElement('div');
                memoryDiv.className = 'flex justify-between';
                memoryDiv.innerHTML = `
                    <span class="text-gray-600">Memory:</span>
                    <span id="memoryUsage" class="font-medium">--</span>
                `;
                performanceSection.querySelector('.space-y-2').appendChild(memoryDiv);
                this.elements.memoryUsage = document.getElementById('memoryUsage');
            }
        }
        
        // Create performance warning container if it doesn't exist
        if (!this.elements.performanceWarning) {
            const warningContainer = document.createElement('div');
            warningContainer.id = 'performanceWarning';
            warningContainer.className = 'fixed top-20 right-4 max-w-md hidden z-50';
            warningContainer.setAttribute('role', 'alert');
            warningContainer.setAttribute('aria-live', 'assertive');
            warningContainer.innerHTML = `
                <div class="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
                    <div class="flex">
                        <div class="flex-1">
                            <strong class="font-bold">Performance Warning: </strong>
                            <span id="warningMessage"></span>
                        </div>
                        <button id="closeWarning" class="ml-4 text-yellow-700 hover:text-yellow-900" aria-label="Close warning">
                            ×
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(warningContainer);
            this.elements.performanceWarning = warningContainer;
            
            // Set up close button
            const closeButton = warningContainer.querySelector('#closeWarning');
            closeButton.addEventListener('click', () => this.hideWarning());
        }
        
        // Create detailed metrics panel if it doesn't exist
        if (!this.elements.detailedMetrics) {
            const detailedPanel = document.createElement('div');
            detailedPanel.id = 'detailedMetrics';
            detailedPanel.className = 'bg-white rounded-lg shadow-lg p-6 mt-6 hidden';
            detailedPanel.innerHTML = `
                <h2 class="text-xl font-semibold mb-4">Detailed Performance Metrics</h2>
                <div class="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <h3 class="font-medium text-gray-700 mb-2">Frame Rate</h3>
                        <div class="space-y-1">
                            <div class="flex justify-between">
                                <span>Current:</span>
                                <span id="fpsCurrentDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>Average:</span>
                                <span id="fpsAverageDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>Min/Max:</span>
                                <span id="fpsRangeDetail">--</span>
                            </div>
                        </div>
                    </div>
                    <div>
                        <h3 class="font-medium text-gray-700 mb-2">Inference</h3>
                        <div class="space-y-1">
                            <div class="flex justify-between">
                                <span>Current:</span>
                                <span id="inferenceCurrentDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>Average:</span>
                                <span id="inferenceAverageDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>Min/Max:</span>
                                <span id="inferenceRangeDetail">--</span>
                            </div>
                        </div>
                    </div>
                    <div>
                        <h3 class="font-medium text-gray-700 mb-2">Memory</h3>
                        <div class="space-y-1">
                            <div class="flex justify-between">
                                <span>Used:</span>
                                <span id="memoryUsedDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>Total:</span>
                                <span id="memoryTotalDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>Usage:</span>
                                <span id="memoryPercentageDetail">--</span>
                            </div>
                        </div>
                    </div>
                    <div>
                        <h3 class="font-medium text-gray-700 mb-2">Gestures</h3>
                        <div class="space-y-1">
                            <div class="flex justify-between">
                                <span>Total:</span>
                                <span id="gestureCountDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>Avg Confidence:</span>
                                <span id="gestureConfidenceDetail">--</span>
                            </div>
                            <div class="flex justify-between">
                                <span>High/Low:</span>
                                <span id="gestureAccuracyDetail">--</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="mt-4">
                    <button id="toggleDetailedMetrics" class="text-blue-600 hover:text-blue-800 text-sm">
                        Hide Detailed Metrics
                    </button>
                </div>
            `;
            
            // Insert after the performance section
            const performanceSection = document.querySelector('.bg-white.rounded-lg.shadow-lg:has(#fpsCounter)');
            if (performanceSection && performanceSection.parentNode) {
                performanceSection.parentNode.insertBefore(detailedPanel, performanceSection.nextSibling);
            }
            
            this.elements.detailedMetrics = detailedPanel;
            
            // Set up toggle button
            const toggleButton = detailedPanel.querySelector('#toggleDetailedMetrics');
            toggleButton.addEventListener('click', () => this.toggleDetailedMetrics());
        }
        
        // Add toggle button to main performance section
        const performanceSection = document.querySelector('.bg-white.rounded-lg.shadow-lg:has(#fpsCounter)');
        if (performanceSection && !performanceSection.querySelector('#showDetailedMetrics')) {
            const toggleButton = document.createElement('button');
            toggleButton.id = 'showDetailedMetrics';
            toggleButton.className = 'text-blue-600 hover:text-blue-800 text-sm mt-2';
            toggleButton.textContent = 'Show Detailed Metrics';
            toggleButton.addEventListener('click', () => this.toggleDetailedMetrics());
            performanceSection.appendChild(toggleButton);
        }
    }
    
    /**
     * Set up performance observers for advanced metrics
     */
    setupPerformanceObservers() {
        // Performance Observer for navigation and resource timing
        if ('PerformanceObserver' in window) {
            try {
                const observer = new PerformanceObserver((list) => {
                    const entries = list.getEntries();
                    entries.forEach(entry => {
                        if (entry.entryType === 'measure') {
                            this.recordCustomMetric(entry.name, entry.duration);
                        }
                    });
                });
                
                observer.observe({ entryTypes: ['measure', 'navigation'] });
            } catch (error) {
                console.warn('Performance Observer not fully supported:', error);
            }
        }
        
        // Long task observer for detecting performance issues
        if ('PerformanceObserver' in window) {
            try {
                const longTaskObserver = new PerformanceObserver((list) => {
                    const entries = list.getEntries();
                    entries.forEach(entry => {
                        if (entry.duration > 50) { // Tasks longer than 50ms
                            console.warn('Long task detected:', entry.duration + 'ms');
                            this.recordPerformanceIssue('long-task', entry.duration);
                        }
                    });
                });
                
                longTaskObserver.observe({ entryTypes: ['longtask'] });
            } catch (error) {
                console.warn('Long Task Observer not supported:', error);
            }
        }
    }
    
    /**
     * Set up system monitoring for battery, network, etc.
     */
    setupSystemMonitoring() {
        // Battery API monitoring
        if ('getBattery' in navigator) {
            navigator.getBattery().then(battery => {
                this.metrics.systemHealth.batteryLevel = battery.level;
                
                battery.addEventListener('levelchange', () => {
                    this.metrics.systemHealth.batteryLevel = battery.level;
                    if (battery.level < 0.2) {
                        this.showWarning('Low battery detected. Performance may be reduced.');
                    }
                });
            }).catch(error => {
                console.warn('Battery API not available:', error);
            });
        }
        
        // Network status monitoring
        if ('connection' in navigator) {
            const connection = navigator.connection;
            this.metrics.systemHealth.networkStatus = connection.effectiveType || 'unknown';
            
            connection.addEventListener('change', () => {
                this.metrics.systemHealth.networkStatus = connection.effectiveType || 'unknown';
            });
        }
        
        // Online/offline status
        window.addEventListener('online', () => {
            this.metrics.systemHealth.networkStatus = 'online';
        });
        
        window.addEventListener('offline', () => {
            this.metrics.systemHealth.networkStatus = 'offline';
        });
        
        // Thermal state monitoring (if available)
        if ('deviceMemory' in navigator) {
            // Use device memory as a proxy for device capability
            const deviceMemory = navigator.deviceMemory;
            if (deviceMemory < 4) {
                this.thresholds.fps.good = 20;
                this.thresholds.fps.warning = 12;
                this.thresholds.inferenceTime.warning = 150;
            }
        }
    }
    
    /**
     * Start performance monitoring
     */
    startMonitoring() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        
        // Start regular monitoring interval
        this.monitoringInterval = setInterval(() => {
            this.updateMetrics();
            this.updateDisplay();
            this.checkPerformanceThresholds();
        }, this.updateInterval);
        
        console.log('Performance monitoring started');
    }
    
    /**
     * Stop performance monitoring
     */
    stopMonitoring() {
        if (!this.isMonitoring) return;
        
        this.isMonitoring = false;
        
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        console.log('Performance monitoring stopped');
    }
    
    /**
     * Update FPS metrics
     * @param {number} fps - Current FPS value
     */
    updateFPS(fps) {
        if (typeof fps !== 'number' || fps < 0) return;
        
        const fpsMetrics = this.metrics.fps;
        fpsMetrics.current = fps;
        
        // Update history
        fpsMetrics.history.push({ value: fps, timestamp: Date.now() });
        if (fpsMetrics.history.length > this.maxHistoryLength) {
            fpsMetrics.history.shift();
        }
        
        // Update statistics
        fpsMetrics.min = Math.min(fpsMetrics.min, fps);
        fpsMetrics.max = Math.max(fpsMetrics.max, fps);
        
        // Calculate average
        if (fpsMetrics.history.length > 0) {
            const sum = fpsMetrics.history.reduce((acc, item) => acc + item.value, 0);
            fpsMetrics.average = sum / fpsMetrics.history.length;
        }
    }
    
    /**
     * Update inference time metrics
     * @param {number} inferenceTime - Inference time in milliseconds
     */
    updateInferenceTime(inferenceTime) {
        if (typeof inferenceTime !== 'number' || inferenceTime < 0) return;
        
        const inferenceMetrics = this.metrics.inferenceTime;
        inferenceMetrics.current = inferenceTime;
        
        // Update history
        inferenceMetrics.history.push({ value: inferenceTime, timestamp: Date.now() });
        if (inferenceMetrics.history.length > this.maxHistoryLength) {
            inferenceMetrics.history.shift();
        }
        
        // Update statistics
        inferenceMetrics.min = Math.min(inferenceMetrics.min, inferenceTime);
        inferenceMetrics.max = Math.max(inferenceMetrics.max, inferenceTime);
        
        // Calculate average
        if (inferenceMetrics.history.length > 0) {
            const sum = inferenceMetrics.history.reduce((acc, item) => acc + item.value, 0);
            inferenceMetrics.average = sum / inferenceMetrics.history.length;
        }
    }
    
    /**
     * Update gesture accuracy metrics
     * @param {number} confidence - Gesture confidence score (0-1)
     */
    updateGestureAccuracy(confidence) {
        if (typeof confidence !== 'number' || confidence < 0 || confidence > 1) return;
        
        const accuracyMetrics = this.metrics.gestureAccuracy;
        accuracyMetrics.totalGestures++;
        accuracyMetrics.confidenceSum += confidence;
        accuracyMetrics.averageConfidence = accuracyMetrics.confidenceSum / accuracyMetrics.totalGestures;
        
        // Count confidence levels
        if (confidence >= this.thresholds.confidence.high) {
            accuracyMetrics.highConfidenceCount++;
        } else if (confidence < this.thresholds.confidence.low) {
            accuracyMetrics.lowConfidenceCount++;
        }
    }
    
    /**
     * Update system health status
     * @param {Object} status - System status object
     */
    updateSystemHealth(status) {
        Object.assign(this.metrics.systemHealth, status);
    }
    
    /**
     * Update memory usage metrics
     */
    updateMemoryMetrics() {
        if (!performance.memory) return;
        
        const memory = performance.memory;
        const memoryMetrics = this.metrics.memoryUsage;
        
        memoryMetrics.used = Math.round(memory.usedJSHeapSize / 1024 / 1024); // MB
        memoryMetrics.total = Math.round(memory.totalJSHeapSize / 1024 / 1024); // MB
        memoryMetrics.limit = Math.round(memory.jsHeapSizeLimit / 1024 / 1024); // MB
        memoryMetrics.percentage = memoryMetrics.used / memoryMetrics.limit;
        
        // Update history
        memoryMetrics.history.push({
            used: memoryMetrics.used,
            percentage: memoryMetrics.percentage,
            timestamp: Date.now()
        });
        
        if (memoryMetrics.history.length > this.maxHistoryLength) {
            memoryMetrics.history.shift();
        }
    }
    
    /**
     * Update all metrics
     */
    updateMetrics() {
        this.updateMemoryMetrics();
    }
    
    /**
     * Update performance display
     */
    updateDisplay() {
        // Update FPS display
        if (this.elements.fpsCounter) {
            const fps = this.metrics.fps.current;
            this.elements.fpsCounter.textContent = `${Math.round(fps)} FPS`;
            
            // Color code based on performance
            const fpsClass = fps >= this.thresholds.fps.good ? 'text-green-600' : 
                           fps >= this.thresholds.fps.warning ? 'text-yellow-600' : 'text-red-600';
            this.elements.fpsCounter.className = `font-medium ${fpsClass}`;
        }
        
        // Update inference time display
        if (this.elements.inferenceTime) {
            const inferenceTime = this.metrics.inferenceTime.current;
            this.elements.inferenceTime.textContent = `${Math.round(inferenceTime)}ms`;
            
            // Color code based on performance
            const timeClass = inferenceTime <= this.thresholds.inferenceTime.good ? 'text-green-600' : 
                            inferenceTime <= this.thresholds.inferenceTime.warning ? 'text-yellow-600' : 'text-red-600';
            this.elements.inferenceTime.className = `font-medium ${timeClass}`;
        }
        
        // Update memory usage display
        if (this.elements.memoryUsage) {
            const memory = this.metrics.memoryUsage;
            this.elements.memoryUsage.textContent = `${memory.used}MB (${Math.round(memory.percentage * 100)}%)`;
            
            // Color code based on usage
            const memoryClass = memory.percentage < this.thresholds.memory.warning ? 'text-green-600' : 
                              memory.percentage < this.thresholds.memory.critical ? 'text-yellow-600' : 'text-red-600';
            this.elements.memoryUsage.className = `font-medium ${memoryClass}`;
        }
        
        // Update detailed metrics if visible
        this.updateDetailedMetricsDisplay();
    }
    
    /**
     * Update detailed metrics display
     */
    updateDetailedMetricsDisplay() {
        if (!this.elements.detailedMetrics || this.elements.detailedMetrics.classList.contains('hidden')) {
            return;
        }
        
        const fps = this.metrics.fps;
        const inference = this.metrics.inferenceTime;
        const memory = this.metrics.memoryUsage;
        const gestures = this.metrics.gestureAccuracy;
        
        // FPS details
        const fpsCurrentDetail = document.getElementById('fpsCurrentDetail');
        const fpsAverageDetail = document.getElementById('fpsAverageDetail');
        const fpsRangeDetail = document.getElementById('fpsRangeDetail');
        
        if (fpsCurrentDetail) fpsCurrentDetail.textContent = `${Math.round(fps.current)} FPS`;
        if (fpsAverageDetail) fpsAverageDetail.textContent = `${Math.round(fps.average)} FPS`;
        if (fpsRangeDetail) fpsRangeDetail.textContent = `${Math.round(fps.min)}/${Math.round(fps.max)}`;
        
        // Inference details
        const inferenceCurrentDetail = document.getElementById('inferenceCurrentDetail');
        const inferenceAverageDetail = document.getElementById('inferenceAverageDetail');
        const inferenceRangeDetail = document.getElementById('inferenceRangeDetail');
        
        if (inferenceCurrentDetail) inferenceCurrentDetail.textContent = `${Math.round(inference.current)}ms`;
        if (inferenceAverageDetail) inferenceAverageDetail.textContent = `${Math.round(inference.average)}ms`;
        if (inferenceRangeDetail) inferenceRangeDetail.textContent = `${Math.round(inference.min)}/${Math.round(inference.max)}ms`;
        
        // Memory details
        const memoryUsedDetail = document.getElementById('memoryUsedDetail');
        const memoryTotalDetail = document.getElementById('memoryTotalDetail');
        const memoryPercentageDetail = document.getElementById('memoryPercentageDetail');
        
        if (memoryUsedDetail) memoryUsedDetail.textContent = `${memory.used}MB`;
        if (memoryTotalDetail) memoryTotalDetail.textContent = `${memory.total}MB`;
        if (memoryPercentageDetail) memoryPercentageDetail.textContent = `${Math.round(memory.percentage * 100)}%`;
        
        // Gesture details
        const gestureCountDetail = document.getElementById('gestureCountDetail');
        const gestureConfidenceDetail = document.getElementById('gestureConfidenceDetail');
        const gestureAccuracyDetail = document.getElementById('gestureAccuracyDetail');
        
        if (gestureCountDetail) gestureCountDetail.textContent = gestures.totalGestures.toString();
        if (gestureConfidenceDetail) gestureConfidenceDetail.textContent = `${Math.round(gestures.averageConfidence * 100)}%`;
        if (gestureAccuracyDetail) gestureAccuracyDetail.textContent = `${gestures.highConfidenceCount}/${gestures.lowConfidenceCount}`;
    }
    
    /**
     * Check performance thresholds and show warnings
     */
    checkPerformanceThresholds() {
        const warnings = [];
        
        // Check FPS
        const fps = this.metrics.fps.current;
        if (fps > 0 && fps < this.thresholds.fps.critical) {
            warnings.push(`Very low frame rate (${Math.round(fps)} FPS). Consider closing other applications.`);
        } else if (fps > 0 && fps < this.thresholds.fps.warning) {
            warnings.push(`Low frame rate (${Math.round(fps)} FPS). Performance may be affected.`);
        }
        
        // Check inference time
        const inferenceTime = this.metrics.inferenceTime.current;
        if (inferenceTime > this.thresholds.inferenceTime.critical) {
            warnings.push(`Very slow inference (${Math.round(inferenceTime)}ms). Consider reducing video quality.`);
        } else if (inferenceTime > this.thresholds.inferenceTime.warning) {
            warnings.push(`Slow inference (${Math.round(inferenceTime)}ms). Performance may be affected.`);
        }
        
        // Check memory usage
        const memoryPercentage = this.metrics.memoryUsage.percentage;
        if (memoryPercentage > this.thresholds.memory.critical) {
            warnings.push(`Critical memory usage (${Math.round(memoryPercentage * 100)}%). Application may become unstable.`);
        } else if (memoryPercentage > this.thresholds.memory.warning) {
            warnings.push(`High memory usage (${Math.round(memoryPercentage * 100)}%). Consider refreshing the page.`);
        }
        
        // Show warnings if any
        if (warnings.length > 0) {
            this.showWarning(warnings[0]); // Show the first warning
        } else {
            this.hideWarning();
        }
    }
    
    /**
     * Show performance warning
     * @param {string} message - Warning message
     */
    showWarning(message) {
        if (!this.elements.performanceWarning) return;
        
        const warningMessage = this.elements.performanceWarning.querySelector('#warningMessage');
        if (warningMessage) {
            warningMessage.textContent = message;
        }
        
        this.elements.performanceWarning.classList.remove('hidden');
        
        // Auto-hide after 10 seconds
        if (this.warningTimeout) {
            clearTimeout(this.warningTimeout);
        }
        
        this.warningTimeout = setTimeout(() => {
            this.hideWarning();
        }, 10000);
        
        console.warn('Performance warning:', message);
    }
    
    /**
     * Hide performance warning
     */
    hideWarning() {
        if (this.elements.performanceWarning) {
            this.elements.performanceWarning.classList.add('hidden');
        }
        
        if (this.warningTimeout) {
            clearTimeout(this.warningTimeout);
            this.warningTimeout = null;
        }
    }
    
    /**
     * Toggle detailed metrics display
     */
    toggleDetailedMetrics() {
        if (!this.elements.detailedMetrics) return;
        
        const isHidden = this.elements.detailedMetrics.classList.contains('hidden');
        const showButton = document.getElementById('showDetailedMetrics');
        const hideButton = document.getElementById('toggleDetailedMetrics');
        
        if (isHidden) {
            this.elements.detailedMetrics.classList.remove('hidden');
            if (showButton) showButton.textContent = 'Hide Detailed Metrics';
            if (hideButton) hideButton.textContent = 'Hide Detailed Metrics';
        } else {
            this.elements.detailedMetrics.classList.add('hidden');
            if (showButton) showButton.textContent = 'Show Detailed Metrics';
            if (hideButton) hideButton.textContent = 'Show Detailed Metrics';
        }
    }
    
    /**
     * Record custom performance metric
     * @param {string} name - Metric name
     * @param {number} value - Metric value
     */
    recordCustomMetric(name, value) {
        console.log(`Custom metric ${name}: ${value}`);
    }
    
    /**
     * Record performance issue
     * @param {string} type - Issue type
     * @param {number} severity - Issue severity
     */
    recordPerformanceIssue(type, severity) {
        console.warn(`Performance issue ${type}: severity ${severity}`);
    }
    
    /**
     * Get performance summary
     * @returns {Object} - Performance summary
     */
    getPerformanceSummary() {
        return {
            fps: {
                current: Math.round(this.metrics.fps.current),
                average: Math.round(this.metrics.fps.average),
                status: this.getFPSStatus()
            },
            inferenceTime: {
                current: Math.round(this.metrics.inferenceTime.current),
                average: Math.round(this.metrics.inferenceTime.average),
                status: this.getInferenceStatus()
            },
            memory: {
                used: this.metrics.memoryUsage.used,
                percentage: Math.round(this.metrics.memoryUsage.percentage * 100),
                status: this.getMemoryStatus()
            },
            gestures: {
                total: this.metrics.gestureAccuracy.totalGestures,
                averageConfidence: Math.round(this.metrics.gestureAccuracy.averageConfidence * 100),
                accuracy: this.getGestureAccuracyStatus()
            },
            systemHealth: { ...this.metrics.systemHealth }
        };
    }
    
    /**
     * Get FPS status
     * @returns {string} - Status string
     */
    getFPSStatus() {
        const fps = this.metrics.fps.current;
        if (fps >= this.thresholds.fps.good) return 'good';
        if (fps >= this.thresholds.fps.warning) return 'warning';
        return 'critical';
    }
    
    /**
     * Get inference time status
     * @returns {string} - Status string
     */
    getInferenceStatus() {
        const time = this.metrics.inferenceTime.current;
        if (time <= this.thresholds.inferenceTime.good) return 'good';
        if (time <= this.thresholds.inferenceTime.warning) return 'warning';
        return 'critical';
    }
    
    /**
     * Get memory usage status
     * @returns {string} - Status string
     */
    getMemoryStatus() {
        const percentage = this.metrics.memoryUsage.percentage;
        if (percentage < this.thresholds.memory.warning) return 'good';
        if (percentage < this.thresholds.memory.critical) return 'warning';
        return 'critical';
    }
    
    /**
     * Get gesture accuracy status
     * @returns {string} - Status string
     */
    getGestureAccuracyStatus() {
        const confidence = this.metrics.gestureAccuracy.averageConfidence;
        if (confidence >= this.thresholds.confidence.high) return 'high';
        if (confidence >= this.thresholds.confidence.medium) return 'medium';
        return 'low';
    }
    
    /**
     * Reset all metrics
     */
    resetMetrics() {
        // Reset FPS metrics
        this.metrics.fps.current = 0;
        this.metrics.fps.average = 0;
        this.metrics.fps.min = Infinity;
        this.metrics.fps.max = 0;
        this.metrics.fps.history = [];
        
        // Reset inference metrics
        this.metrics.inferenceTime.current = 0;
        this.metrics.inferenceTime.average = 0;
        this.metrics.inferenceTime.min = Infinity;
        this.metrics.inferenceTime.max = 0;
        this.metrics.inferenceTime.history = [];
        
        // Reset memory metrics
        this.metrics.memoryUsage.history = [];
        
        // Reset gesture metrics
        this.metrics.gestureAccuracy.totalGestures = 0;
        this.metrics.gestureAccuracy.confidenceSum = 0;
        this.metrics.gestureAccuracy.averageConfidence = 0;
        this.metrics.gestureAccuracy.highConfidenceCount = 0;
        this.metrics.gestureAccuracy.lowConfidenceCount = 0;
        
        console.log('Performance metrics reset');
    }
    
    /**
     * Cleanup resources
     */
    cleanup() {
        this.stopMonitoring();
        
        if (this.warningTimeout) {
            clearTimeout(this.warningTimeout);
        }
        
        console.log('Performance Monitor cleaned up');
    }
}