/**
 * ErrorHandler - Comprehensive error handling and recovery system
 */

class ErrorHandler {
    constructor() {
        this.errorLog = [];
        this.maxLogSize = 100;
        this.retryAttempts = new Map();
        this.maxRetries = 3;
        this.retryDelay = 1000; // 1 second
        
        // Error categories
        this.errorCategories = {
            CAMERA: 'camera',
            MODEL: 'model',
            NETWORK: 'network',
            PERFORMANCE: 'performance',
            USER_INPUT: 'user_input',
            SYSTEM: 'system'
        };
        
        // Recovery strategies
        this.recoveryStrategies = new Map();
        this.setupRecoveryStrategies();
        
        // Initialize global error handling
        this.initializeGlobalErrorHandling();
    }
    
    /**
     * Initialize global error handling
     */
    initializeGlobalErrorHandling() {
        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.handleError(event.reason, this.errorCategories.SYSTEM, 'Unhandled Promise Rejection');
            event.preventDefault();
        });
        
        // Handle JavaScript errors
        window.addEventListener('error', (event) => {
            console.error('JavaScript error:', event.error);
            this.handleError(event.error, this.errorCategories.SYSTEM, 'JavaScript Error');
        });
        
        // Handle resource loading errors
        window.addEventListener('error', (event) => {
            if (event.target !== window) {
                console.error('Resource loading error:', event.target.src || event.target.href);
                this.handleError(
                    new Error(`Failed to load resource: ${event.target.src || event.target.href}`),
                    this.errorCategories.NETWORK,
                    'Resource Loading Error'
                );
            }
        }, true);
    }
    
    /**
     * Setup recovery strategies for different error types
     */
    setupRecoveryStrategies() {
        // Camera error recovery
        this.recoveryStrategies.set(this.errorCategories.CAMERA, {
            retry: true,
            maxRetries: 2,
            delay: 2000,
            fallback: () => this.suggestCameraFallback(),
            userMessage: 'Camera access failed. Please check permissions and try again.'
        });
        
        // Model error recovery
        this.recoveryStrategies.set(this.errorCategories.MODEL, {
            retry: true,
            maxRetries: 1,
            delay: 3000,
            fallback: () => this.enableBasicMode(),
            userMessage: 'AI models failed to load. The app will work in basic mode.'
        });
        
        // Network error recovery
        this.recoveryStrategies.set(this.errorCategories.NETWORK, {
            retry: true,
            maxRetries: 3,
            delay: 5000,
            fallback: () => this.enableOfflineMode(),
            userMessage: 'Network connection issues detected. Working in offline mode.'
        });
        
        // Performance error recovery
        this.recoveryStrategies.set(this.errorCategories.PERFORMANCE, {
            retry: false,
            fallback: () => this.optimizePerformance(),
            userMessage: 'Performance issues detected. Optimizing settings automatically.'
        });
        
        // System error recovery
        this.recoveryStrategies.set(this.errorCategories.SYSTEM, {
            retry: false,
            fallback: () => this.suggestPageRefresh(),
            userMessage: 'System error occurred. Please refresh the page if issues persist.'
        });
    }
    
    /**
     * Handle error with automatic recovery
     * @param {Error} error - The error object
     * @param {string} category - Error category
     * @param {string} context - Additional context
     * @param {Object} metadata - Additional metadata
     */
    async handleError(error, category, context = '', metadata = {}) {
        const errorEntry = {
            timestamp: new Date().toISOString(),
            error: {
                message: error.message,
                stack: error.stack,
                name: error.name
            },
            category,
            context,
            metadata,
            id: this.generateErrorId()
        };
        
        // Log the error
        this.logError(errorEntry);
        
        // Get recovery strategy
        const strategy = this.recoveryStrategies.get(category);
        if (!strategy) {
            console.warn(`No recovery strategy for category: ${category}`);
            this.showUserError(error.message, 'Unknown Error');
            return;
        }
        
        // Attempt recovery
        try {
            await this.attemptRecovery(errorEntry, strategy);
        } catch (recoveryError) {
            console.error('Recovery failed:', recoveryError);
            this.showUserError(strategy.userMessage, 'Recovery Failed');
        }
    }
    
    /**
     * Attempt error recovery based on strategy
     * @param {Object} errorEntry - Error entry
     * @param {Object} strategy - Recovery strategy
     */
    async attemptRecovery(errorEntry, strategy) {
        const errorId = errorEntry.id;
        
        // Check if we should retry
        if (strategy.retry) {
            const attempts = this.retryAttempts.get(errorId) || 0;
            
            if (attempts < (strategy.maxRetries || this.maxRetries)) {
                // Increment retry count
                this.retryAttempts.set(errorId, attempts + 1);
                
                // Wait before retry
                await this.delay(strategy.delay || this.retryDelay);
                
                console.log(`Retrying operation (attempt ${attempts + 1}/${strategy.maxRetries || this.maxRetries})`);
                
                // The actual retry logic should be implemented by the calling code
                // This just tracks the attempts
                return { shouldRetry: true, attempt: attempts + 1 };
            }
        }
        
        // If retry failed or not applicable, use fallback
        if (strategy.fallback) {
            console.log('Executing fallback strategy');
            await strategy.fallback();
        }
        
        // Show user message
        if (strategy.userMessage) {
            this.showUserError(strategy.userMessage, 'System Notice');
        }
        
        return { shouldRetry: false };
    }
    
    /**
     * Log error to internal log
     * @param {Object} errorEntry - Error entry
     */
    logError(errorEntry) {
        this.errorLog.push(errorEntry);
        
        // Keep log size manageable
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog.shift();
        }
        
        // Log to console with details
        console.group(`🚨 Error [${errorEntry.category}] - ${errorEntry.context}`);
        console.error('Message:', errorEntry.error.message);
        console.error('Stack:', errorEntry.error.stack);
        console.log('Metadata:', errorEntry.metadata);
        console.log('Timestamp:', errorEntry.timestamp);
        console.groupEnd();
    }
    
    /**
     * Show user-friendly error message
     * @param {string} message - Error message
     * @param {string} title - Error title
     */
    showUserError(message, title = 'Error') {
        // Try to use the UI controller if available
        if (window.app && window.app.uiController) {
            window.app.uiController.showError(`${title}: ${message}`);
        } else {
            // Fallback to alert
            alert(`${title}: ${message}`);
        }
    }
    
    /**
     * Generate unique error ID
     * @returns {string} - Unique error ID
     */
    generateErrorId() {
        return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    /**
     * Delay utility for retries
     * @param {number} ms - Milliseconds to delay
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * Camera fallback suggestions
     */
    suggestCameraFallback() {
        const suggestions = [
            'Check if camera permissions are granted in browser settings',
            'Ensure no other applications are using the camera',
            'Try refreshing the page',
            'Check if camera is properly connected',
            'Try using a different browser'
        ];
        
        console.log('Camera fallback suggestions:', suggestions);
        
        // Show detailed help
        this.showDetailedHelp('Camera Issues', suggestions);
    }
    
    /**
     * Enable basic mode without AI features
     */
    enableBasicMode() {
        console.log('Enabling basic mode without AI features');
        
        // Disable AI-dependent features
        if (window.app) {
            // Mark models as unavailable
            if (window.app.handDetectionEngine) {
                window.app.handDetectionEngine.isInitialized = false;
            }
            if (window.app.gestureClassifier) {
                window.app.gestureClassifier.isModelLoaded = false;
            }
            
            // Update UI to reflect basic mode
            if (window.app.uiController) {
                window.app.uiController.updateStatus({
                    modelLoaded: false,
                    cameraActive: window.app.isRunning || false,
                    currentFPS: 0
                });
            }
        }
    }
    
    /**
     * Enable offline mode
     */
    enableOfflineMode() {
        console.log('Enabling offline mode');
        
        // Notify offline manager if available
        if (window.app && window.app.offlineManager) {
            window.app.offlineManager.setOfflineMode(true);
        }
        
        // Update UI to show offline status
        document.body.classList.add('offline-mode');
    }
    
    /**
     * Optimize performance settings
     */
    optimizePerformance() {
        console.log('Optimizing performance settings');
        
        if (window.app) {
            // Reduce frame rate
            if (window.app.videoStreamManager) {
                window.app.videoStreamManager.setTargetFps(15);
                window.app.videoStreamManager.enableFrameSkipping(true);
            }
            
            // Optimize model settings
            if (window.app.handDetectionEngine) {
                window.app.handDetectionEngine.updateConfig({
                    modelComplexity: 0,
                    minDetectionConfidence: 0.8,
                    maxNumHands: 1
                });
            }
        }
    }
    
    /**
     * Suggest page refresh
     */
    suggestPageRefresh() {
        const shouldRefresh = confirm(
            'A system error occurred. Would you like to refresh the page to reset the application?'
        );
        
        if (shouldRefresh) {
            window.location.reload();
        }
    }
    
    /**
     * Show detailed help dialog
     * @param {string} title - Help title
     * @param {Array} suggestions - Array of suggestions
     */
    showDetailedHelp(title, suggestions) {
        const helpText = `${title}:\n\n${suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
        
        // Try to create a better help dialog if possible
        if (document.body) {
            this.createHelpModal(title, suggestions);
        } else {
            alert(helpText);
        }
    }
    
    /**
     * Create help modal
     * @param {string} title - Modal title
     * @param {Array} suggestions - Array of suggestions
     */
    createHelpModal(title, suggestions) {
        // Remove existing modal if any
        const existingModal = document.getElementById('error-help-modal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Create modal
        const modal = document.createElement('div');
        modal.id = 'error-help-modal';
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
        modal.innerHTML = `
            <div class="bg-white rounded-lg p-6 max-w-md mx-4">
                <h3 class="text-lg font-semibold mb-4">${title}</h3>
                <ul class="space-y-2 mb-4">
                    ${suggestions.map(s => `<li class="text-sm">• ${s}</li>`).join('')}
                </ul>
                <button id="close-help-modal" class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded">
                    Got it
                </button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Add close handler
        document.getElementById('close-help-modal').addEventListener('click', () => {
            modal.remove();
        });
        
        // Close on backdrop click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
    
    /**
     * Get error statistics
     * @returns {Object} - Error statistics
     */
    getErrorStatistics() {
        const stats = {
            total: this.errorLog.length,
            byCategory: {},
            recent: this.errorLog.slice(-10),
            retryAttempts: this.retryAttempts.size
        };
        
        // Count by category
        this.errorLog.forEach(entry => {
            stats.byCategory[entry.category] = (stats.byCategory[entry.category] || 0) + 1;
        });
        
        return stats;
    }
    
    /**
     * Clear error log
     */
    clearErrorLog() {
        this.errorLog = [];
        this.retryAttempts.clear();
        console.log('Error log cleared');
    }
    
    /**
     * Export error log for debugging
     * @returns {string} - JSON string of error log
     */
    exportErrorLog() {
        return JSON.stringify({
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href,
            errors: this.errorLog,
            statistics: this.getErrorStatistics()
        }, null, 2);
    }
    
    /**
     * Wrapper for async operations with automatic error handling
     * @param {Function} operation - Async operation to execute
     * @param {string} category - Error category
     * @param {string} context - Operation context
     * @param {Object} options - Additional options
     */
    async executeWithErrorHandling(operation, category, context, options = {}) {
        try {
            return await operation();
        } catch (error) {
            await this.handleError(error, category, context, options.metadata);
            
            if (options.rethrow) {
                throw error;
            }
            
            return options.fallbackValue;
        }
    }
}

// Create global error handler instance
window.errorHandler = new ErrorHandler();