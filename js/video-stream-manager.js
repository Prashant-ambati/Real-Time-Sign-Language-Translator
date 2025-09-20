/**
 * VideoStreamManager - Handles webcam access and video stream management
 */

class VideoStreamManager {
    constructor() {
        this.videoElement = document.getElementById('videoElement');
        this.canvas = document.getElementById('outputCanvas');
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        
        this.mediaStream = null;
        this.isStreaming = false;
        
        // Frame extraction canvas (hidden)
        this.frameCanvas = document.createElement('canvas');
        this.frameCtx = this.frameCanvas.getContext('2d');
        
        this.frameCallbacks = [];
        
        // Performance monitoring
        this.frameCount = 0;
        this.lastFpsTime = 0;
        this.currentFps = 0;
        this.targetFps = 30;
        this.frameInterval = 1000 / this.targetFps;
        this.lastFrameTime = 0;
        
        // Adaptive frame rate
        this.performanceHistory = [];
        this.maxHistoryLength = 30;
        this.adaptiveMode = true;
        
        // Frame skipping for performance
        this.frameSkippingEnabled = false;
        this.frameSkipCounter = 0;
        this.frameSkipInterval = 1;
        
        // Memory cleanup
        this.memoryCleanupInterval = null;
    }
    
    /**
     * Initialize camera access using getUserMedia API
     * @returns {Promise<MediaStream>}
     */
    async initializeCamera() {
        try {
            console.log('Initializing camera...');
            
            // Check if getUserMedia is supported
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Camera access not supported in this browser');
            }
            
            console.log('getUserMedia is supported');
            
            // Check available devices first
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices.filter(device => device.kind === 'videoinput');
                console.log(`Found ${videoDevices.length} video devices:`, videoDevices.map(d => d.label || 'Unknown device'));
                
                if (videoDevices.length === 0) {
                    throw new Error('No camera devices found');
                }
            } catch (enumError) {
                console.warn('Could not enumerate devices:', enumError);
            }
            
            // Request camera access with optimal settings
            const constraints = {
                video: {
                    width: { ideal: 640, max: 1280 },
                    height: { ideal: 480, max: 720 },
                    frameRate: { ideal: 30, max: 60 },
                    facingMode: 'user' // Front-facing camera preferred
                },
                audio: false
            };
            
            console.log('Requesting camera access with constraints:', constraints);
            
            try {
                this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
                console.log('Camera access granted, stream obtained');
            } catch (constraintError) {
                console.warn('Failed with ideal constraints, trying basic constraints:', constraintError);
                
                // Try with basic constraints
                const basicConstraints = {
                    video: true,
                    audio: false
                };
                
                this.mediaStream = await navigator.mediaDevices.getUserMedia(basicConstraints);
                console.log('Camera access granted with basic constraints');
            }
            
            // Check video element exists
            if (!this.videoElement) {
                throw new Error('Video element not found in DOM');
            }
            
            // Set up video element
            this.videoElement.srcObject = this.mediaStream;
            this.videoElement.muted = true;
            this.videoElement.playsInline = true;
            console.log('Video stream assigned to video element');
            
            // Wait for video metadata to load
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Video metadata loading timeout'));
                }, 10000); // 10 second timeout
                
                this.videoElement.onloadedmetadata = () => {
                    clearTimeout(timeout);
                    console.log('Video metadata loaded:', this.videoElement.videoWidth, 'x', this.videoElement.videoHeight);
                    resolve();
                };
                this.videoElement.onerror = (error) => {
                    clearTimeout(timeout);
                    reject(new Error('Failed to load video: ' + error.message));
                };
            });
            
            // Set up canvas dimensions to match video
            this.setupCanvas();
            
            console.log('Camera initialized successfully');
            return this.mediaStream;
            
        } catch (error) {
            console.error('Camera initialization failed:', error);
            
            // Provide user-friendly error messages
            if (error.name === 'NotAllowedError') {
                throw new Error('Camera permission denied. Please allow camera access and try again.');
            } else if (error.name === 'NotFoundError') {
                throw new Error('No camera found. Please connect a camera and try again.');
            } else if (error.name === 'NotReadableError') {
                throw new Error('Camera is already in use by another application.');
            } else if (error.name === 'OverconstrainedError') {
                throw new Error('Camera constraints not supported. Trying with basic settings...');
            } else {
                throw new Error('Failed to access camera: ' + error.message);
            }
        }
    }
    
    /**
     * Start video stream playback
     */
    startVideoStream() {
        if (!this.mediaStream) {
            throw new Error('Camera not initialized. Call initializeCamera() first.');
        }
        
        try {
            // Play video
            const playPromise = this.videoElement.play();
            
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    console.log('Video playback started successfully');
                }).catch(error => {
                    console.error('Video play failed:', error);
                });
            }
            
            this.isStreaming = true;
            
            // Hide camera overlay
            const overlay = document.getElementById('cameraOverlay');
            if (overlay) {
                overlay.style.display = 'none';
            }
            
            // Setup canvas after video starts
            setTimeout(() => {
                this.setupCanvas();
            }, 100);
            
            // Start frame processing
            this.processFrames();
            
            console.log('Video stream started');
            
        } catch (error) {
            throw new Error('Failed to start video stream: ' + error.message);
        }
    }
    
    /**
     * Stop video stream and release camera
     */
    stopVideoStream() {
        try {
            this.isStreaming = false;
            
            if (this.videoElement) {
                this.videoElement.pause();
                this.videoElement.srcObject = null;
            }
            
            if (this.mediaStream) {
                this.mediaStream.getTracks().forEach(track => {
                    track.stop();
                });
                this.mediaStream = null;
            }
            
            // Show camera overlay
            const overlay = document.getElementById('cameraOverlay');
            if (overlay) {
                overlay.style.display = 'flex';
            }
            
            // Clear canvas
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.frameCtx.clearRect(0, 0, this.frameCanvas.width, this.frameCanvas.height);
            
            console.log('Video stream stopped');
            
        } catch (error) {
            console.error('Error stopping video stream:', error);
        }
    }
    
    /**
     * Get current frame as ImageData
     * @returns {ImageData|null}
     */
    getCurrentFrame() {
        if (!this.isStreaming || this.videoElement.readyState !== 4) {
            return null;
        }
        
        try {
            // Ensure frame canvas has valid dimensions
            if (this.frameCanvas.width === 0 || this.frameCanvas.height === 0) {
                this.frameCanvas.width = this.videoElement.videoWidth || 640;
                this.frameCanvas.height = this.videoElement.videoHeight || 480;
            }
            
            // Use smaller resolution for processing to improve speed
            const processWidth = Math.min(this.frameCanvas.width, 320);
            const processHeight = Math.min(this.frameCanvas.height, 240);
            
            // Draw current video frame to hidden canvas at reduced size
            this.frameCtx.drawImage(
                this.videoElement, 
                0, 0, 
                processWidth, 
                processHeight
            );
            
            // Extract ImageData at reduced resolution
            return this.frameCtx.getImageData(
                0, 0, 
                processWidth, 
                processHeight
            );
            
        } catch (error) {
            console.error('Error extracting frame:', error);
            return null;
        }
    }
    
    /**
     * Register callback for frame ready events
     * @param {Function} callback
     */
    onFrameReady(callback) {
        if (typeof callback === 'function') {
            this.frameCallbacks.push(callback);
        }
    }
    
    /**
     * Set up canvas dimensions to match video
     */
    setupCanvas() {
        const videoWidth = this.videoElement.videoWidth;
        const videoHeight = this.videoElement.videoHeight;
        
        if (videoWidth && videoHeight && this.canvas) {
            // Set display canvas size
            this.canvas.width = videoWidth;
            this.canvas.height = videoHeight;
            
            // Set frame extraction canvas size
            this.frameCanvas.width = videoWidth;
            this.frameCanvas.height = videoHeight;
            
            console.log(`Canvas setup: ${videoWidth}x${videoHeight}`);
        } else {
            console.warn('Canvas setup failed - video dimensions or canvas not available');
        }
    }
    
    /**
     * Process video frames with adaptive frame rate and optimization
     */
    processFrames() {
        if (!this.isStreaming) return;
        
        const currentTime = performance.now();
        
        // Check if enough time has passed for next frame
        if (currentTime - this.lastFrameTime >= this.frameInterval) {
            
            // Check if we should skip this frame for performance
            if (this.shouldSkipFrame()) {
                this.lastFrameTime = currentTime;
                requestAnimationFrame(() => this.processFrames());
                return;
            }
            
            try {
                const frameStartTime = performance.now();
                
                // Get current frame
                const imageData = this.getCurrentFrame();
                
                if (imageData) {
                    // Notify frame callbacks
                    this.frameCallbacks.forEach(callback => {
                        try {
                            callback(imageData);
                        } catch (error) {
                            console.error('Frame callback error:', error);
                        }
                    });
                }
                
                // Update performance metrics
                const frameEndTime = performance.now();
                const processingTime = frameEndTime - frameStartTime;
                this.updatePerformanceMetrics(processingTime);
                
                this.lastFrameTime = currentTime;
                
                // Periodic memory cleanup
                if (this.frameCount % 100 === 0) {
                    this.cleanupMemory();
                }
                
            } catch (error) {
                console.error('Frame processing error:', error);
            }
        }
        
        // Continue processing
        if (this.isStreaming) {
            requestAnimationFrame(() => this.processFrames());
        }
    }
    
    /**
     * Update performance metrics and adapt frame rate if needed
     * @param {number} processingTime - Time taken to process the frame
     */
    updatePerformanceMetrics(processingTime) {
        this.frameCount++;
        
        // Calculate FPS
        const currentTime = performance.now();
        if (currentTime - this.lastFpsTime >= 1000) {
            this.currentFps = Math.round((this.frameCount * 1000) / (currentTime - this.lastFpsTime));
            this.frameCount = 0;
            this.lastFpsTime = currentTime;
        }
        
        // Track performance history for adaptive frame rate
        if (this.adaptiveMode) {
            this.performanceHistory.push(processingTime);
            
            if (this.performanceHistory.length > this.maxHistoryLength) {
                this.performanceHistory.shift();
            }
            
            // Adapt frame rate based on performance
            this.adaptFrameRate();
        }
    }
    
    /**
     * Adapt frame rate based on system performance
     */
    adaptFrameRate() {
        if (this.performanceHistory.length < 10) return;
        
        // Calculate average processing time and variance
        const avgProcessingTime = this.performanceHistory.reduce((a, b) => a + b, 0) / this.performanceHistory.length;
        const variance = this.calculateVariance(this.performanceHistory);
        
        // Get system performance indicators
        const memoryInfo = this.getMemoryInfo();
        const isLowPerformance = avgProcessingTime > 50 || variance > 100;
        const isHighPerformance = avgProcessingTime < 20 && variance < 25;
        
        // Adaptive frame rate logic with hysteresis
        if (isLowPerformance && this.targetFps > 15) {
            // Reduce frame rate more aggressively if performance is very poor
            const reduction = avgProcessingTime > 100 ? 5 : 2;
            this.targetFps = Math.max(15, this.targetFps - reduction);
            this.frameInterval = 1000 / this.targetFps;
            console.log(`Reduced frame rate to ${this.targetFps} FPS (avg: ${avgProcessingTime.toFixed(1)}ms)`);
            
            // Enable frame skipping for very poor performance
            if (avgProcessingTime > 100) {
                this.enableFrameSkipping(true);
            }
        }
        // Increase frame rate if performance is good and stable
        else if (isHighPerformance && this.targetFps < 30 && this.currentFps >= this.targetFps * 0.9) {
            this.targetFps = Math.min(30, this.targetFps + 1);
            this.frameInterval = 1000 / this.targetFps;
            console.log(`Increased frame rate to ${this.targetFps} FPS (avg: ${avgProcessingTime.toFixed(1)}ms)`);
            
            // Disable frame skipping if performance is good
            this.enableFrameSkipping(false);
        }
        
        // Memory-based adjustments
        if (memoryInfo.isLowMemory && this.targetFps > 20) {
            this.targetFps = Math.max(20, this.targetFps - 3);
            this.frameInterval = 1000 / this.targetFps;
            console.log(`Reduced frame rate due to low memory: ${this.targetFps} FPS`);
        }
    }
    
    /**
     * Calculate variance of performance history
     * @param {Array} values - Performance values
     * @returns {number} - Variance
     */
    calculateVariance(values) {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
        return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
    }
    
    /**
     * Get memory information for performance optimization
     * @returns {Object} - Memory info
     */
    getMemoryInfo() {
        const info = {
            isLowMemory: false,
            usedJSHeapSize: 0,
            totalJSHeapSize: 0,
            jsHeapSizeLimit: 0
        };
        
        // Use performance.memory if available (Chrome)
        if (performance.memory) {
            info.usedJSHeapSize = performance.memory.usedJSHeapSize;
            info.totalJSHeapSize = performance.memory.totalJSHeapSize;
            info.jsHeapSizeLimit = performance.memory.jsHeapSizeLimit;
            
            // Consider low memory if using > 80% of available heap
            const memoryUsageRatio = info.usedJSHeapSize / info.jsHeapSizeLimit;
            info.isLowMemory = memoryUsageRatio > 0.8;
        }
        
        return info;
    }
    
    /**
     * Enable or disable frame skipping for performance
     * @param {boolean} enabled - Whether to enable frame skipping
     */
    enableFrameSkipping(enabled) {
        this.frameSkippingEnabled = enabled;
        this.frameSkipCounter = 0;
        this.frameSkipInterval = enabled ? 2 : 1; // Skip every other frame when enabled
        
        console.log(`Frame skipping ${enabled ? 'enabled' : 'disabled'}`);
    }
    
    /**
     * Check if current frame should be skipped
     * @returns {boolean} - Whether to skip this frame
     */
    shouldSkipFrame() {
        if (!this.frameSkippingEnabled) return false;
        
        this.frameSkipCounter++;
        if (this.frameSkipCounter >= this.frameSkipInterval) {
            this.frameSkipCounter = 0;
            return false; // Process this frame
        }
        
        return true; // Skip this frame
    }
    
    /**
     * Cleanup old video frames and intermediate data
     */
    cleanupMemory() {
        // Clear old performance history
        if (this.performanceHistory.length > this.maxHistoryLength * 2) {
            this.performanceHistory = this.performanceHistory.slice(-this.maxHistoryLength);
        }
        
        // Force garbage collection if available (development only)
        if (window.gc && typeof window.gc === 'function') {
            try {
                window.gc();
            } catch (e) {
                // Ignore errors
            }
        }
    }
    
    /**
     * Get performance metrics
     * @returns {Object}
     */
    getPerformanceMetrics() {
        const avgProcessingTime = this.performanceHistory.length > 0 
            ? this.performanceHistory.reduce((a, b) => a + b, 0) / this.performanceHistory.length 
            : 0;
            
        return {
            currentFps: this.currentFps,
            targetFps: this.targetFps,
            avgProcessingTime: Math.round(avgProcessingTime),
            frameCount: this.frameCount,
            adaptiveMode: this.adaptiveMode
        };
    }
    
    /**
     * Set target frame rate
     * @param {number} fps - Target frames per second
     */
    setTargetFps(fps) {
        this.targetFps = Math.max(1, Math.min(60, fps));
        this.frameInterval = 1000 / this.targetFps;
        console.log(`Target FPS set to ${this.targetFps}`);
    }
    
    /**
     * Enable or disable adaptive frame rate
     * @param {boolean} enabled
     */
    setAdaptiveMode(enabled) {
        this.adaptiveMode = enabled;
        if (!enabled) {
            // Reset to default frame rate
            this.targetFps = 30;
            this.frameInterval = 1000 / this.targetFps;
        }
        console.log(`Adaptive frame rate ${enabled ? 'enabled' : 'disabled'}`);
    }
    
    /**
     * Get video stream status
     * @returns {Object}
     */
    getStatus() {
        return {
            isStreaming: this.isStreaming,
            hasMediaStream: !!this.mediaStream,
            videoReady: this.videoElement.readyState === 4,
            videoWidth: this.videoElement.videoWidth,
            videoHeight: this.videoElement.videoHeight
        };
    }
    
    /**
     * Get available camera devices
     * @returns {Promise<Array>}
     */
    static async getAvailableCameras() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            return devices.filter(device => device.kind === 'videoinput');
        } catch (error) {
            console.error('Failed to enumerate cameras:', error);
            return [];
        }
    }
}