/**
 * FeatureProcessor - Convert hand landmarks to normalized feature vectors
 */

class FeatureProcessor {
    constructor() {
        // Key landmark indices for feature extraction
        this.keyLandmarks = {
            wrist: 0,
            thumb: [1, 2, 3, 4],
            index: [5, 6, 7, 8],
            middle: [9, 10, 11, 12],
            ring: [13, 14, 15, 16],
            pinky: [17, 18, 19, 20]
        };
        
        // Distance pairs for feature calculation
        this.distancePairs = [
            // Thumb to other fingers
            [4, 8], [4, 12], [4, 16], [4, 20],
            // Index to other fingers
            [8, 12], [8, 16], [8, 20],
            // Middle to other fingers
            [12, 16], [12, 20],
            // Ring to pinky
            [16, 20],
            // Wrist to fingertips
            [0, 4], [0, 8], [0, 12], [0, 16], [0, 20],
            // Palm connections
            [0, 5], [0, 9], [0, 13], [0, 17],
            // Finger joints
            [5, 6], [6, 7], [7, 8],  // Index finger
            [9, 10], [10, 11], [11, 12],  // Middle finger
            [13, 14], [14, 15], [15, 16],  // Ring finger
            [17, 18], [18, 19], [19, 20]   // Pinky finger
        ];
        
        // Angle triplets for angle calculation
        this.angleTriplets = [
            // Finger angles
            [5, 6, 7], [6, 7, 8],    // Index finger
            [9, 10, 11], [10, 11, 12],  // Middle finger
            [13, 14, 15], [14, 15, 16], // Ring finger
            [17, 18, 19], [18, 19, 20], // Pinky finger
            [1, 2, 3], [2, 3, 4],    // Thumb
            // Palm angles
            [0, 5, 9], [0, 9, 13], [0, 13, 17],
            // Cross-finger angles
            [8, 0, 12], [12, 0, 16], [16, 0, 20]
        ];
    }
    
    /**
     * Process hand landmarks into feature vector
     * @param {Object} handData - Hand landmarks data
     * @returns {Object} - Feature vector
     */
    processLandmarks(handData) {
        if (!handData || !handData.landmarks || handData.landmarks.length !== 21) {
            throw new Error('Invalid hand landmarks data');
        }
        
        const landmarks = handData.landmarks;
        
        // Normalize landmarks relative to wrist
        const normalizedLandmarks = this.normalizeLandmarks(landmarks);
        
        // Calculate distance features
        const distances = this.calculateDistances(normalizedLandmarks);
        
        // Calculate angle features
        const angles = this.calculateAngles(normalizedLandmarks);
        
        // Calculate additional geometric features
        const geometricFeatures = this.calculateGeometricFeatures(normalizedLandmarks);
        
        // Create feature vector
        const featureVector = {
            normalizedLandmarks: this.flattenLandmarks(normalizedLandmarks),
            distances: distances,
            angles: angles,
            geometricFeatures: geometricFeatures,
            boundingBox: handData.boundingBox,
            handedness: handData.handedness,
            confidence: handData.confidence,
            timestamp: handData.timestamp
        };
        
        return featureVector;
    }
    
    /**
     * Normalize landmarks relative to wrist position and scale
     * @param {Array} landmarks - Raw landmarks
     * @returns {Array} - Normalized landmarks
     */
    normalizeLandmarks(landmarks) {
        const wrist = landmarks[0];
        
        // Calculate bounding box for scaling
        let minX = wrist.x, maxX = wrist.x;
        let minY = wrist.y, maxY = wrist.y;
        
        landmarks.forEach(landmark => {
            minX = Math.min(minX, landmark.x);
            maxX = Math.max(maxX, landmark.x);
            minY = Math.min(minY, landmark.y);
            maxY = Math.max(maxY, landmark.y);
        });
        
        const scaleX = maxX - minX;
        const scaleY = maxY - minY;
        const scale = Math.max(scaleX, scaleY, 0.001); // Prevent division by zero
        
        // Normalize relative to wrist and scale
        return landmarks.map(landmark => ({
            x: (landmark.x - wrist.x) / scale,
            y: (landmark.y - wrist.y) / scale,
            z: (landmark.z - wrist.z) / scale,
            index: landmark.index,
            name: landmark.name
        }));
    }
    
    /**
     * Calculate pairwise distances between key landmarks
     * @param {Array} landmarks - Normalized landmarks
     * @returns {Array} - Distance features
     */
    calculateDistances(landmarks) {
        return this.distancePairs.map(([i, j]) => {
            const p1 = landmarks[i];
            const p2 = landmarks[j];
            
            return Math.sqrt(
                Math.pow(p1.x - p2.x, 2) +
                Math.pow(p1.y - p2.y, 2) +
                Math.pow(p1.z - p2.z, 2)
            );
        });
    }
    
    /**
     * Calculate angles between landmark triplets
     * @param {Array} landmarks - Normalized landmarks
     * @returns {Array} - Angle features
     */
    calculateAngles(landmarks) {
        return this.angleTriplets.map(([i, j, k]) => {
            const p1 = landmarks[i];
            const p2 = landmarks[j];
            const p3 = landmarks[k];
            
            // Calculate vectors
            const v1 = {
                x: p1.x - p2.x,
                y: p1.y - p2.y,
                z: p1.z - p2.z
            };
            
            const v2 = {
                x: p3.x - p2.x,
                y: p3.y - p2.y,
                z: p3.z - p2.z
            };
            
            // Calculate angle using dot product
            const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
            const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
            const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);
            
            if (mag1 === 0 || mag2 === 0) return 0;
            
            const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
            return Math.acos(cosAngle);
        });
    }
    
    /**
     * Calculate additional geometric features
     * @param {Array} landmarks - Normalized landmarks
     * @returns {Object} - Geometric features
     */
    calculateGeometricFeatures(landmarks) {
        const features = {};
        
        // Finger extension ratios
        features.fingerExtensions = this.calculateFingerExtensions(landmarks);
        
        // Hand orientation
        features.handOrientation = this.calculateHandOrientation(landmarks);
        
        // Palm area approximation
        features.palmArea = this.calculatePalmArea(landmarks);
        
        // Finger spread
        features.fingerSpread = this.calculateFingerSpread(landmarks);
        
        // Hand compactness
        features.compactness = this.calculateCompactness(landmarks);
        
        return features;
    }
    
    /**
     * Calculate finger extension ratios
     * @param {Array} landmarks - Normalized landmarks
     * @returns {Object} - Finger extension ratios
     */
    calculateFingerExtensions(landmarks) {
        const extensions = {};
        
        // For each finger, calculate extension ratio
        Object.keys(this.keyLandmarks).forEach(fingerName => {
            if (fingerName === 'wrist') return;
            
            const fingerIndices = this.keyLandmarks[fingerName];
            const base = landmarks[fingerIndices[0]];
            const tip = landmarks[fingerIndices[3]];
            
            // Calculate distance from base to tip
            const extension = Math.sqrt(
                Math.pow(tip.x - base.x, 2) +
                Math.pow(tip.y - base.y, 2) +
                Math.pow(tip.z - base.z, 2)
            );
            
            extensions[fingerName] = extension;
        });
        
        return extensions;
    }
    
    /**
     * Calculate hand orientation
     * @param {Array} landmarks - Normalized landmarks
     * @returns {Object} - Hand orientation angles
     */
    calculateHandOrientation(landmarks) {
        const wrist = landmarks[0];
        const middleMcp = landmarks[9];
        
        // Calculate primary axis (wrist to middle finger MCP)
        const primaryAxis = {
            x: middleMcp.x - wrist.x,
            y: middleMcp.y - wrist.y,
            z: middleMcp.z - wrist.z
        };
        
        // Calculate angles
        const yaw = Math.atan2(primaryAxis.y, primaryAxis.x);
        const pitch = Math.atan2(primaryAxis.z, Math.sqrt(primaryAxis.x * primaryAxis.x + primaryAxis.y * primaryAxis.y));
        
        return { yaw, pitch };
    }
    
    /**
     * Calculate approximate palm area
     * @param {Array} landmarks - Normalized landmarks
     * @returns {number} - Palm area
     */
    calculatePalmArea(landmarks) {
        // Use key palm points to estimate area
        const palmPoints = [
            landmarks[0],  // Wrist
            landmarks[5],  // Index MCP
            landmarks[9],  // Middle MCP
            landmarks[13], // Ring MCP
            landmarks[17]  // Pinky MCP
        ];
        
        // Simple polygon area calculation using shoelace formula
        let area = 0;
        for (let i = 0; i < palmPoints.length; i++) {
            const j = (i + 1) % palmPoints.length;
            area += palmPoints[i].x * palmPoints[j].y;
            area -= palmPoints[j].x * palmPoints[i].y;
        }
        
        return Math.abs(area) / 2;
    }
    
    /**
     * Calculate finger spread
     * @param {Array} landmarks - Normalized landmarks
     * @returns {Array} - Angles between adjacent fingers
     */
    calculateFingerSpread(landmarks) {
        const fingerTips = [8, 12, 16, 20]; // Index, middle, ring, pinky tips
        const wrist = landmarks[0];
        const spreads = [];
        
        for (let i = 0; i < fingerTips.length - 1; i++) {
            const tip1 = landmarks[fingerTips[i]];
            const tip2 = landmarks[fingerTips[i + 1]];
            
            // Calculate vectors from wrist to fingertips
            const v1 = { x: tip1.x - wrist.x, y: tip1.y - wrist.y };
            const v2 = { x: tip2.x - wrist.x, y: tip2.y - wrist.y };
            
            // Calculate angle between vectors
            const dot = v1.x * v2.x + v1.y * v2.y;
            const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
            const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
            
            if (mag1 > 0 && mag2 > 0) {
                const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
                spreads.push(Math.acos(cosAngle));
            } else {
                spreads.push(0);
            }
        }
        
        return spreads;
    }
    
    /**
     * Calculate hand compactness measure
     * @param {Array} landmarks - Normalized landmarks
     * @returns {number} - Compactness ratio
     */
    calculateCompactness(landmarks) {
        // Calculate convex hull area vs actual landmark spread
        const fingertips = [4, 8, 12, 16, 20];
        const tipLandmarks = fingertips.map(i => landmarks[i]);
        
        // Simple bounding box approach for compactness
        let minX = tipLandmarks[0].x, maxX = tipLandmarks[0].x;
        let minY = tipLandmarks[0].y, maxY = tipLandmarks[0].y;
        
        tipLandmarks.forEach(landmark => {
            minX = Math.min(minX, landmark.x);
            maxX = Math.max(maxX, landmark.x);
            minY = Math.min(minY, landmark.y);
            maxY = Math.max(maxY, landmark.y);
        });
        
        const boundingArea = (maxX - minX) * (maxY - minY);
        const palmArea = this.calculatePalmArea(landmarks);
        
        return boundingArea > 0 ? palmArea / boundingArea : 0;
    }
    
    /**
     * Flatten landmarks to 1D array for ML processing
     * @param {Array} landmarks - Normalized landmarks
     * @returns {Array} - Flattened coordinate array
     */
    flattenLandmarks(landmarks) {
        const flattened = [];
        landmarks.forEach(landmark => {
            flattened.push(landmark.x, landmark.y, landmark.z);
        });
        return flattened;
    }
    
    /**
     * Create complete feature vector for ML model
     * @param {Object} featureVector - Processed features
     * @returns {Array} - Complete feature array
     */
    createMLFeatureVector(featureVector) {
        const features = [];
        
        // Add normalized landmarks (63 features: 21 landmarks * 3 coordinates)
        features.push(...featureVector.normalizedLandmarks);
        
        // Add distance features
        features.push(...featureVector.distances);
        
        // Add angle features
        features.push(...featureVector.angles);
        
        // Add geometric features
        const geom = featureVector.geometricFeatures;
        features.push(
            ...Object.values(geom.fingerExtensions),
            geom.handOrientation.yaw,
            geom.handOrientation.pitch,
            geom.palmArea,
            ...geom.fingerSpread,
            geom.compactness
        );
        
        return features;
    }
    
    /**
     * Validate feature vector
     * @param {Array} features - Feature array
     * @returns {boolean} - Whether features are valid
     */
    validateFeatures(features) {
        return features.every(feature => 
            typeof feature === 'number' && 
            !isNaN(feature) && 
            isFinite(feature)
        );
    }
}