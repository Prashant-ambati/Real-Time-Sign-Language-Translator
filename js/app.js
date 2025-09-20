/**
 * Sign Language Translator - Main Application
 * Real-time browser-based sign language recognition
 */

class SignLanguageTranslator {
    constructor() {
        this.videoStreamManager = null;
        this.handDetectionEngine = null;
        this.gestureClassifier = null;
        this.outputManager = null;
        this.uiController = null;
        this.offlineManager = null;
        this.accessibilityManager = null;
        this.mobileManager = null;
        this.performanceMonitor = null;
        this.errorHandler = null;
        
        this.isInitialized = false;
        this.isRunning = false;
        this.isProcessingFrame = false;
        
        // Performance tracking
        this.frameCount = 0;
        this.lastFrameTime = 0;
        this.fps = 0;
        
        // Debug mode
        this.debugMode = new URLSearchParams(window.location.search).get('debug') === 'true';
        if (this.debugMode) {
            console.log('Debug mode enabled');
            window.signLanguageApp = this; // Expose for debugging
        }
        
        this.init();
    }
    
    async init() {
        try {
            console.log('Initializing Sign Language Translator...');
            
            // Initialize mobile manager first
            console.log('Initializing mobile manager...');
            try {
                this.mobileManager = new MobileManager();
            } catch (error) {
                console.warn('Mobile manager failed to initialize:', error);
            }
            
            // Initialize accessibility manager
            console.log('Initializing accessibility manager...');
            try {
                this.accessibilityManager = new AccessibilityManager();
            } catch (error) {
                console.warn('Accessibility manager failed to initialize:', error);
            }
            
            // Initialize offline manager
            console.log('Initializing offline manager...');
            try {
                this.offlineManager = new OfflineManager();
            } catch (error) {
                console.warn('Offline manager failed to initialize:', error);
            }
            
            // Initialize performance monitor
            console.log('Initializing performance monitor...');
            try {
                this.performanceMonitor = new PerformanceMonitor();
            } catch (error) {
                console.warn('Performance monitor failed to initialize:', error);
            }
            
            // Initialize error handler
            console.log('Initializing error handler...');
            this.errorHandler = window.errorHandler || null;
            
            // Initialize health monitor
            console.log('Initializing health monitor...');
            this.healthMonitor = window.healthMonitor || null;
            
            // Initialize UI Controller
            console.log('Initializing UI controller...');
            this.uiController = new UIController();
            this.uiController.initialize();
            
            // Initialize other components
            console.log('Initializing video stream manager...');
            this.videoStreamManager = new VideoStreamManager();
            
            console.log('Initializing hand detection engine...');
            try {
                this.handDetectionEngine = new HandDetectionEngine();
            } catch (error) {
                console.warn('Hand detection engine failed to initialize:', error);
                this.handDetectionEngine = { isInitialized: false };
            }
            
            console.log('Initializing gesture classifier...');
            try {
                this.gestureClassifier = new GestureClassifier();
            } catch (error) {
                console.warn('Gesture classifier failed to initialize:', error);
                this.gestureClassifier = { isModelLoaded: false };
            }
            
            console.log('Initializing output manager...');
            this.outputManager = new OutputManager();
            
            // Set up event handlers
            console.log('Setting up event handlers...');
            this.setupEventHandlers();
            
            // Initialize MediaPipe and TensorFlow.js (don't block on this)
            console.log('Initializing models...');
            let modelsLoaded = false;
            try {
                await this.initializeModels();
                modelsLoaded = true;
                console.log('Models loaded successfully');
            } catch (error) {
                console.warn('Models failed to load, continuing without AI features:', error);
                modelsLoaded = false;
            }
            
            this.isInitialized = true;
            this.uiController.updateStatus({
                cameraActive: false,
                modelLoaded: modelsLoaded,
                currentFPS: 0
            });
            
            console.log('Application initialized successfully');
            
            // Add loading complete class for animations
            document.body.classList.add('fade-in');
            
            // Start performance monitoring
            this.startPerformanceMonitoring();
            
            // Update performance monitor with system health
            this.performanceMonitor.updateSystemHealth({
                cameraActive: false,
                modelLoaded: true
            });
            
            // Start health monitoring
            if (this.healthMonitor) {
                this.healthMonitor.startMonitoring();
            }
            
        } catch (error) {
            console.error('Failed to initialize application:', error);
            console.error('Error stack:', error.stack);
            
            // Update UI to show model loading failed but allow camera to work
            if (this.uiController && this.uiController.updateStatus) {
                try {
                    this.uiController.updateStatus({
                        cameraActive: false,
                        modelLoaded: false,
                        currentFPS: 0
                    });
                    
                    this.uiController.showError('Failed to initialize application: ' + error.message);
                } catch (uiError) {
                    console.error('UI Controller also failed:', uiError);
                    // Last resort: show alert
                    alert('Application failed to initialize. Please refresh the page.');
                }
            }
            
            // Mark as partially initialized so camera can still work
            this.isInitialized = true;
        }
    }
    
    async initializeModels() {
        try {
            // Initialize MediaPipe Hands
            console.log('Initializing MediaPipe Hands...');
            if (this.handDetectionEngine && typeof this.handDetectionEngine.initialize === 'function') {
                await this.handDetectionEngine.initialize();
                console.log('MediaPipe Hands initialized successfully');
            } else {
                console.warn('Hand detection engine not available');
            }
            
            // Initialize gesture classifier
            console.log('Loading gesture classifier model...');
            if (this.gestureClassifier && typeof this.gestureClassifier.loadModel === 'function') {
                await this.gestureClassifier.loadModel();
                console.log('Gesture classifier loaded successfully');
            } else {
                console.warn('Gesture classifier not available');
            }
            
        } catch (error) {
            console.error('Model initialization failed:', error);
            // Don't throw error, just log it and continue
            console.warn('Continuing without AI models - basic camera functionality will work');
        }
    }
    
    setupEventHandlers() {
        // Listen for UI events
        document.addEventListener('ui:startCamera', () => this.startCamera());
        document.addEventListener('ui:stopCamera', () => this.stopCamera());
        document.addEventListener('ui:speechToggle', (e) => {
            this.outputManager.setSpeechEnabled(e.detail.enabled);
        });
        document.addEventListener('ui:reset', () => this.resetApplication());
    }
    
    async startCamera() {
        if (!this.isInitialized) {
            this.uiController.showError('Application not initialized yet. Please wait...');
            return;
        }
        
        try {
            console.log('Starting camera...');
            console.log('Video stream manager available:', !!this.videoStreamManager);
            
            if (!this.videoStreamManager) {
                throw new Error('Video stream manager not available');
            }
            
            await this.videoStreamManager.initializeCamera();
            console.log('Camera initialized successfully');
            
            this.videoStreamManager.startVideoStream();
            console.log('Video stream started successfully');
            
            // Start the processing loop
            this.isRunning = true;
            this.processVideoFrame();
            
            // Check if models are loaded (with safe checks)
            const modelLoaded = (this.handDetectionEngine && this.handDetectionEngine.isInitialized) && 
                               (this.gestureClassifier && this.gestureClassifier.isModelLoaded);
            
            // Update UI state
            if (this.uiController) {
                this.uiController.updateStatus({
                    cameraActive: true,
                    modelLoaded: modelLoaded,
                    currentFPS: 0
                });
            }
            
            // Update performance monitor
            if (this.performanceMonitor) {
                this.performanceMonitor.updateSystemHealth({
                    cameraActive: true,
                    modelLoaded: modelLoaded
                });
            }
            
            if (!modelLoaded) {
                console.warn('Camera started but AI models are not available. Basic video will work but gesture recognition is disabled.');
                if (this.uiController) {
                    this.uiController.showError('Camera started but AI models are not available. Basic video will work but gesture recognition is disabled.');
                }
            }
            
        } catch (error) {
            console.error('Failed to start camera:', error);
            
            // Use error handler for recovery
            if (this.errorHandler) {
                await this.errorHandler.handleError(error, this.errorHandler.errorCategories.CAMERA, 'Camera Initialization');
            } else if (this.uiController) {
                this.uiController.showError('Camera access failed: ' + error.message);
            } else {
                alert('Camera access failed: ' + error.message);
            }
        }
    }
    
    stopCamera() {
        this.isRunning = false;
        
        if (this.videoStreamManager) {
            this.videoStreamManager.stopVideoStream();
        }
        
        // Update UI state
        if (this.uiController) {
            this.uiController.updateStatus({
                cameraActive: false,
                modelLoaded: (this.gestureClassifier && this.gestureClassifier.isModelLoaded) || false,
                currentFPS: 0
            });
        }
        
        // Update performance monitor
        if (this.performanceMonitor) {
            this.performanceMonitor.updateSystemHealth({
                cameraActive: false,
                modelLoaded: (this.gestureClassifier && this.gestureClassifier.isModelLoaded) || false
            });
        }
        
        // Clear output
        if (this.outputManager) {
            this.outputManager.clearDisplay();
        }
    }
    
    async processVideoFrame() {
        if (!this.isRunning) return;
        
        try {
            const startTime = performance.now();
            
            // Skip frame processing if previous frame is still processing
            if (this.isProcessingFrame) {
                requestAnimationFrame(() => this.processVideoFrame());
                return;
            }
            
            this.isProcessingFrame = true;
            
            // Get current frame
            const imageData = this.videoStreamManager ? this.videoStreamManager.getCurrentFrame() : null;
            if (!imageData) {
                this.isProcessingFrame = false;
                requestAnimationFrame(() => this.processVideoFrame());
                return;
            }
            
            // Full MediaPipe + ML gesture recognition pipeline
            if (this.handDetectionEngine && this.handDetectionEngine.isInitialized) {
                try {
                    // Detect hands using MediaPipe
                    const handLandmarks = await this.handDetectionEngine.detectHands(imageData);
                    
                    // Process gestures if hands detected
                    if (handLandmarks && handLandmarks.length > 0) {
                        let gestureResult = null;
                        
                        // Try ML classification first, fallback to rule-based
                        if (this.gestureClassifier && this.gestureClassifier.isModelLoaded) {
                            try {
                                gestureResult = await this.gestureClassifier.classifyGestureWithFiltering(handLandmarks[0]);
                            } catch (mlError) {
                                console.warn('ML classification failed, using rule-based:', mlError);
                                if (this.gestureClassifier.ruleBasedClassification) {
                                    gestureResult = this.gestureClassifier.ruleBasedClassification(handLandmarks[0]);
                                }
                            }
                        } else if (this.gestureClassifier && this.gestureClassifier.ruleBasedClassification) {
                            // Use rule-based classification
                            gestureResult = this.gestureClassifier.ruleBasedClassification(handLandmarks[0]);
                        }
                        
                        if (gestureResult && this.outputManager) {
                            this.outputManager.displayText(gestureResult.gesture, gestureResult.confidence);
                            
                            // Update UI with gesture info
                            if (this.uiController) {
                                this.uiController.updateStatus({
                                    ...this.uiController.applicationState,
                                    lastGesture: gestureResult
                                });
                            }
                            
                            // Update performance monitor with gesture accuracy
                            if (this.performanceMonitor) {
                                this.performanceMonitor.updateGestureAccuracy(gestureResult.confidence);
                            }
                        } else if (this.outputManager) {
                            this.outputManager.displayText('Hand Detected', 0.7);
                        }
                    } else if (this.outputManager) {
                        // No hands detected
                        this.outputManager.displayText('No Hand', 0.5);
                    }
                } catch (handDetectionError) {
                    console.warn('Hand detection failed:', handDetectionError.message);
                    if (this.outputManager) {
                        this.outputManager.displayText('Camera Active', 0.3);
                    }
                }
            } else if (this.outputManager) {
                // Hand detection not available
                this.outputManager.displayText('Loading Models...', 0.2);
            }
            
            // Update performance metrics
            const endTime = performance.now();
            const inferenceTime = endTime - startTime;
            this.updatePerformanceMetrics(inferenceTime);
            
            this.isProcessingFrame = false;
            
        } catch (error) {
            console.error('Error processing frame:', error);
            this.isProcessingFrame = false;
            
            // Prevent system error by gracefully handling frame processing errors
            if (this.errorHandler) {
                this.errorHandler.handleError(error, 'PROCESSING', 'Frame Processing');
            }
        }
        
        // Continue processing at proper frame rate
        requestAnimationFrame(() => this.processVideoFrame());
    }
    
    resetApplication() {
        console.log('Resetting application...');
        
        // Stop camera if running
        if (this.isRunning) {
            this.stopCamera();
        }
        
        // Reset all components
        if (this.outputManager) {
            this.outputManager.resetOutputState();
        }
        
        if (this.gestureClassifier) {
            this.gestureClassifier.clearTemporalHistory();
        }
        
        if (this.handDetectionEngine) {
            this.handDetectionEngine.resetSmoothing();
        }
        
        // Reset UI
        this.uiController.setInitialState();
        
        console.log('Application reset complete');
    }
    
    /**
     * Start performance monitoring
     */
    startPerformanceMonitoring() {
        // Monitor overall application performance
        setInterval(() => {
            this.checkApplicationHealth();
        }, 10000); // Check every 10 seconds
        
        // Monitor memory usage
        if (performance.memory) {
            setInterval(() => {
                this.checkMemoryUsage();
            }, 30000); // Check every 30 seconds
        }
    }
    
    /**
     * Check application health
     */
    checkApplicationHealth() {
        const health = {
            timestamp: Date.now(),
            fps: this.fps,
            cameraActive: this.isRunning,
            modelLoaded: this.gestureClassifier?.isModelLoaded || false,
            memoryUsage: performance.memory ? {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
                limit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024)
            } : null
        };
        
        // Log performance warnings
        if (this.isRunning && this.fps < 15) {
            console.warn('Low FPS detected:', this.fps);
        }
        
        if (health.memoryUsage && health.memoryUsage.used > health.memoryUsage.limit * 0.8) {
            console.warn('High memory usage detected:', health.memoryUsage);
        }
        
        // Dispatch health event for monitoring
        const event = new CustomEvent('applicationHealth', { detail: health });
        document.dispatchEvent(event);
    }
    
    /**
     * Check memory usage and cleanup if needed
     */
    checkMemoryUsage() {
        if (!performance.memory) return;
        
        const memoryUsage = performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit;
        
        if (memoryUsage > 0.8) {
            console.log('High memory usage detected, performing cleanup');
            this.performMemoryCleanup();
        }
    }
    
    /**
     * Perform memory cleanup
     */
    performMemoryCleanup() {
        // Clear gesture classifier temporal history
        if (this.gestureClassifier) {
            this.gestureClassifier.clearTemporalHistory();
        }
        
        // Clear hand detection smoothing buffer
        if (this.handDetectionEngine) {
            this.handDetectionEngine.resetSmoothing();
        }
        
        // Clear video stream performance history
        if (this.videoStreamManager) {
            this.videoStreamManager.cleanupMemory();
        }
        
        // Clear output manager history
        if (this.outputManager) {
            this.outputManager.displayHistory = this.outputManager.displayHistory.slice(-5);
        }
        
        console.log('Memory cleanup completed');
    }
    
    /**
     * Get application status for debugging
     * @returns {Object} - Application status
     */
    getApplicationStatus() {
        return {
            isInitialized: this.isInitialized,
            isRunning: this.isRunning,
            fps: this.fps,
            components: {
                videoStreamManager: !!this.videoStreamManager,
                handDetectionEngine: !!this.handDetectionEngine,
                gestureClassifier: !!this.gestureClassifier,
                outputManager: !!this.outputManager,
                uiController: !!this.uiController,
                offlineManager: !!this.offlineManager,
                accessibilityManager: !!this.accessibilityManager,
                mobileManager: !!this.mobileManager
            },
            performance: {
                frameCount: this.frameCount,
                lastFrameTime: this.lastFrameTime,
                memoryUsage: performance.memory ? {
                    used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                    total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024)
                } : null
            }
        };
    }
    
    updatePerformanceMetrics(inferenceTime) {
        // Increment frame counter
        this.frameCount++;
        
        // Calculate FPS
        const currentTime = performance.now();
        if (this.lastFrameTime > 0) {
            const deltaTime = currentTime - this.lastFrameTime;
            this.fps = Math.round(1000 / deltaTime);
        } else {
            this.fps = 30; // Default FPS
        }
        this.lastFrameTime = currentTime;
        
        // Ensure reasonable FPS values
        this.fps = Math.min(Math.max(this.fps, 1), 60);
        
        // Update performance monitor with metrics
        if (this.performanceMonitor) {
            this.performanceMonitor.updateFPS(this.fps);
            this.performanceMonitor.updateInferenceTime(inferenceTime);
        }
        
        // Update UI with performance metrics
        this.uiController.updateStatus({
            ...this.uiController.applicationState,
            currentFPS: this.fps
        });
        
        this.uiController.updatePerformanceMetrics({
            fps: this.fps,
            inferenceTime: Math.round(Math.min(inferenceTime, 100)) // Cap at 100ms for display
        });
    }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new SignLanguageTranslator();
    window.App = window.app; // Alias for compatibility with tests
});