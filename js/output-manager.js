/**
 * OutputManager - Manages text display and speech synthesis
 */

class OutputManager {
    constructor() {
        // DOM elements
        this.gestureTextElement = document.getElementById('gestureText');
        this.confidenceScoreElement = document.getElementById('confidenceScore');
        this.confidenceBarElement = document.getElementById('confidenceBar');
        
        // Debug: Check if elements exist
        if (!this.gestureTextElement) {
            console.error('gestureText element not found - gesture display will not work');
        } else {
            console.log('gestureText element found successfully');
        }
        
        if (!this.confidenceScoreElement) {
            console.error('confidenceScore element not found - confidence display will not work');
        } else {
            console.log('confidenceScore element found successfully');
        }
        
        if (!this.confidenceBarElement) {
            console.error('confidenceBar element not found - confidence bar will not work');
        } else {
            console.log('confidenceBar element found successfully');
        }
        
        // Speech synthesis
        this.speechEnabled = false;
        this.speechSynthesis = window.speechSynthesis;
        this.currentUtterance = null;
        this.speechQueue = [];
        this.isSpeaking = false;
        
        // Display state
        this.currentGesture = null;
        this.currentConfidence = 0;
        this.displayHistory = [];
        this.maxHistoryLength = 10;
        
        // Animation and timing
        this.displayTimeout = null;
        this.fadeTimeout = null;
        this.lastUpdateTime = 0;
        this.minUpdateInterval = 100; // Minimum time between updates (ms)
        
        // Accessibility features
        this.announceGestures = true;
        this.highContrastMode = false;
        
        this.initializeDisplay();
        this.setupAccessibility();
        
        // Test display after a short delay
        setTimeout(() => {
            this.testDisplay();
        }, 2000);
    }
    
    /**
     * Initialize display elements and styling
     */
    initializeDisplay() {
        // Set initial state
        this.clearDisplay();
        
        // Apply accessibility styling
        this.applyAccessibilityStyles();
        
        // Set up speech synthesis
        this.initializeSpeechSynthesis();
        
        console.log('Output manager initialized');
    }
    
    /**
     * Display recognized gesture text with confidence and coordinate with speech
     * @param {string} text - Gesture text to display
     * @param {number} confidence - Confidence score (0-1)
     */
    displayText(text, confidence) {
        try {
            const currentTime = performance.now();
            
            // Throttle updates to prevent flickering
            if (currentTime - this.lastUpdateTime < this.minUpdateInterval) {
                return;
            }
            
            this.lastUpdateTime = currentTime;
            
            // Validate inputs
            if (!text || typeof text !== 'string') {
                console.warn('Invalid text provided to displayText');
                return;
            }
            
            confidence = Math.max(0, Math.min(1, confidence || 0));
        
        // Check if this is a new gesture or significant confidence change
        const isNewGesture = text !== this.currentGesture;
        const significantConfidenceChange = Math.abs(confidence - this.currentConfidence) > 0.2;
        
        // Update display elements
        this.updateGestureText(text);
        this.updateConfidenceDisplay(confidence);
        
        // Update UI controller's confidence visualization
        if (window.app && window.app.uiController) {
            window.app.uiController.updateConfidenceVisualization(confidence, text);
        }
        
        // Store in history
        this.addToHistory(text, confidence);
        
        // Handle display timing
        this.resetDisplayTimeout();
        
        // Coordinate speech output
        this.coordinateSpeechOutput(text, confidence, isNewGesture);
        
            // Update current state
            this.currentGesture = text;
            this.currentConfidence = confidence;
            
            // Announce for screen readers if enabled
            if (this.announceGestures && isNewGesture) {
                this.announceForScreenReader(text, confidence);
            }
            
        } catch (error) {
            console.error('Error in displayText:', error);
            // Fallback: at least try to update the gesture text
            if (this.gestureTextElement) {
                this.gestureTextElement.textContent = text || 'Error';
            }
        }
    }
    
    /**
     * Test display functionality
     */
    testDisplay() {
        console.log('Testing display functionality...');
        this.displayText('Test', 0.85);
        
        setTimeout(() => {
            this.displayText('Ready', 0.0);
        }, 3000);
    }
    
    /**
     * Coordinate speech output with display updates
     * @param {string} text - Gesture text
     * @param {number} confidence - Confidence score
     * @param {boolean} isNewGesture - Whether this is a new gesture
     */
    coordinateSpeechOutput(text, confidence, isNewGesture) {
        // Only speak if speech is enabled and conditions are met
        if (!this.speechEnabled) return;
        
        // Don't speak if confidence is too low
        if (confidence < 0.7) return;
        
        // Don't interrupt ongoing speech unless it's a very different gesture
        if (this.isSpeaking && !this.shouldInterruptSpeech(text, confidence)) {
            return;
        }
        
        // Only speak new gestures or significant confidence improvements
        if (isNewGesture || (confidence > this.currentConfidence + 0.3)) {
            this.speakText(text);
        }
    }
    
    /**
     * Determine if current speech should be interrupted
     * @param {string} newText - New gesture text
     * @param {number} newConfidence - New confidence score
     * @returns {boolean} - Whether to interrupt current speech
     */
    shouldInterruptSpeech(newText, newConfidence) {
        // Don't interrupt if no current speech
        if (!this.isSpeaking || !this.currentUtterance) return false;
        
        // Interrupt if it's a completely different gesture with high confidence
        if (newText !== this.currentUtterance.text && newConfidence > 0.9) {
            return true;
        }
        
        // Don't interrupt for minor variations
        return false;
    }
    
    /**
     * Update display immediately when new gesture is recognized
     * @param {string} text - Gesture text
     * @param {number} confidence - Confidence score
     */
    updateDisplayImmediate(text, confidence) {
        // Bypass throttling for immediate updates
        this.lastUpdateTime = 0;
        this.displayText(text, confidence);
    }
    
    /**
     * Display neutral state when no gestures are detected
     */
    displayNeutralState() {
        // Don't update if we're already in neutral state
        if (!this.currentGesture || this.currentGesture === 'Ready') {
            return;
        }
        
        // Gradually fade to neutral state
        this.fadeToNeutralState();
        
        // Stop any ongoing speech
        if (this.isSpeaking) {
            this.stopSpeech();
        }
    }
    
    /**
     * Handle state transitions smoothly
     * @param {string} fromState - Previous state
     * @param {string} toState - New state
     */
    handleStateTransition(fromState, toState) {
        console.log(`State transition: ${fromState} -> ${toState}`);
        
        // Handle specific transitions
        switch (toState) {
            case 'detecting':
                this.displayNeutralState();
                break;
            case 'recognized':
                // State will be updated by displayText call
                break;
            case 'idle':
                this.displayNeutralState();
                break;
            default:
                console.warn(`Unknown state transition: ${toState}`);
        }
    }
    
    /**
     * Prevent speech interruption during ongoing synthesis
     * @returns {boolean} - Whether speech can be started
     */
    canStartSpeech() {
        // Allow speech if not currently speaking
        if (!this.isSpeaking) return true;
        
        // Allow if current speech is almost finished (less than 1 second remaining)
        if (this.currentUtterance) {
            const estimatedDuration = this.currentUtterance.text.length * 100; // Rough estimate
            const elapsed = performance.now() - this.speechStartTime;
            return (estimatedDuration - elapsed) < 1000;
        }
        
        return false;
    }
    
    /**
     * Queue speech for later if currently speaking
     * @param {string} text - Text to speak later
     */
    queueSpeechForLater(text) {
        // Add to queue if not already present
        const alreadyQueued = this.speechQueue.some(utterance => utterance.text === text);
        if (!alreadyQueued) {
            const utterance = new SpeechSynthesisUtterance(text);
            this.configureSpeechUtterance(utterance);
            this.speechQueue.push(utterance);
        }
    }
    
    /**
     * Get comprehensive output state
     * @returns {Object} - Complete output state
     */
    getOutputState() {
        return {
            display: {
                currentGesture: this.currentGesture,
                currentConfidence: this.currentConfidence,
                isNeutral: !this.currentGesture || this.currentGesture === 'Ready',
                lastUpdateTime: this.lastUpdateTime,
                historyLength: this.displayHistory.length
            },
            speech: this.getSpeechStatus(),
            accessibility: {
                announceGestures: this.announceGestures,
                highContrastMode: this.highContrastMode
            },
            performance: {
                updateCount: this.displayHistory.length,
                averageConfidence: this.calculateAverageConfidence(),
                lastGestureTime: this.getLastGestureTime()
            }
        };
    }
    
    /**
     * Calculate average confidence from recent history
     * @returns {number} - Average confidence score
     */
    calculateAverageConfidence() {
        if (this.displayHistory.length === 0) return 0;
        
        const recentHistory = this.displayHistory.slice(-5); // Last 5 gestures
        const totalConfidence = recentHistory.reduce((sum, item) => sum + item.confidence, 0);
        return totalConfidence / recentHistory.length;
    }
    
    /**
     * Get timestamp of last gesture
     * @returns {number} - Timestamp of last gesture
     */
    getLastGestureTime() {
        if (this.displayHistory.length === 0) return 0;
        return this.displayHistory[this.displayHistory.length - 1].timestamp;
    }
    
    /**
     * Reset all output state
     */
    resetOutputState() {
        // Stop all speech
        this.stopSpeech();
        
        // Clear display
        this.clearDisplay();
        
        // Reset history
        this.displayHistory = [];
        
        // Reset timers
        if (this.displayTimeout) {
            clearTimeout(this.displayTimeout);
            this.displayTimeout = null;
        }
        
        if (this.fadeTimeout) {
            clearTimeout(this.fadeTimeout);
            this.fadeTimeout = null;
        }
        
        console.log('Output state reset');
    }
    
    /**
     * Synchronize display and speech output
     */
    synchronizeOutput() {
        // Ensure display and speech are in sync
        if (this.currentGesture && this.speechEnabled && !this.isSpeaking) {
            // If we have a current gesture but no speech, consider speaking it
            if (this.currentConfidence > 0.8) {
                this.speakText(this.currentGesture);
            }
        }
    }
    
    /**
     * Update gesture text display with animations
     * @param {string} text - Text to display
     */
    updateGestureText(text) {
        if (!this.gestureTextElement) return;
        
        // Clear any existing fade timeout
        if (this.fadeTimeout) {
            clearTimeout(this.fadeTimeout);
            this.fadeTimeout = null;
        }
        
        // Apply entrance animation
        this.gestureTextElement.style.opacity = '0';
        this.gestureTextElement.style.transform = 'scale(0.9)';
        
        // Update text content
        this.gestureTextElement.textContent = text;
        
        // Animate in
        setTimeout(() => {
            this.gestureTextElement.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            this.gestureTextElement.style.opacity = '1';
            this.gestureTextElement.style.transform = 'scale(1)';
        }, 50);
        
        // Apply confidence-based styling
        this.applyConfidenceBasedStyling(this.currentConfidence);
    }
    
    /**
     * Update confidence score display and progress bar
     * @param {number} confidence - Confidence score (0-1)
     */
    updateConfidenceDisplay(confidence) {
        const percentage = Math.round(confidence * 100);
        
        // Update confidence text
        if (this.confidenceScoreElement) {
            this.confidenceScoreElement.textContent = `Confidence: ${percentage}%`;
            this.confidenceScoreElement.setAttribute('aria-label', `Confidence level: ${percentage} percent`);
        }
        
        // Update confidence bar
        if (this.confidenceBarElement) {
            this.confidenceBarElement.style.width = `${percentage}%`;
            this.confidenceBarElement.setAttribute('aria-valuenow', percentage);
            
            // Apply color coding based on confidence level
            this.applyConfidenceColorCoding(confidence);
        }
    }
    
    /**
     * Apply confidence-based styling to text display
     * @param {number} confidence - Confidence score
     */
    applyConfidenceBasedStyling(confidence) {
        if (!this.gestureTextElement) return;
        
        // Remove existing confidence classes
        this.gestureTextElement.classList.remove('low-confidence', 'medium-confidence', 'high-confidence');
        
        // Apply appropriate class based on confidence
        if (confidence < 0.6) {
            this.gestureTextElement.classList.add('low-confidence');
        } else if (confidence < 0.8) {
            this.gestureTextElement.classList.add('medium-confidence');
        } else {
            this.gestureTextElement.classList.add('high-confidence');
        }
    }
    
    /**
     * Apply color coding to confidence bar
     * @param {number} confidence - Confidence score
     */
    applyConfidenceColorCoding(confidence) {
        if (!this.confidenceBarElement) return;
        
        // Remove existing color classes
        this.confidenceBarElement.classList.remove('bg-red-500', 'bg-yellow-500', 'bg-green-500', 'bg-blue-500');
        
        // Apply color based on confidence level
        if (confidence < 0.5) {
            this.confidenceBarElement.classList.add('bg-red-500');
        } else if (confidence < 0.7) {
            this.confidenceBarElement.classList.add('bg-yellow-500');
        } else if (confidence < 0.9) {
            this.confidenceBarElement.classList.add('bg-green-500');
        } else {
            this.confidenceBarElement.classList.add('bg-blue-500');
        }
    }
    
    /**
     * Clear display and reset to neutral state
     */
    clearDisplay() {
        // Clear display timeout
        if (this.displayTimeout) {
            clearTimeout(this.displayTimeout);
            this.displayTimeout = null;
        }
        
        // Reset text display
        if (this.gestureTextElement) {
            this.gestureTextElement.textContent = 'Ready';
            this.gestureTextElement.className = 'gesture-display text-gray-500 mb-2';
            this.gestureTextElement.style.opacity = '1';
            this.gestureTextElement.style.transform = 'scale(1)';
        }
        
        // Reset confidence display
        if (this.confidenceScoreElement) {
            this.confidenceScoreElement.textContent = 'Confidence: --';
            this.confidenceScoreElement.setAttribute('aria-label', 'No confidence data');
        }
        
        if (this.confidenceBarElement) {
            this.confidenceBarElement.style.width = '0%';
            this.confidenceBarElement.className = 'confidence-bar bg-gray-300 h-2 rounded-full';
            this.confidenceBarElement.setAttribute('aria-valuenow', 0);
        }
        
        // Reset state
        this.currentGesture = null;
        this.currentConfidence = 0;
    }
    
    /**
     * Add gesture to display history
     * @param {string} text - Gesture text
     * @param {number} confidence - Confidence score
     */
    addToHistory(text, confidence) {
        const historyItem = {
            text: text,
            confidence: confidence,
            timestamp: Date.now()
        };
        
        this.displayHistory.push(historyItem);
        
        // Keep history size manageable
        if (this.displayHistory.length > this.maxHistoryLength) {
            this.displayHistory.shift();
        }
    }
    
    /**
     * Reset display timeout for auto-clear
     */
    resetDisplayTimeout() {
        if (this.displayTimeout) {
            clearTimeout(this.displayTimeout);
        }
        
        // Auto-clear after 3 seconds of no updates
        this.displayTimeout = setTimeout(() => {
            this.fadeToNeutralState();
        }, 3000);
    }
    
    /**
     * Fade display to neutral state
     */
    fadeToNeutralState() {
        if (!this.gestureTextElement) return;
        
        // Fade out current text
        this.gestureTextElement.style.transition = 'opacity 0.5s ease';
        this.gestureTextElement.style.opacity = '0.5';
        
        // Update to neutral state after fade
        this.fadeTimeout = setTimeout(() => {
            this.gestureTextElement.textContent = 'Ready';
            this.gestureTextElement.className = 'gesture-display text-gray-500 mb-2';
            this.gestureTextElement.style.opacity = '1';
            
            // Reset confidence display
            if (this.confidenceScoreElement) {
                this.confidenceScoreElement.textContent = 'Confidence: --';
            }
            if (this.confidenceBarElement) {
                this.confidenceBarElement.style.width = '0%';
                this.confidenceBarElement.className = 'confidence-bar bg-gray-300 h-2 rounded-full';
            }
        }, 500);
    }
    
    /**
     * Setup accessibility features
     */
    setupAccessibility() {
        // Check for high contrast preference
        if (window.matchMedia && window.matchMedia('(prefers-contrast: high)').matches) {
            this.enableHighContrastMode();
        }
        
        // Check for reduced motion preference
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.disableAnimations();
        }
        
        // Set up ARIA live region
        if (this.gestureTextElement) {
            this.gestureTextElement.setAttribute('aria-live', 'polite');
            this.gestureTextElement.setAttribute('aria-atomic', 'true');
        }
        
        // Set up confidence bar accessibility
        if (this.confidenceBarElement) {
            this.confidenceBarElement.setAttribute('role', 'progressbar');
            this.confidenceBarElement.setAttribute('aria-valuemin', '0');
            this.confidenceBarElement.setAttribute('aria-valuemax', '100');
            this.confidenceBarElement.setAttribute('aria-valuenow', '0');
            this.confidenceBarElement.setAttribute('aria-label', 'Gesture confidence level');
        }
    }
    
    /**
     * Apply accessibility styles
     */
    applyAccessibilityStyles() {
        // Add CSS for confidence-based styling
        const style = document.createElement('style');
        style.textContent = `
            .low-confidence {
                color: #ef4444 !important;
                text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
            }
            .medium-confidence {
                color: #f59e0b !important;
                text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
            }
            .high-confidence {
                color: #10b981 !important;
                text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
            }
            
            @media (prefers-contrast: high) {
                .low-confidence { color: #dc2626 !important; }
                .medium-confidence { color: #d97706 !important; }
                .high-confidence { color: #059669 !important; }
                .gesture-display { 
                    border: 2px solid currentColor;
                    padding: 8px;
                    background: white;
                }
            }
            
            @media (prefers-reduced-motion: reduce) {
                .gesture-display {
                    transition: none !important;
                }
                .confidence-bar {
                    transition: none !important;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * Announce gesture for screen readers
     * @param {string} text - Gesture text
     * @param {number} confidence - Confidence score
     */
    announceForScreenReader(text, confidence) {
        // Only announce if gesture has changed and confidence is reasonable
        if (text === this.currentGesture || confidence < 0.6) {
            return;
        }
        
        const announcement = `Gesture recognized: ${text}`;
        
        // Create temporary announcement element
        const announcer = document.createElement('div');
        announcer.setAttribute('aria-live', 'assertive');
        announcer.setAttribute('aria-atomic', 'true');
        announcer.style.position = 'absolute';
        announcer.style.left = '-10000px';
        announcer.style.width = '1px';
        announcer.style.height = '1px';
        announcer.style.overflow = 'hidden';
        
        document.body.appendChild(announcer);
        
        // Announce and clean up
        setTimeout(() => {
            announcer.textContent = announcement;
            setTimeout(() => {
                document.body.removeChild(announcer);
            }, 1000);
        }, 100);
    }
    
    /**
     * Enable high contrast mode
     */
    enableHighContrastMode() {
        this.highContrastMode = true;
        document.body.classList.add('high-contrast-mode');
    }
    
    /**
     * Disable animations for reduced motion
     */
    disableAnimations() {
        document.body.classList.add('reduced-motion');
    }
    
    /**
     * Get display history
     * @returns {Array} - Array of recent gestures
     */
    getDisplayHistory() {
        return [...this.displayHistory];
    }
    
    /**
     * Get current display state
     * @returns {Object} - Current state
     */
    getCurrentState() {
        return {
            gesture: this.currentGesture,
            confidence: this.currentConfidence,
            speechEnabled: this.speechEnabled,
            isSpeaking: this.isSpeaking,
            historyLength: this.displayHistory.length
        };
    }
    
    /**
     * Initialize speech synthesis
     */
    initializeSpeechSynthesis() {
        if (!this.speechSynthesis) {
            console.warn('Speech synthesis not supported');
            return;
        }
        
        // Wait for voices to load
        if (this.speechSynthesis.getVoices().length === 0) {
            this.speechSynthesis.addEventListener('voiceschanged', () => {
                this.setupVoices();
            });
        } else {
            this.setupVoices();
        }
        
        // Set up speech synthesis event handlers
        this.setupSpeechEventHandlers();
    }
    
    /**
     * Setup available voices and select default
     */
    setupVoices() {
        const voices = this.speechSynthesis.getVoices();
        console.log(`Found ${voices.length} speech synthesis voices`);
        
        // Find preferred voice (English, female if available)
        this.preferredVoice = voices.find(voice => 
            voice.lang.startsWith('en') && voice.name.toLowerCase().includes('female')
        ) || voices.find(voice => 
            voice.lang.startsWith('en')
        ) || voices[0];
        
        if (this.preferredVoice) {
            console.log(`Selected voice: ${this.preferredVoice.name} (${this.preferredVoice.lang})`);
        }
    }
    
    /**
     * Setup speech synthesis event handlers
     */
    setupSpeechEventHandlers() {
        // Handle speech synthesis events globally
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.isSpeaking) {
                this.stopSpeech();
            }
        });
    }
    
    /**
     * Speak the given text using Web Speech API
     * @param {string} text - Text to speak
     */
    speakText(text) {
        if (!this.speechEnabled || !this.speechSynthesis) {
            return;
        }
        
        // Validate input
        if (!text || typeof text !== 'string' || text.trim().length === 0) {
            console.warn('Invalid text provided for speech synthesis');
            return;
        }
        
        // Don't speak the same text repeatedly
        if (this.isSpeaking && this.currentUtterance && this.currentUtterance.text === text) {
            return;
        }
        
        // Stop current speech if speaking
        if (this.isSpeaking) {
            this.stopSpeech();
        }
        
        // Create speech utterance
        this.currentUtterance = new SpeechSynthesisUtterance(text);
        this.configureSpeechUtterance(this.currentUtterance);
        
        // Add to queue and speak
        this.speechQueue.push(this.currentUtterance);
        this.processSpeechQueue();
    }
    
    /**
     * Configure speech utterance properties
     * @param {SpeechSynthesisUtterance} utterance - Utterance to configure
     */
    configureSpeechUtterance(utterance) {
        // Set voice if available
        if (this.preferredVoice) {
            utterance.voice = this.preferredVoice;
        }
        
        // Configure speech parameters
        utterance.rate = 0.9;    // Slightly slower for clarity
        utterance.pitch = 1.0;   // Normal pitch
        utterance.volume = 0.8;  // Slightly quieter
        
        // Set up event handlers
        utterance.onstart = () => {
            this.isSpeaking = true;
            console.log(`Speaking: "${utterance.text}"`);
        };
        
        utterance.onend = () => {
            this.isSpeaking = false;
            this.currentUtterance = null;
            console.log('Speech synthesis completed');
            
            // Process next item in queue
            setTimeout(() => this.processSpeechQueue(), 100);
        };
        
        utterance.onerror = (event) => {
            console.error('Speech synthesis error:', event.error);
            this.isSpeaking = false;
            this.currentUtterance = null;
            
            // Try to recover by processing next item
            setTimeout(() => this.processSpeechQueue(), 500);
        };
        
        utterance.onpause = () => {
            console.log('Speech synthesis paused');
        };
        
        utterance.onresume = () => {
            console.log('Speech synthesis resumed');
        };
    }
    
    /**
     * Process speech queue
     */
    processSpeechQueue() {
        // Don't process if already speaking or queue is empty
        if (this.isSpeaking || this.speechQueue.length === 0) {
            return;
        }
        
        // Get next utterance from queue
        const utterance = this.speechQueue.shift();
        
        try {
            // Speak the utterance
            this.speechSynthesis.speak(utterance);
            this.currentUtterance = utterance;
        } catch (error) {
            console.error('Failed to speak utterance:', error);
            this.isSpeaking = false;
            this.currentUtterance = null;
            
            // Try next item in queue
            setTimeout(() => this.processSpeechQueue(), 100);
        }
    }
    
    /**
     * Stop current speech synthesis
     */
    stopSpeech() {
        if (this.speechSynthesis) {
            this.speechSynthesis.cancel();
        }
        
        this.isSpeaking = false;
        this.currentUtterance = null;
        this.speechQueue = [];
        
        console.log('Speech synthesis stopped');
    }
    
    /**
     * Pause current speech synthesis
     */
    pauseSpeech() {
        if (this.speechSynthesis && this.isSpeaking) {
            this.speechSynthesis.pause();
        }
    }
    
    /**
     * Resume paused speech synthesis
     */
    resumeSpeech() {
        if (this.speechSynthesis && this.speechSynthesis.paused) {
            this.speechSynthesis.resume();
        }
    }
    
    /**
     * Enable or disable speech synthesis
     * @param {boolean} enabled - Whether to enable speech
     */
    setSpeechEnabled(enabled) {
        this.speechEnabled = !!enabled;
        
        // Stop current speech if disabling
        if (!this.speechEnabled && this.isSpeaking) {
            this.stopSpeech();
        }
        
        console.log(`Speech synthesis ${this.speechEnabled ? 'enabled' : 'disabled'}`);
        
        // Update UI to reflect state
        this.updateSpeechToggleUI();
    }
    
    /**
     * Update speech toggle UI element
     */
    updateSpeechToggleUI() {
        const speechToggle = document.getElementById('speechToggle');
        if (speechToggle) {
            speechToggle.checked = this.speechEnabled;
        }
    }
    
    /**
     * Get available voices for user selection
     * @returns {Array} - Array of available voices
     */
    getAvailableVoices() {
        if (!this.speechSynthesis) return [];
        
        return this.speechSynthesis.getVoices().map(voice => ({
            name: voice.name,
            lang: voice.lang,
            gender: voice.name.toLowerCase().includes('female') ? 'female' : 
                   voice.name.toLowerCase().includes('male') ? 'male' : 'unknown',
            isDefault: voice.default,
            isLocal: voice.localService
        }));
    }
    
    /**
     * Set preferred voice by name
     * @param {string} voiceName - Name of the voice to use
     */
    setPreferredVoice(voiceName) {
        if (!this.speechSynthesis) return;
        
        const voices = this.speechSynthesis.getVoices();
        const voice = voices.find(v => v.name === voiceName);
        
        if (voice) {
            this.preferredVoice = voice;
            console.log(`Preferred voice set to: ${voice.name}`);
        } else {
            console.warn(`Voice not found: ${voiceName}`);
        }
    }
    
    /**
     * Test speech synthesis with sample text
     */
    testSpeech() {
        if (!this.speechEnabled) {
            console.log('Speech is disabled, enabling for test');
            this.setSpeechEnabled(true);
        }
        
        this.speakText('Hello, this is a test of the speech synthesis system.');
    }
    
    /**
     * Get speech synthesis status
     * @returns {Object} - Speech status information
     */
    getSpeechStatus() {
        return {
            enabled: this.speechEnabled,
            speaking: this.isSpeaking,
            paused: this.speechSynthesis ? this.speechSynthesis.paused : false,
            pending: this.speechSynthesis ? this.speechSynthesis.pending : false,
            queueLength: this.speechQueue.length,
            currentText: this.currentUtterance ? this.currentUtterance.text : null,
            voicesAvailable: this.speechSynthesis ? this.speechSynthesis.getVoices().length : 0,
            preferredVoice: this.preferredVoice ? this.preferredVoice.name : null
        };
    }
    
    /**
     * Handle speech synthesis errors gracefully
     * @param {string} text - Text that failed to speak
     * @param {Error} error - Error that occurred
     */
    handleSpeechError(text, error) {
        console.error(`Failed to speak "${text}":`, error);
        
        // Try to recover by resetting speech synthesis
        this.stopSpeech();
        
        // Reinitialize if needed
        setTimeout(() => {
            this.initializeSpeechSynthesis();
        }, 1000);
    }
}