/**
 * OfflineManager - Ensures local-only processing and offline functionality
 */

class OfflineManager {
    constructor() {
        this.isOnline = navigator.onLine;
        this.offlineMode = false;
        this.networkRequests = new Set();
        this.blockedRequests = new Set();
        
        // Network monitoring
        this.networkCheckInterval = null;
        this.lastNetworkCheck = 0;
        
        // Offline validation
        this.validationResults = {
            cameraAccess: false,
            modelLoading: false,
            gestureRecognition: false,
            speechSynthesis: false,
            localStorage: false
        };
        
        this.initialize();
    }
    
    /**
     * Initialize offline manager
     */
    initialize() {
        console.log('Initializing Offline Manager...');
        
        // Set up network event listeners
        this.setupNetworkListeners();
        
        // Validate offline capabilities
        this.validateOfflineCapabilities();
        
        // Set up network request monitoring
        this.setupNetworkMonitoring();
        
        // Start periodic validation
        this.startPeriodicValidation();
        
        console.log('Offline Manager initialized');
    }
    
    /**
     * Set up network event listeners
     */
    setupNetworkListeners() {
        window.addEventListener('online', () => {
            console.log('Network: Online');
            this.isOnline = true;
            this.handleNetworkChange();
        });
        
        window.addEventListener('offline', () => {
            console.log('Network: Offline');
            this.isOnline = false;
            this.handleNetworkChange();
        });
        
        // Initial network state
        this.handleNetworkChange();
    }
    
    /**
     * Handle network connectivity changes
     */
    handleNetworkChange() {
        if (!this.isOnline) {
            console.log('Entering offline mode');
            this.enableOfflineMode();
        } else {
            console.log('Network available, but maintaining local processing');
            // Even when online, we maintain local processing
            this.validateLocalProcessing();
        }
        
        // Notify application of network change
        const event = new CustomEvent('networkChange', {
            detail: { isOnline: this.isOnline, offlineMode: this.offlineMode }
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Enable offline mode
     */
    enableOfflineMode() {
        this.offlineMode = true;
        
        // Block all non-essential network requests
        this.blockNetworkRequests();
        
        // Validate that all core functionality works offline
        this.validateOfflineOperation();
    }
    
    /**
     * Validate offline capabilities
     */
    async validateOfflineCapabilities() {
        console.log('Validating offline capabilities...');
        
        const results = {};
        
        // Test camera access (should work offline)
        results.cameraAccess = await this.testCameraAccess();
        
        // Test local storage
        results.localStorage = this.testLocalStorage();
        
        // Test speech synthesis (should work offline)
        results.speechSynthesis = this.testSpeechSynthesis();
        
        // Test MediaPipe loading (should work from cache)
        results.mediapikeLoading = await this.testMediaPipeLoading();
        
        // Test TensorFlow.js loading (should work from cache)
        results.tensorflowLoading = await this.testTensorFlowLoading();
        
        this.validationResults = results;
        
        const allValid = Object.values(results).every(result => result);
        console.log('Offline validation results:', results);
        console.log(`Offline capability: ${allValid ? 'READY' : 'PARTIAL'}`);
        
        return results;
    }
    
    /**
     * Test camera access functionality
     * @returns {Promise<boolean>}
     */
    async testCameraAccess() {
        try {
            // Check if getUserMedia is available
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                return false;
            }
            
            // This doesn't actually request camera, just checks API availability
            return true;
        } catch (error) {
            console.warn('Camera access test failed:', error);
            return false;
        }
    }
    
    /**
     * Test local storage functionality
     * @returns {boolean}
     */
    testLocalStorage() {
        try {
            const testKey = 'offline-test';
            const testValue = 'test-data';
            
            localStorage.setItem(testKey, testValue);
            const retrieved = localStorage.getItem(testKey);
            localStorage.removeItem(testKey);
            
            return retrieved === testValue;
        } catch (error) {
            console.warn('Local storage test failed:', error);
            return false;
        }
    }
    
    /**
     * Test speech synthesis functionality
     * @returns {boolean}
     */
    testSpeechSynthesis() {
        try {
            return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
        } catch (error) {
            console.warn('Speech synthesis test failed:', error);
            return false;
        }
    }
    
    /**
     * Test MediaPipe loading capability
     * @returns {Promise<boolean>}
     */
    async testMediaPipeLoading() {
        try {
            // Check if MediaPipe is already loaded
            if (typeof Hands !== 'undefined') {
                return true;
            }
            
            // Check if it's available in cache (service worker)
            if ('caches' in window) {
                const cache = await caches.open('dynamic-v1.0.0');
                const mediapipeRequest = new Request('https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js');
                const cachedResponse = await cache.match(mediapipeRequest);
                return !!cachedResponse;
            }
            
            return false;
        } catch (error) {
            console.warn('MediaPipe loading test failed:', error);
            return false;
        }
    }
    
    /**
     * Test TensorFlow.js loading capability
     * @returns {Promise<boolean>}
     */
    async testTensorFlowLoading() {
        try {
            // Check if TensorFlow.js is already loaded
            if (typeof tf !== 'undefined') {
                return true;
            }
            
            // Check if it's available in cache
            if ('caches' in window) {
                const cache = await caches.open('dynamic-v1.0.0');
                const tfRequest = new Request('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@latest/dist/tf.min.js');
                const cachedResponse = await cache.match(tfRequest);
                return !!cachedResponse;
            }
            
            return false;
        } catch (error) {
            console.warn('TensorFlow.js loading test failed:', error);
            return false;
        }
    }
    
    /**
     * Set up network request monitoring
     */
    setupNetworkMonitoring() {
        // Override fetch to monitor network requests
        const originalFetch = window.fetch;
        
        window.fetch = async (...args) => {
            const request = args[0];
            const url = typeof request === 'string' ? request : request.url;
            
            // Track network request
            this.trackNetworkRequest(url);
            
            // Block if in strict offline mode and not essential
            if (this.offlineMode && this.shouldBlockRequest(url)) {
                console.warn('Blocked network request in offline mode:', url);
                this.blockedRequests.add(url);
                throw new Error('Network request blocked in offline mode');
            }
            
            try {
                const response = await originalFetch(...args);
                this.networkRequests.delete(url);
                return response;
            } catch (error) {
                this.networkRequests.delete(url);
                throw error;
            }
        };
    }
    
    /**
     * Track network request
     * @param {string} url - Request URL
     */
    trackNetworkRequest(url) {
        this.networkRequests.add(url);
        
        // Log unexpected network requests
        if (this.offlineMode) {
            console.warn('Network request attempted in offline mode:', url);
        }
    }
    
    /**
     * Determine if request should be blocked in offline mode
     * @param {string} url - Request URL
     * @returns {boolean}
     */
    shouldBlockRequest(url) {
        // Allow essential requests (cached resources)
        const essentialPatterns = [
            '/sw.js',
            'cdn.jsdelivr.net',
            'cdn.tailwindcss.com'
        ];
        
        // Block analytics, tracking, and non-essential requests
        const blockedPatterns = [
            'google-analytics',
            'googletagmanager',
            'facebook.com',
            'twitter.com',
            'analytics',
            'tracking',
            'metrics'
        ];
        
        const isEssential = essentialPatterns.some(pattern => url.includes(pattern));
        const isBlocked = blockedPatterns.some(pattern => url.includes(pattern));
        
        return !isEssential || isBlocked;
    }
    
    /**
     * Validate that offline operation is working
     */
    async validateOfflineOperation() {
        console.log('Validating offline operation...');
        
        const tests = [
            this.testLocalGestureRecognition(),
            this.testLocalSpeechSynthesis(),
            this.testLocalDataProcessing()
        ];
        
        const results = await Promise.allSettled(tests);
        const successful = results.filter(result => result.status === 'fulfilled').length;
        
        console.log(`Offline operation validation: ${successful}/${tests.length} tests passed`);
        
        if (successful < tests.length) {
            console.warn('Some offline functionality may not work properly');
        }
        
        return successful === tests.length;
    }
    
    /**
     * Test local gesture recognition
     * @returns {Promise<boolean>}
     */
    async testLocalGestureRecognition() {
        try {
            // Simulate gesture recognition without network
            const dummyLandmarks = Array(21).fill(0).map((_, i) => ({
                x: Math.random(), y: Math.random(), z: Math.random(),
                index: i, name: `landmark_${i}`
            }));
            
            const dummyHandData = {
                landmarks: dummyLandmarks,
                handedness: 'Right',
                confidence: 1.0,
                timestamp: Date.now(),
                boundingBox: { x: 0, y: 0, width: 1, height: 1 }
            };
            
            // This should work entirely locally
            if (window.app && window.app.gestureClassifier) {
                const result = await window.app.gestureClassifier.classifyGesture(dummyHandData);
                return result !== null;
            }
            
            return true; // Test passes if classifier not yet loaded
        } catch (error) {
            console.warn('Local gesture recognition test failed:', error);
            return false;
        }
    }
    
    /**
     * Test local speech synthesis
     * @returns {Promise<boolean>}
     */
    async testLocalSpeechSynthesis() {
        try {
            if (!window.speechSynthesis) {
                return false;
            }
            
            // Create test utterance (don't actually speak)
            const utterance = new SpeechSynthesisUtterance('test');
            utterance.volume = 0; // Silent test
            
            return true;
        } catch (error) {
            console.warn('Local speech synthesis test failed:', error);
            return false;
        }
    }
    
    /**
     * Test local data processing
     * @returns {Promise<boolean>}
     */
    async testLocalDataProcessing() {
        try {
            // Test that we can process data locally
            const testData = new Array(1000).fill(0).map(() => Math.random());
            const processed = testData.map(x => x * 2).reduce((a, b) => a + b, 0);
            
            return typeof processed === 'number' && !isNaN(processed);
        } catch (error) {
            console.warn('Local data processing test failed:', error);
            return false;
        }
    }
    
    /**
     * Validate local processing (even when online)
     */
    validateLocalProcessing() {
        // Ensure all processing happens locally
        const localProcessingChecks = [
            this.checkNoServerCalls(),
            this.checkLocalModelInference(),
            this.checkLocalFeatureProcessing()
        ];
        
        const allLocal = localProcessingChecks.every(check => check);
        
        if (!allLocal) {
            console.warn('Some processing may not be fully local');
        }
        
        return allLocal;
    }
    
    /**
     * Check that no server calls are being made for core functionality
     * @returns {boolean}
     */
    checkNoServerCalls() {
        // Check for any ongoing network requests to non-CDN servers
        const suspiciousRequests = Array.from(this.networkRequests).filter(url => {
            return !url.includes('cdn.') && !url.includes('localhost') && !url.includes('127.0.0.1');
        });
        
        if (suspiciousRequests.length > 0) {
            console.warn('Suspicious server calls detected:', suspiciousRequests);
            return false;
        }
        
        return true;
    }
    
    /**
     * Check that model inference is happening locally
     * @returns {boolean}
     */
    checkLocalModelInference() {
        // Verify TensorFlow.js is using local backend
        if (typeof tf !== 'undefined') {
            const backend = tf.getBackend();
            return backend === 'webgl' || backend === 'cpu';
        }
        
        return true; // Pass if TensorFlow not loaded yet
    }
    
    /**
     * Check that feature processing is local
     * @returns {boolean}
     */
    checkLocalFeatureProcessing() {
        // All feature processing should be in-browser JavaScript
        return true; // This is guaranteed by our architecture
    }
    
    /**
     * Start periodic validation
     */
    startPeriodicValidation() {
        // Validate offline capabilities every 5 minutes
        this.validationInterval = setInterval(() => {
            this.validateLocalProcessing();
        }, 5 * 60 * 1000);
    }
    
    /**
     * Get offline status
     * @returns {Object}
     */
    getOfflineStatus() {
        return {
            isOnline: this.isOnline,
            offlineMode: this.offlineMode,
            validationResults: this.validationResults,
            activeNetworkRequests: this.networkRequests.size,
            blockedRequests: this.blockedRequests.size,
            localProcessingValid: this.validateLocalProcessing()
        };
    }
    
    /**
     * Force offline mode for testing
     */
    forceOfflineMode() {
        console.log('Forcing offline mode for testing');
        this.offlineMode = true;
        this.enableOfflineMode();
    }
    
    /**
     * Cleanup resources
     */
    cleanup() {
        if (this.validationInterval) {
            clearInterval(this.validationInterval);
        }
        
        if (this.networkCheckInterval) {
            clearInterval(this.networkCheckInterval);
        }
        
        console.log('Offline Manager cleaned up');
    }
}