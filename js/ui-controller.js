/**
 * UIController - Manages user interface and application state
 */

class UIController {
    constructor() {
        // UI Elements
        this.elements = {
            startButton: document.getElementById('startButton'),
            stopButton: document.getElementById('stopButton'),
            speechToggle: document.getElementById('speechToggle'),
            cameraStatus: document.getElementById('cameraStatus'),
            modelStatus: document.getElementById('modelStatus'),
            cameraStatusIndicator: document.getElementById('cameraStatusIndicator'),
            modelStatusIndicator: document.getElementById('modelStatusIndicator'),
            cameraOverlay: document.getElementById('cameraOverlay'),
            fpsCounter: document.getElementById('fpsCounter'),
            inferenceTime: document.getElementById('inferenceTime'),
            memoryUsage: document.getElementById('memoryUsage'),
            validateModel: document.getElementById('validateModel'),
            errorContainer: document.getElementById('errorContainer'),
            errorMessage: document.getElementById('errorMessage'),
            closeError: document.getElementById('closeError'),
            gestureText: document.getElementById('gestureText'),
            confidenceScore: document.getElementById('confidenceScore'),
            confidenceBar: document.getElementById('confidenceBar')
        };
        
        // Application state
        this.applicationState = {
            cameraActive: false,
            modelLoaded: false,
            currentFPS: 0,
            lastGesture: null,
            isInitializing: false,
            hasError: false
        };
        
        // UI state
        this.uiState = {
            darkMode: false,
            compactMode: false,
            showAdvancedControls: false,
            lastInteraction: Date.now()
        };
        
        // Performance tracking
        this.performanceMetrics = {
            frameCount: 0,
            averageFPS: 0,
            averageInferenceTime: 0,
            gestureCount: 0
        };
        
        // Event handlers
        this.eventHandlers = new Map();
        
        // Auto-hide timer
        this.autoHideTimer = null;
        this.autoHideDelay = 10000; // 10 seconds
    }
    
    /**
     * Initialize UI controller and set up event handlers
     */
    initialize() {
        console.log('Initializing UI Controller...');
        
        // Validate required elements
        this.validateElements();
        
        // Set up event handlers
        this.setupEventHandlers();
        
        // Initialize responsive design
        this.setupResponsiveDesign();
        
        // Set up keyboard navigation
        this.setupKeyboardNavigation();
        
        // Initialize accessibility features
        this.setupAccessibilityFeatures();
        
        // Set initial UI state
        this.setInitialState();
        
        // Start UI update loop
        this.startUIUpdateLoop();
        
        console.log('UI Controller initialized');
    }
    
    /**
     * Validate that required UI elements exist
     */
    validateElements() {
        const missingElements = [];
        
        Object.entries(this.elements).forEach(([key, element]) => {
            if (!element) {
                missingElements.push(key);
            }
        });
        
        if (missingElements.length > 0) {
            console.warn('Missing UI elements:', missingElements);
        }
    }
    
    /**
     * Set up all event handlers
     */
    setupEventHandlers() {
        // Camera control buttons
        if (this.elements.startButton) {
            this.addEventHandler(this.elements.startButton, 'click', () => {
                this.handleStartCamera();
            });
        }
        
        if (this.elements.stopButton) {
            this.addEventHandler(this.elements.stopButton, 'click', () => {
                this.handleStopCamera();
            });
        }
        
        // Speech toggle
        if (this.elements.speechToggle) {
            this.addEventHandler(this.elements.speechToggle, 'change', (e) => {
                this.handleSpeechToggle(e.target.checked);
            });
        }
        
        // Error handling
        if (this.elements.closeError) {
            this.addEventHandler(this.elements.closeError, 'click', () => {
                this.hideError();
            });
        }
        
        // Window events
        this.addEventHandler(window, 'resize', () => {
            this.handleWindowResize();
        });
        
        this.addEventHandler(window, 'beforeunload', () => {
            this.handleWindowUnload();
        });
        
        // User interaction tracking
        this.addEventHandler(document, 'mousemove', () => {
            this.trackUserInteraction();
        });
        
        this.addEventHandler(document, 'keydown', (e) => {
            this.trackUserInteraction();
            this.handleKeyDown(e);
        });
        
        // Touch events for mobile
        this.addEventHandler(document, 'touchstart', () => {
            this.trackUserInteraction();
        });
        
        // Model validation button
        if (this.elements.validateModel) {
            this.addEventHandler(this.elements.validateModel, 'click', () => {
                this.handleModelValidation();
            });
        }
    }
    
    /**
     * Add event handler and track it for cleanup
     * @param {Element} element - Element to add handler to
     * @param {string} event - Event type
     * @param {Function} handler - Event handler function
     */
    addEventHandler(element, event, handler) {
        element.addEventListener(event, handler);
        
        // Store for cleanup
        if (!this.eventHandlers.has(element)) {
            this.eventHandlers.set(element, []);
        }
        this.eventHandlers.get(element).push({ event, handler });
    }
    
    /**
     * Handle start camera button click
     */
    handleStartCamera() {
        this.trackUserInteraction();
        
        // Dispatch custom event for main app to handle
        const event = new CustomEvent('ui:startCamera');
        document.dispatchEvent(event);
        
        // Update UI state
        this.applicationState.isInitializing = true;
        this.updateButtonStates();
    }
    
    /**
     * Handle stop camera button click
     */
    handleStopCamera() {
        this.trackUserInteraction();
        
        // Dispatch custom event for main app to handle
        const event = new CustomEvent('ui:stopCamera');
        document.dispatchEvent(event);
        
        // Update UI state
        this.applicationState.cameraActive = false;
        this.updateButtonStates();
    }
    
    /**
     * Handle speech toggle change
     * @param {boolean} enabled - Whether speech is enabled
     */
    handleSpeechToggle(enabled) {
        this.trackUserInteraction();
        
        // Dispatch custom event for main app to handle
        const event = new CustomEvent('ui:speechToggle', { detail: { enabled } });
        document.dispatchEvent(event);
        
        console.log(`Speech ${enabled ? 'enabled' : 'disabled'} via UI`);
    }
    
    /**
     * Update application status display
     * @param {Object} status - Status object
     */
    updateStatus(status) {
        // Update application state
        Object.assign(this.applicationState, status);
        
        // Update camera status
        if (this.elements.cameraStatus) {
            this.elements.cameraStatus.textContent = status.cameraActive ? 'Active' : 'Inactive';
            this.elements.cameraStatus.className = `status-indicator ${
                status.cameraActive ? 'status-active' : 'status-inactive'
            }`;
        }
        
        // Update camera status indicator
        if (this.elements.cameraStatusIndicator) {
            this.elements.cameraStatusIndicator.textContent = status.cameraActive ? 'Camera Active' : 'Camera Inactive';
            this.elements.cameraStatusIndicator.className = `status-indicator ${
                status.cameraActive ? 'status-active' : 'status-inactive'
            }`;
        }
        
        // Update camera overlay
        if (this.elements.cameraOverlay) {
            this.elements.cameraOverlay.style.display = status.cameraActive ? 'none' : 'flex';
        }
        
        // Update model status
        if (this.elements.modelStatus) {
            const statusText = status.modelLoaded ? 'Ready' : 'Loading...';
            this.elements.modelStatus.textContent = statusText;
            this.elements.modelStatus.className = `status-indicator ${
                status.modelLoaded ? 'status-active' : 'status-loading'
            }`;
        }
        
        // Update model status indicator
        if (this.elements.modelStatusIndicator) {
            const statusText = status.modelLoaded ? 'Models Ready' : 'Loading Models';
            this.elements.modelStatusIndicator.textContent = statusText;
            this.elements.modelStatusIndicator.className = `status-indicator ${
                status.modelLoaded ? 'status-active' : 'status-loading'
            }`;
        }
        
        // Update FPS counter
        if (this.elements.fpsCounter && typeof status.currentFPS === 'number') {
            this.elements.fpsCounter.textContent = `${status.currentFPS} FPS`;
            
            // Color code based on performance
            const fpsClass = status.currentFPS >= 25 ? 'metric-good' : 
                           status.currentFPS >= 15 ? 'metric-warning' : 'metric-critical';
            this.elements.fpsCounter.className = `font-bold text-lg ${fpsClass}`;
        }
        
        // Update button states
        this.updateButtonStates();
        
        // Update last gesture info
        if (status.lastGesture) {
            this.applicationState.lastGesture = status.lastGesture;
        }
    }
    
    /**
     * Update button states based on application state
     */
    updateButtonStates() {
        if (this.elements.startButton) {
            // Allow camera to start even if models aren't loaded
            this.elements.startButton.disabled = 
                this.applicationState.cameraActive || 
                this.applicationState.isInitializing;
                
            // Update button text based on state
            if (this.applicationState.isInitializing) {
                this.elements.startButton.innerHTML = `
                    <svg class="w-5 h-5 animate-spin mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                    </svg>
                    <span>Starting...</span>
                `;
            } else if (!this.applicationState.modelLoaded) {
                this.elements.startButton.innerHTML = `
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                    </svg>
                    <span>Start Camera (Basic Mode)</span>
                `;
            } else {
                this.elements.startButton.innerHTML = `
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    <span>Start Camera</span>
                `;
            }
        }
        
        if (this.elements.stopButton) {
            this.elements.stopButton.disabled = !this.applicationState.cameraActive;
        }
    }
    
    /**
     * Show error message to user
     * @param {string} message - Error message to display
     */
    showError(message) {
        if (!this.elements.errorContainer || !this.elements.errorMessage) {
            console.error('Error UI elements not found:', message);
            return;
        }
        
        this.elements.errorMessage.textContent = message;
        this.elements.errorContainer.classList.remove('hidden');
        this.applicationState.hasError = true;
        
        // Auto-hide error after 10 seconds
        setTimeout(() => {
            this.hideError();
        }, 10000);
        
        console.error('UI Error:', message);
    }
    
    /**
     * Hide error message
     */
    hideError() {
        if (this.elements.errorContainer) {
            this.elements.errorContainer.classList.add('hidden');
        }
        this.applicationState.hasError = false;
    }
    
    /**
     * Update performance metrics display
     * @param {Object} metrics - Performance metrics
     */
    updatePerformanceMetrics(metrics) {
        // Update inference time
        if (this.elements.inferenceTime && typeof metrics.inferenceTime === 'number') {
            this.elements.inferenceTime.textContent = `${metrics.inferenceTime}ms`;
            
            // Color code based on performance
            const timeClass = metrics.inferenceTime <= 50 ? 'metric-good' : 
                            metrics.inferenceTime <= 100 ? 'metric-warning' : 'metric-critical';
            this.elements.inferenceTime.className = `font-bold text-lg ${timeClass}`;
        }
        
        // Update memory usage if available
        if (this.elements.memoryUsage && performance.memory) {
            const memoryMB = Math.round(performance.memory.usedJSHeapSize / 1024 / 1024);
            const memoryPercent = Math.round((performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100);
            this.elements.memoryUsage.textContent = `${memoryMB}MB (${memoryPercent}%)`;
            
            // Color code based on usage
            const memoryClass = memoryPercent < 70 ? 'metric-good' : 
                              memoryPercent < 85 ? 'metric-warning' : 'metric-critical';
            this.elements.memoryUsage.className = `font-bold text-lg ${memoryClass}`;
        }
        
        // Store metrics for averaging
        this.performanceMetrics.frameCount++;
        if (metrics.fps) {
            this.performanceMetrics.averageFPS = 
                (this.performanceMetrics.averageFPS + metrics.fps) / 2;
        }
        if (metrics.inferenceTime) {
            this.performanceMetrics.averageInferenceTime = 
                (this.performanceMetrics.averageInferenceTime + metrics.inferenceTime) / 2;
        }
    }
    
    /**
     * Update confidence score visualization
     * @param {number} confidence - Confidence score (0-1)
     * @param {string} gesture - Gesture name
     */
    updateConfidenceVisualization(confidence, gesture) {
        // Update confidence score text
        if (this.elements.confidenceScore) {
            const percentage = Math.round(confidence * 100);
            this.elements.confidenceScore.textContent = `Confidence: ${percentage}%`;
            
            // Color code based on confidence level
            const confidenceClass = confidence >= 0.8 ? 'text-green-600' : 
                                  confidence >= 0.6 ? 'text-yellow-600' : 'text-red-600';
            this.elements.confidenceScore.className = `text-sm ${confidenceClass}`;
        }
        
        // Update confidence bar
        if (this.elements.confidenceBar) {
            const percentage = confidence * 100;
            this.elements.confidenceBar.style.width = `${percentage}%`;
            
            // Color code the bar
            const barClass = confidence >= 0.8 ? 'bg-green-500' : 
                           confidence >= 0.6 ? 'bg-yellow-500' : 'bg-red-500';
            this.elements.confidenceBar.className = `confidence-bar h-2 rounded-full transition-all duration-300 ${barClass}`;
        }
        
        // Update gesture text with confidence styling
        if (this.elements.gestureText) {
            this.elements.gestureText.textContent = gesture;
            
            // Add confidence-based styling
            const textClass = confidence >= 0.8 ? 'text-green-600' : 
                            confidence >= 0.6 ? 'text-blue-600' : 'text-gray-500';
            this.elements.gestureText.className = `gesture-display ${textClass} mb-2`;
        }
        
        // Announce high-confidence gestures for accessibility
        if (confidence >= 0.8) {
            this.announceStatus(`Recognized gesture: ${gesture} with ${Math.round(confidence * 100)}% confidence`);
        }
    }
    
    /**
     * Set up responsive design handlers
     */
    setupResponsiveDesign() {
        // Handle mobile viewport
        const viewport = document.querySelector('meta[name=\"viewport\"]');
        if (!viewport) {
            const meta = document.createElement('meta');
            meta.name = 'viewport';
            meta.content = 'width=device-width, initial-scale=1.0, user-scalable=no';
            document.head.appendChild(meta);
        }
        
        // Add responsive classes based on screen size
        this.updateResponsiveLayout();
    }
    
    /**
     * Update responsive layout based on screen size
     */
    updateResponsiveLayout() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        // Add mobile class for small screens
        if (width < 768) {
            document.body.classList.add('mobile-layout');
            this.uiState.compactMode = true;
        } else {
            document.body.classList.remove('mobile-layout');
            this.uiState.compactMode = false;
        }
        
        // Add portrait class for tall screens
        if (height > width) {
            document.body.classList.add('portrait-layout');
        } else {
            document.body.classList.remove('portrait-layout');
        }
    }
    
    /**
     * Handle window resize
     */
    handleWindowResize() {
        this.updateResponsiveLayout();
        
        // Dispatch resize event for other components
        const event = new CustomEvent('ui:resize', { 
            detail: { 
                width: window.innerWidth, 
                height: window.innerHeight 
            } 
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Set up keyboard navigation
     */
    setupKeyboardNavigation() {
        // Add keyboard shortcuts
        this.keyboardShortcuts = {
            'Space': () => this.toggleCamera(),
            'KeyS': () => this.toggleSpeech(),
            'KeyR': () => this.resetApplication(),
            'Escape': () => this.hideError(),
            'KeyH': () => this.showHelp()
        };
    }
    
    /**
     * Handle keyboard input
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleKeyDown(event) {
        // Check for keyboard shortcuts
        const shortcut = this.keyboardShortcuts[event.code];
        if (shortcut && !event.ctrlKey && !event.altKey && !event.metaKey) {
            event.preventDefault();
            shortcut();
        }
    }
    
    /**
     * Toggle camera state via keyboard
     */
    toggleCamera() {
        if (this.applicationState.cameraActive) {
            this.handleStopCamera();
        } else {
            this.handleStartCamera();
        }
    }
    
    /**
     * Toggle speech via keyboard
     */
    toggleSpeech() {
        if (this.elements.speechToggle) {
            this.elements.speechToggle.checked = !this.elements.speechToggle.checked;
            this.handleSpeechToggle(this.elements.speechToggle.checked);
        }
    }
    
    /**
     * Reset application via keyboard
     */
    resetApplication() {
        const event = new CustomEvent('ui:reset');
        document.dispatchEvent(event);
    }
    
    /**
     * Handle model validation
     */
    async handleModelValidation() {
        this.trackUserInteraction();
        
        if (!window.app || !window.app.gestureClassifier) {
            this.showError('Gesture classifier not available for validation');
            return;
        }
        
        const button = this.elements.validateModel;
        const originalText = button.textContent;
        
        try {
            button.disabled = true;
            button.textContent = 'Validating Model...';
            
            // Run model validation
            const report = await window.modelValidator.validateModel(window.app.gestureClassifier);
            
            // Show validation results
            this.showValidationResults(report);
            
        } catch (error) {
            console.error('Model validation failed:', error);
            this.showError('Model validation failed: ' + error.message);
        } finally {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
    
    /**
     * Show validation results in a modal
     */
    showValidationResults(report) {
        // Create modal
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-lg max-w-2xl w-full max-h-96 overflow-y-auto">
                <div class="p-6">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-semibold">Model Validation Results</h3>
                        <button id="closeValidationModal" class="text-gray-500 hover:text-gray-700">×</button>
                    </div>
                    
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4 text-sm">
                            <div class="bg-gray-50 p-3 rounded">
                                <div class="font-medium">Overall Status</div>
                                <div class="text-lg font-bold ${report.status === 'EXCELLENT' ? 'text-green-600' : 
                                    report.status === 'GOOD' ? 'text-blue-600' : 'text-red-600'}">${report.status}</div>
                            </div>
                            <div class="bg-gray-50 p-3 rounded">
                                <div class="font-medium">Success Rate</div>
                                <div class="text-lg font-bold">${report.summary.successRate}%</div>
                            </div>
                            <div class="bg-gray-50 p-3 rounded">
                                <div class="font-medium">Model Accuracy</div>
                                <div class="text-lg font-bold">${report.summary.overallAccuracy}%</div>
                            </div>
                            <div class="bg-gray-50 p-3 rounded">
                                <div class="font-medium">Tests Run</div>
                                <div class="text-lg font-bold">${report.summary.totalTests}</div>
                            </div>
                        </div>
                        
                        ${Object.entries(report.categories).map(([category, data]) => `
                            <div class="border rounded p-3">
                                <div class="font-medium mb-2">${category}</div>
                                <div class="text-sm text-gray-600">
                                    ${data.passed}/${data.total} tests passed
                                    ${data.failed > 0 ? `<span class="text-red-600">(${data.failed} failed)</span>` : ''}
                                </div>
                            </div>
                        `).join('')}
                        
                        ${report.recommendations.length > 0 ? `
                            <div class="border-t pt-4">
                                <h4 class="font-medium mb-2">Recommendations</h4>
                                <ul class="text-sm space-y-1">
                                    ${report.recommendations.map(rec => `<li>• ${rec}</li>`).join('')}
                                </ul>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="mt-6 flex justify-end space-x-2">
                        <button id="downloadValidationReport" class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm">
                            Download Report
                        </button>
                        <button id="closeValidationModal2" class="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded text-sm">
                            Close
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Add event handlers
        const closeModal = () => modal.remove();
        
        modal.querySelector('#closeValidationModal').addEventListener('click', closeModal);
        modal.querySelector('#closeValidationModal2').addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
        
        modal.querySelector('#downloadValidationReport').addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `model-validation-${new Date().toISOString().slice(0, 19)}.json`;
            a.click();
            URL.revokeObjectURL(url);
        });
    }
    
    /**
     * Show help information
     */
    showHelp() {
        const helpText = `
Keyboard Shortcuts:
- Space: Start/Stop Camera
- S: Toggle Speech
- R: Reset Application
- H: Show Help
- Escape: Close Error Messages
        `;
        
        alert(helpText); // Simple help for now
    }
    
    /**
     * Set up accessibility features
     */
    setupAccessibilityFeatures() {
        // Add focus indicators
        const style = document.createElement('style');
        style.textContent = `
            button:focus, input:focus {
                outline: 2px solid #3b82f6;
                outline-offset: 2px;
            }
            
            .mobile-layout .gesture-display {
                font-size: 2rem;
            }
            
            .portrait-layout .container {
                padding: 1rem;
            }
            
            @media (max-width: 640px) {
                .grid-cols-1.lg\\:grid-cols-3 {
                    grid-template-columns: 1fr;
                }
            }
        `;
        document.head.appendChild(style);
        
        // Set up ARIA live regions
        this.setupAriaLiveRegions();
    }
    
    /**
     * Set up ARIA live regions for screen readers
     */
    setupAriaLiveRegions() {
        // Status announcements
        const statusRegion = document.createElement('div');
        statusRegion.id = 'status-announcements';
        statusRegion.setAttribute('aria-live', 'polite');
        statusRegion.setAttribute('aria-atomic', 'true');
        statusRegion.style.position = 'absolute';
        statusRegion.style.left = '-10000px';
        statusRegion.style.width = '1px';
        statusRegion.style.height = '1px';
        statusRegion.style.overflow = 'hidden';
        document.body.appendChild(statusRegion);
        
        this.statusRegion = statusRegion;
    }
    
    /**
     * Announce status change for screen readers
     * @param {string} message - Message to announce
     */
    announceStatus(message) {
        if (this.statusRegion) {
            this.statusRegion.textContent = message;
        }
    }
    
    /**
     * Track user interaction for auto-hide features
     */
    trackUserInteraction() {
        this.uiState.lastInteraction = Date.now();
        
        // Reset auto-hide timer
        if (this.autoHideTimer) {
            clearTimeout(this.autoHideTimer);
        }
        
        // Show UI if hidden
        this.showUI();
        
        // Set new auto-hide timer
        this.autoHideTimer = setTimeout(() => {
            this.autoHideUI();
        }, this.autoHideDelay);
    }
    
    /**
     * Show UI elements
     */
    showUI() {
        document.body.classList.remove('ui-hidden');
    }
    
    /**
     * Auto-hide UI elements for immersive experience
     */
    autoHideUI() {
        // Only hide if camera is active and no errors
        if (this.applicationState.cameraActive && !this.applicationState.hasError) {
            document.body.classList.add('ui-hidden');
        }
    }
    
    /**
     * Set initial UI state
     */
    setInitialState() {
        this.updateStatus({
            cameraActive: false,
            modelLoaded: false,
            currentFPS: 0
        });
        
        this.hideError();
    }
    
    /**
     * Start UI update loop
     */
    startUIUpdateLoop() {
        setInterval(() => {
            this.updateUILoop();
        }, 1000); // Update every second
    }
    
    /**
     * UI update loop for periodic updates
     */
    updateUILoop() {
        // Update performance averages
        if (this.performanceMetrics.frameCount > 0) {
            // Could update average displays here if needed
        }
        
        // Check for stale state
        const timeSinceInteraction = Date.now() - this.uiState.lastInteraction;
        if (timeSinceInteraction > 60000) { // 1 minute
            // Could show idle state here
        }
    }
    
    /**
     * Handle window unload
     */
    handleWindowUnload() {
        // Cleanup event handlers
        this.cleanup();
    }
    
    /**
     * Get current UI state
     * @returns {Object} - Current UI state
     */
    getUIState() {
        return {
            application: { ...this.applicationState },
            ui: { ...this.uiState },
            performance: { ...this.performanceMetrics }
        };
    }
    
    /**
     * Cleanup resources
     */
    cleanup() {
        // Clear timers
        if (this.autoHideTimer) {
            clearTimeout(this.autoHideTimer);
        }
        
        // Remove event handlers
        this.eventHandlers.forEach((handlers, element) => {
            handlers.forEach(({ event, handler }) => {
                element.removeEventListener(event, handler);
            });
        });
        
        this.eventHandlers.clear();
        
        console.log('UI Controller cleaned up');
    }
}