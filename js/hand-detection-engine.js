/**
 * HandDetectionEngine - MediaPipe Hands integration for landmark detection
 */

class HandDetectionEngine {
    constructor() {
        this.hands = null;
        this.isInitialized = false;
        this.isProcessing = false;
        this.pendingResolve = null; // For promise-based detection
        
        // Configuration parameters - optimized for speed
        this.config = {
            maxNumHands: 1, // Reduce to 1 hand for better performance
            modelComplexity: 0, // Use fastest model
            minDetectionConfidence: 0.5, // Lower threshold for faster detection
            minTrackingConfidence: 0.3, // Lower threshold for faster tracking
            staticImageMode: false
        };
        
        // Results storage
        this.lastResults = null;
        this.smoothingBuffer = [];
        this.maxSmoothingFrames = 3;
        
        // Performance tracking
        this.detectionCount = 0;
        this.lastDetectionTime = 0;
    }
    
    /**
     * Initialize MediaPipe Hands model
     * @returns {Promise<void>}
     */
    async initialize() {
        try {
            console.log('Initializing MediaPipe Hands...');
            
            // Check if MediaPipe is available
            console.log('Checking MediaPipe availability...');
            console.log('window.Hands:', typeof window.Hands);
            console.log('Hands:', typeof Hands);
            
            if (typeof Hands === 'undefined' && typeof window.Hands === 'undefined') {
                throw new Error('MediaPipe Hands library not loaded. Please check that the MediaPipe scripts are loaded.');
            }
            
            // Create Hands instance - try both global and window scope
            const HandsConstructor = typeof Hands !== 'undefined' ? Hands : window.Hands;
            
            // Add timeout for initialization
            const initPromise = new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('MediaPipe Hands initialization timeout'));
                }, 10000); // 10 second timeout
                
                try {
                    this.hands = new HandsConstructor({
                        locateFile: (file) => {
                            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
                        }
                    });
                    
                    // Configure the model
                    this.hands.setOptions({
                        maxNumHands: this.config.maxNumHands,
                        modelComplexity: this.config.modelComplexity,
                        minDetectionConfidence: this.config.minDetectionConfidence,
                        minTrackingConfidence: this.config.minTrackingConfidence,
                        staticImageMode: this.config.staticImageMode
                    });
                    
                    // Set up result handler
                    this.hands.onResults((results) => {
                        this.handleResults(results);
                    });
                    
                    clearTimeout(timeout);
                    resolve();
                } catch (error) {
                    clearTimeout(timeout);
                    reject(error);
                }
            });
            
            await initPromise;
            
            this.isInitialized = true;
            console.log('MediaPipe Hands initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize MediaPipe Hands:', error);
            console.error('Error details:', error.stack);
            
            // Don't throw error, just mark as not initialized
            this.isInitialized = false;
            console.warn('Hand detection will not be available, but application can continue');
        }
    }
    
    /**
     * Detect hands in image data with edge case handling
     * @param {ImageData} imageData - Input image data
     * @returns {Promise<Array<HandLandmarks>>}
     */
    async detectHands(imageData) {
        if (!this.isInitialized) {
            console.warn('Hand detection engine not initialized, returning empty results');
            return [];
        }
        
        if (this.isProcessing) {
            // Return last valid results if still processing
            return this.getLastValidResults();
        }
        
        // Validate input data
        if (!imageData || !imageData.data || imageData.width <= 0 || imageData.height <= 0) {
            console.warn('Invalid image data provided to hand detection');
            return this.handleNoHandsDetected();
        }
        
        try {
            this.isProcessing = true;
            const startTime = performance.now();
            
            // Convert ImageData to format expected by MediaPipe
            const canvas = document.createElement('canvas');
            canvas.width = imageData.width;
            canvas.height = imageData.height;
            const ctx = canvas.getContext('2d');
            
            // Handle potential canvas errors
            try {
                ctx.putImageData(imageData, 0, 0);
            } catch (canvasError) {
                console.warn('Canvas error during image processing:', canvasError);
                return this.handleDetectionFailure();
            }
            
            // Send to MediaPipe for processing
            this.lastResults = null; // Clear previous results
            console.log('Sending image to MediaPipe, size:', imageData.width, 'x', imageData.height);
            
            // Use MediaPipe's send method with proper callback handling
            return new Promise((resolve) => {
                const timeout = setTimeout(() => {
                    console.warn('MediaPipe detection timeout');
                    resolve(this.handleDetectionFailure());
                }, 2000); // 2 second timeout
                
                // Store the resolve function to call it from handleResults
                this.pendingResolve = (results) => {
                    clearTimeout(timeout);
                    this.isProcessing = false;
                    
                    // Validate and process results
                    const validatedResults = this.validateResults(results);
                    
                    // Update performance metrics
                    const endTime = performance.now();
                    this.updateDetectionMetrics(endTime - startTime);
                    
                    resolve(validatedResults);
                };
                
                // Send image to MediaPipe
                this.hands.send({ image: canvas });
            });
            
        } catch (error) {
            console.warn('Hand detection error:', error.message);
            return this.handleDetectionFailure();
        } finally {
            this.isProcessing = false;
        }
    }
    
    /**
     * Handle case when no hands are detected
     * @returns {Array}
     */
    handleNoHandsDetected() {
        // Clear visualization
        this.clearVisualization();
        
        // Return empty array but maintain system stability
        return [];
    }
    
    /**
     * Handle detection failures gracefully
     * @returns {Array}
     */
    handleDetectionFailure() {
        console.warn('Hand detection failed, using fallback behavior');
        
        // Try to return last valid results if available
        const lastValid = this.getLastValidResults();
        if (lastValid.length > 0) {
            // Mark results as stale
            return lastValid.map(hand => ({
                ...hand,
                confidence: Math.max(0.1, hand.confidence * 0.5),
                isStale: true,
                timestamp: performance.now()
            }));
        }
        
        return this.handleNoHandsDetected();
    }
    
    /**
     * Validate detection results
     * @param {Array} results - Raw detection results
     * @returns {Array} - Validated results
     */
    validateResults(results) {
        if (!results || !Array.isArray(results)) {
            return this.handleNoHandsDetected();
        }
        
        // Filter out low-confidence or invalid results
        const validResults = results.filter(hand => {
            // Check confidence threshold
            if (hand.confidence < this.config.minDetectionConfidence) {
                return false;
            }
            
            // Check landmark validity
            if (!hand.landmarks || hand.landmarks.length !== 21) {
                return false;
            }
            
            // Check for reasonable landmark positions
            const validLandmarks = hand.landmarks.every(landmark => 
                landmark.x >= 0 && landmark.x <= 1 &&
                landmark.y >= 0 && landmark.y <= 1 &&
                !isNaN(landmark.x) && !isNaN(landmark.y)
            );
            
            if (!validLandmarks) {
                return false;
            }
            
            // Check for partial visibility handling
            return this.validateHandVisibility(hand);
        });
        
        // Handle occlusion and partial visibility
        return validResults.map(hand => this.handlePartialVisibility(hand));
    }
    
    /**
     * Validate hand visibility and handle occlusion
     * @param {Object} hand - Hand data
     * @returns {boolean}
     */
    validateHandVisibility(hand) {
        // Check if key landmarks are visible
        const keyLandmarks = [0, 4, 8, 12, 16, 20]; // Wrist and fingertips
        const visibleKeyLandmarks = keyLandmarks.filter(index => {
            const landmark = hand.landmarks[index];
            return landmark && landmark.x >= 0 && landmark.x <= 1 && 
                   landmark.y >= 0 && landmark.y <= 1;
        });
        
        // Require at least 4 key landmarks to be visible
        return visibleKeyLandmarks.length >= 4;
    }
    
    /**
     * Handle partial hand visibility
     * @param {Object} hand - Hand data
     * @returns {Object} - Processed hand data
     */
    handlePartialVisibility(hand) {
        // Calculate visibility score
        const visibleLandmarks = hand.landmarks.filter(landmark => 
            landmark.x >= 0 && landmark.x <= 1 && 
            landmark.y >= 0 && landmark.y <= 1
        );
        
        const visibilityScore = visibleLandmarks.length / 21;
        
        // Adjust confidence based on visibility
        const adjustedConfidence = hand.confidence * visibilityScore;
        
        // Interpolate missing landmarks if possible
        const interpolatedLandmarks = this.interpolateMissingLandmarks(hand.landmarks);
        
        return {
            ...hand,
            landmarks: interpolatedLandmarks,
            confidence: adjustedConfidence,
            visibilityScore: visibilityScore,
            isPartiallyVisible: visibilityScore < 0.9
        };
    }
    
    /**
     * Interpolate missing or invalid landmarks
     * @param {Array} landmarks - Original landmarks
     * @returns {Array} - Interpolated landmarks
     */
    interpolateMissingLandmarks(landmarks) {
        const interpolated = [...landmarks];
        
        // Simple interpolation for missing landmarks
        for (let i = 0; i < landmarks.length; i++) {
            const landmark = landmarks[i];
            
            // Check if landmark is invalid or out of bounds
            if (!landmark || landmark.x < 0 || landmark.x > 1 || 
                landmark.y < 0 || landmark.y > 1 || 
                isNaN(landmark.x) || isNaN(landmark.y)) {
                
                // Try to interpolate from neighboring landmarks
                const interpolatedLandmark = this.interpolateFromNeighbors(landmarks, i);
                if (interpolatedLandmark) {
                    interpolated[i] = {
                        ...interpolatedLandmark,
                        isInterpolated: true
                    };
                }
            }
        }
        
        return interpolated;
    }
    
    /**
     * Interpolate landmark from neighbors
     * @param {Array} landmarks - All landmarks
     * @param {number} index - Index to interpolate
     * @returns {Object|null} - Interpolated landmark or null
     */
    interpolateFromNeighbors(landmarks, index) {
        // Define neighbor relationships for hand landmarks
        const neighbors = {
            1: [0, 2], 2: [1, 3], 3: [2, 4],  // Thumb
            5: [0, 6], 6: [5, 7], 7: [6, 8],  // Index
            9: [0, 10], 10: [9, 11], 11: [10, 12],  // Middle
            13: [0, 14], 14: [13, 15], 15: [14, 16],  // Ring
            17: [0, 18], 18: [17, 19], 19: [18, 20]   // Pinky
        };
        
        const neighborIndices = neighbors[index];
        if (!neighborIndices) return null;
        
        const validNeighbors = neighborIndices.filter(i => {
            const landmark = landmarks[i];
            return landmark && landmark.x >= 0 && landmark.x <= 1 && 
                   landmark.y >= 0 && landmark.y <= 1;
        });
        
        if (validNeighbors.length === 0) return null;
        
        // Average valid neighbors
        const avgX = validNeighbors.reduce((sum, i) => sum + landmarks[i].x, 0) / validNeighbors.length;
        const avgY = validNeighbors.reduce((sum, i) => sum + landmarks[i].y, 0) / validNeighbors.length;
        const avgZ = validNeighbors.reduce((sum, i) => sum + (landmarks[i].z || 0), 0) / validNeighbors.length;
        
        return { x: avgX, y: avgY, z: avgZ };
    }
    
    /**
     * Get last valid results with fallback
     * @returns {Array}
     */
    getLastValidResults() {
        if (this.lastResults && this.lastResults.length > 0) {
            // Check if results are recent enough (within 500ms)
            const now = performance.now();
            const validResults = this.lastResults.filter(hand => 
                now - hand.timestamp < 500
            );
            
            return validResults;
        }
        
        return [];
    }
    
    /**
     * Clear visualization canvas
     */
    clearVisualization() {
        const canvas = document.getElementById('outputCanvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }
    
    /**
     * Handle MediaPipe results
     * @param {Object} results - MediaPipe results
     */
    handleResults(results) {
        const handLandmarks = [];
        
        if (results.multiHandLandmarks && results.multiHandedness) {
            for (let i = 0; i < results.multiHandLandmarks.length; i++) {
                const landmarks = results.multiHandLandmarks[i];
                const handedness = results.multiHandedness[i];
                
                // Normalize landmarks and extract 3D coordinates
                const normalizedLandmarks = this.normalizeLandmarks(landmarks);
                
                // Convert to our format with enhanced data
                const handData = {
                    landmarks: normalizedLandmarks,
                    handedness: handedness.label, // 'Left' or 'Right'
                    confidence: handedness.score,
                    timestamp: performance.now(),
                    boundingBox: this.calculateBoundingBox(normalizedLandmarks),
                    fingerStates: this.analyzeFingerStates(normalizedLandmarks),
                    palmCenter: this.calculatePalmCenter(normalizedLandmarks)
                };
                
                // Apply smoothing
                const smoothedHand = this.applySmoothingFilter(handData);
                handLandmarks.push(smoothedHand);
            }
        }
        
        this.lastResults = handLandmarks;
        this.detectionCount++;
        
        // Debug logging
        console.log('MediaPipe results received:', handLandmarks.length, 'hands detected');
        
        // Draw landmarks on canvas for visualization
        this.drawLandmarks(results);
        
        // If there's a pending resolve function, call it with the results
        if (this.pendingResolve) {
            this.pendingResolve(handLandmarks);
            this.pendingResolve = null;
        }
    }
    
    /**
     * Normalize landmarks to relative coordinates
     * @param {Array} landmarks - Raw MediaPipe landmarks
     * @returns {Array} - Normalized landmarks with 3D coordinates
     */
    normalizeLandmarks(landmarks) {
        return landmarks.map((landmark, index) => ({
            x: landmark.x,
            y: landmark.y,
            z: landmark.z || 0,
            index: index,
            name: this.getLandmarkName(index)
        }));
    }
    
    /**
     * Get landmark name by index
     * @param {number} index - Landmark index
     * @returns {string} - Landmark name
     */
    getLandmarkName(index) {
        const landmarkNames = [
            'WRIST',
            'THUMB_CMC', 'THUMB_MCP', 'THUMB_IP', 'THUMB_TIP',
            'INDEX_FINGER_MCP', 'INDEX_FINGER_PIP', 'INDEX_FINGER_DIP', 'INDEX_FINGER_TIP',
            'MIDDLE_FINGER_MCP', 'MIDDLE_FINGER_PIP', 'MIDDLE_FINGER_DIP', 'MIDDLE_FINGER_TIP',
            'RING_FINGER_MCP', 'RING_FINGER_PIP', 'RING_FINGER_DIP', 'RING_FINGER_TIP',
            'PINKY_MCP', 'PINKY_PIP', 'PINKY_DIP', 'PINKY_TIP'
        ];
        
        return landmarkNames[index] || `LANDMARK_${index}`;
    }
    
    /**
     * Calculate bounding box for hand landmarks
     * @param {Array} landmarks - Hand landmarks
     * @returns {Object} - Bounding box coordinates
     */
    calculateBoundingBox(landmarks) {
        if (!landmarks || landmarks.length === 0) return null;
        
        let minX = landmarks[0].x, maxX = landmarks[0].x;
        let minY = landmarks[0].y, maxY = landmarks[0].y;
        
        landmarks.forEach(landmark => {
            minX = Math.min(minX, landmark.x);
            maxX = Math.max(maxX, landmark.x);
            minY = Math.min(minY, landmark.y);
            maxY = Math.max(maxY, landmark.y);
        });
        
        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            centerX: (minX + maxX) / 2,
            centerY: (minY + maxY) / 2
        };
    }
    
    /**
     * Analyze finger states (extended/bent)
     * @param {Array} landmarks - Hand landmarks
     * @returns {Object} - Finger states
     */
    analyzeFingerStates(landmarks) {
        if (!landmarks || landmarks.length < 21) return null;
        
        // Finger tip and joint indices
        const fingerIndices = {
            thumb: { tip: 4, joints: [2, 3] },
            index: { tip: 8, joints: [6, 7] },
            middle: { tip: 12, joints: [10, 11] },
            ring: { tip: 16, joints: [14, 15] },
            pinky: { tip: 20, joints: [18, 19] }
        };
        
        const fingerStates = {};
        
        Object.keys(fingerIndices).forEach(finger => {
            const { tip, joints } = fingerIndices[finger];
            const tipY = landmarks[tip].y;
            const jointY = landmarks[joints[1]].y;
            
            // Simple heuristic: finger is extended if tip is above joint
            fingerStates[finger] = {
                extended: tipY < jointY,
                confidence: Math.abs(tipY - jointY)
            };
        });
        
        return fingerStates;
    }
    
    /**
     * Calculate palm center point
     * @param {Array} landmarks - Hand landmarks
     * @returns {Object} - Palm center coordinates
     */
    calculatePalmCenter(landmarks) {
        if (!landmarks || landmarks.length < 21) return null;
        
        // Use wrist and MCP joints to estimate palm center
        const wrist = landmarks[0];
        const indexMcp = landmarks[5];
        const middleMcp = landmarks[9];
        const ringMcp = landmarks[13];
        const pinkyMcp = landmarks[17];
        
        return {
            x: (wrist.x + indexMcp.x + middleMcp.x + ringMcp.x + pinkyMcp.x) / 5,
            y: (wrist.y + indexMcp.y + middleMcp.y + ringMcp.y + pinkyMcp.y) / 5,
            z: (wrist.z + indexMcp.z + middleMcp.z + ringMcp.z + pinkyMcp.z) / 5
        };
    }
    
    /**
     * Draw landmarks on canvas for visualization
     * @param {Object} results - MediaPipe results
     */
    drawLandmarks(results) {
        const canvas = document.getElementById('outputCanvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (results.multiHandLandmarks) {
            results.multiHandLandmarks.forEach((landmarks, handIndex) => {
                const handedness = results.multiHandedness[handIndex];
                const isRightHand = handedness.label === 'Right';
                
                // Draw connections
                this.drawHandConnections(ctx, landmarks, canvas.width, canvas.height, isRightHand);
                
                // Draw landmarks
                this.drawHandLandmarks(ctx, landmarks, canvas.width, canvas.height, isRightHand);
                
                // Draw hand label
                const wrist = landmarks[0];
                ctx.fillStyle = isRightHand ? '#ff6b6b' : '#4ecdc4';
                ctx.font = '16px Arial';
                ctx.fillText(
                    `${handedness.label} (${Math.round(handedness.score * 100)}%)`,
                    wrist.x * canvas.width,
                    wrist.y * canvas.height - 10
                );
            });
        }
    }
    
    /**
     * Draw hand connections
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Array} landmarks - Hand landmarks
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     * @param {boolean} isRightHand - Whether this is a right hand
     */
    drawHandConnections(ctx, landmarks, width, height, isRightHand) {
        const connections = [
            // Palm
            [0, 1], [1, 2], [2, 3], [3, 4],  // Thumb
            [0, 5], [5, 6], [6, 7], [7, 8],  // Index
            [0, 9], [9, 10], [10, 11], [11, 12],  // Middle
            [0, 13], [13, 14], [14, 15], [15, 16],  // Ring
            [0, 17], [17, 18], [18, 19], [19, 20],  // Pinky
            [5, 9], [9, 13], [13, 17]  // Palm connections
        ];
        
        ctx.strokeStyle = isRightHand ? '#ff6b6b' : '#4ecdc4';
        ctx.lineWidth = 2;
        
        connections.forEach(([start, end]) => {
            const startPoint = landmarks[start];
            const endPoint = landmarks[end];
            
            ctx.beginPath();
            ctx.moveTo(startPoint.x * width, startPoint.y * height);
            ctx.lineTo(endPoint.x * width, endPoint.y * height);
            ctx.stroke();
        });
    }
    
    /**
     * Draw hand landmarks
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Array} landmarks - Hand landmarks
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     * @param {boolean} isRightHand - Whether this is a right hand
     */
    drawHandLandmarks(ctx, landmarks, width, height, isRightHand) {
        ctx.fillStyle = isRightHand ? '#ff6b6b' : '#4ecdc4';
        
        landmarks.forEach((landmark, index) => {
            const x = landmark.x * width;
            const y = landmark.y * height;
            
            ctx.beginPath();
            ctx.arc(x, y, index === 0 ? 8 : 4, 0, 2 * Math.PI);
            ctx.fill();
        });
    }
    
    /**
     * Wait for MediaPipe results with timeout
     * @param {number} timeoutMs - Timeout in milliseconds
     * @returns {Promise<Array>}
     */
    waitForResults(timeoutMs = 100) {
        return new Promise((resolve) => {
            const timeout = setTimeout(() => {
                resolve(this.lastResults || []);
            }, timeoutMs);
            
            // Check for results periodically
            const checkResults = () => {
                if (this.lastResults !== null) {
                    clearTimeout(timeout);
                    const results = this.lastResults;
                    this.lastResults = null;
                    resolve(results);
                } else {
                    setTimeout(checkResults, 5);
                }
            };
            
            checkResults();
        });
    }
    
    /**
     * Apply smoothing filter to reduce jittering
     * @param {Object} handData - Current hand data
     * @returns {Object} - Smoothed hand data
     */
    applySmoothingFilter(handData) {
        // Add to smoothing buffer
        this.smoothingBuffer.push(handData);
        
        // Keep buffer size manageable
        if (this.smoothingBuffer.length > this.maxSmoothingFrames) {
            this.smoothingBuffer.shift();
        }
        
        // If we don't have enough frames for smoothing, return original
        if (this.smoothingBuffer.length < 2) {
            return handData;
        }
        
        // Apply exponential moving average to landmarks
        const smoothedLandmarks = handData.landmarks.map((landmark, index) => {
            let smoothedX = landmark.x;
            let smoothedY = landmark.y;
            let smoothedZ = landmark.z;
            
            // Average with previous frames
            for (let i = this.smoothingBuffer.length - 2; i >= 0; i--) {
                const prevFrame = this.smoothingBuffer[i];
                if (prevFrame.landmarks[index]) {
                    const weight = 0.3 * Math.pow(0.7, this.smoothingBuffer.length - 1 - i);
                    smoothedX = smoothedX * (1 - weight) + prevFrame.landmarks[index].x * weight;
                    smoothedY = smoothedY * (1 - weight) + prevFrame.landmarks[index].y * weight;
                    smoothedZ = smoothedZ * (1 - weight) + prevFrame.landmarks[index].z * weight;
                }
            }
            
            return {
                x: smoothedX,
                y: smoothedY,
                z: smoothedZ
            };
        });
        
        return {
            ...handData,
            landmarks: smoothedLandmarks
        };
    }
    
    /**
     * Get last detection results
     * @returns {Array}
     */
    getLastResults() {
        return this.lastResults || [];
    }
    
    /**
     * Update detection performance metrics
     * @param {number} detectionTime - Time taken for detection
     */
    updateDetectionMetrics(detectionTime) {
        this.lastDetectionTime = detectionTime;
    }
    
    /**
     * Get detection performance metrics
     * @returns {Object}
     */
    getPerformanceMetrics() {
        return {
            detectionCount: this.detectionCount,
            lastDetectionTime: Math.round(this.lastDetectionTime),
            isProcessing: this.isProcessing,
            smoothingBufferSize: this.smoothingBuffer.length
        };
    }
    
    /**
     * Update configuration parameters
     * @param {Object} newConfig - New configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        
        if (this.hands && this.isInitialized) {
            this.hands.setOptions({
                maxNumHands: this.config.maxNumHands,
                modelComplexity: this.config.modelComplexity,
                minDetectionConfidence: this.config.minDetectionConfidence,
                minTrackingConfidence: this.config.minTrackingConfidence,
                staticImageMode: this.config.staticImageMode
            });
            
            console.log('Hand detection config updated:', this.config);
        }
    }
    
    /**
     * Check if engine is initialized
     * @returns {boolean}
     */
    isReady() {
        return this.isInitialized && !this.isProcessing;
    }
    
    /**
     * Reset smoothing buffer
     */
    resetSmoothing() {
        this.smoothingBuffer = [];
    }
    
    /**
     * Cleanup resources
     */
    cleanup() {
        if (this.hands) {
            this.hands.close();
            this.hands = null;
        }
        
        this.isInitialized = false;
        this.isProcessing = false;
        this.smoothingBuffer = [];
        this.lastResults = null;
        
        console.log('Hand detection engine cleaned up');
    }
}