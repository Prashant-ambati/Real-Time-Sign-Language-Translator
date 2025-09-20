/**
 * MobileManager - Mobile and touch device optimizations
 */

class MobileManager {
    constructor() {
        this.isMobile = false;
        this.isTablet = false;
        this.isTouchDevice = false;
        this.orientation = 'landscape';
        this.screenSize = { width: 0, height: 0 };
        
        // Mobile-specific settings
        this.mobileSettings = {
            reducedFrameRate: false,
            touchOptimizations: false,
            batteryOptimizations: false,
            networkOptimizations: false
        };
        
        // Touch handling
        this.touchStartTime = 0;
        this.touchStartPos = { x: 0, y: 0 };
        this.gestureThreshold = 10; // pixels
        
        // Performance monitoring
        this.performanceMode = 'auto'; // 'auto', 'performance', 'battery'
        this.batteryLevel = 1;
        this.isCharging = true;
        
        this.initialize();
    }
    
    /**
     * Initialize mobile manager
     */
    initialize() {
        console.log('Initializing Mobile Manager...');
        
        // Detect device type
        this.detectDeviceType();
        
        // Set up responsive handlers
        this.setupResponsiveHandlers();
        
        // Set up touch handlers
        this.setupTouchHandlers();
        
        // Set up orientation handlers
        this.setupOrientationHandlers();
        
        // Set up battery monitoring
        this.setupBatteryMonitoring();
        
        // Apply mobile optimizations
        this.applyMobileOptimizations();
        
        // Set up performance monitoring
        this.setupPerformanceMonitoring();
        
        console.log(`Mobile Manager initialized - Device: ${this.getDeviceType()}`);
    }
    
    /**
     * Detect device type and capabilities
     */
    detectDeviceType() {
        const userAgent = navigator.userAgent.toLowerCase();
        const screenWidth = window.screen.width;
        const screenHeight = window.screen.height;
        
        // Detect mobile devices
        this.isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent) ||
                       (screenWidth <= 768 && 'ontouchstart' in window);
        
        // Detect tablets
        this.isTablet = /ipad|android(?!.*mobile)/i.test(userAgent) ||
                       (screenWidth >= 768 && screenWidth <= 1024 && 'ontouchstart' in window);
        
        // Detect touch capability
        this.isTouchDevice = 'ontouchstart' in window || 
                           navigator.maxTouchPoints > 0 || 
                           navigator.msMaxTouchPoints > 0;
        
        // Update screen size
        this.updateScreenSize();
        
        console.log(`Device detection: Mobile=${this.isMobile}, Tablet=${this.isTablet}, Touch=${this.isTouchDevice}`);
    }
    
    /**
     * Update screen size information
     */
    updateScreenSize() {
        this.screenSize = {
            width: window.innerWidth,
            height: window.innerHeight,
            availWidth: window.screen.availWidth,
            availHeight: window.screen.availHeight,
            pixelRatio: window.devicePixelRatio || 1
        };
        
        // Determine orientation
        this.orientation = this.screenSize.width > this.screenSize.height ? 'landscape' : 'portrait';
    }
    
    /**
     * Set up responsive event handlers
     */
    setupResponsiveHandlers() {
        // Window resize handler
        window.addEventListener('resize', () => {
            this.handleResize();
        });
        
        // Viewport change handler (mobile browsers)
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                this.handleOrientationChange();
            }, 100); // Delay to allow browser to update
        });
        
        // Visual viewport API (if supported)
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', () => {
                this.handleViewportResize();
            });
        }
    }
    
    /**
     * Handle window resize
     */
    handleResize() {
        const oldSize = { ...this.screenSize };
        this.updateScreenSize();
        
        // Check if significant size change
        const widthChange = Math.abs(this.screenSize.width - oldSize.width);
        const heightChange = Math.abs(this.screenSize.height - oldSize.height);
        
        if (widthChange > 50 || heightChange > 50) {
            console.log(`Screen size changed: ${this.screenSize.width}x${this.screenSize.height}`);
            this.applyResponsiveOptimizations();
        }
        
        // Dispatch custom event
        const event = new CustomEvent('mobileResize', {
            detail: { 
                screenSize: this.screenSize,
                orientation: this.orientation,
                isMobile: this.isMobile
            }
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Set up touch event handlers
     */
    setupTouchHandlers() {
        if (!this.isTouchDevice) return;
        
        // Prevent default touch behaviors that interfere with app
        document.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
        document.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        document.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
        
        // Prevent zoom on double tap
        let lastTouchEnd = 0;
        document.addEventListener('touchend', (e) => {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) {
                e.preventDefault();
            }
            lastTouchEnd = now;
        }, false);
        
        // Prevent context menu on long press
        document.addEventListener('contextmenu', (e) => {
            if (this.isTouchDevice) {
                e.preventDefault();
            }
        });
    }
    
    /**
     * Handle touch start
     * @param {TouchEvent} event - Touch event
     */
    handleTouchStart(event) {
        this.touchStartTime = Date.now();
        
        if (event.touches.length === 1) {
            const touch = event.touches[0];
            this.touchStartPos = { x: touch.clientX, y: touch.clientY };
        }
        
        // Prevent scrolling on video area
        const videoContainer = document.querySelector('.video-container');
        if (videoContainer && videoContainer.contains(event.target)) {
            event.preventDefault();
        }
    }
    
    /**
     * Handle touch move
     * @param {TouchEvent} event - Touch event
     */
    handleTouchMove(event) {
        // Prevent scrolling on video area
        const videoContainer = document.querySelector('.video-container');
        if (videoContainer && videoContainer.contains(event.target)) {
            event.preventDefault();
        }
        
        // Handle gesture recognition area
        if (event.touches.length === 1) {
            const touch = event.touches[0];
            const deltaX = Math.abs(touch.clientX - this.touchStartPos.x);
            const deltaY = Math.abs(touch.clientY - this.touchStartPos.y);
            
            // If significant movement, it's not a tap
            if (deltaX > this.gestureThreshold || deltaY > this.gestureThreshold) {
                this.touchStartTime = 0; // Cancel tap
            }
        }
    }
    
    /**
     * Handle touch end
     * @param {TouchEvent} event - Touch event
     */
    handleTouchEnd(event) {
        const touchDuration = Date.now() - this.touchStartTime;
        
        // Handle tap gestures
        if (touchDuration > 0 && touchDuration < 500) {
            this.handleTap(event);
        }
        
        this.touchStartTime = 0;
    }
    
    /**
     * Handle tap gesture
     * @param {TouchEvent} event - Touch event
     */
    handleTap(event) {
        // Add visual feedback for taps
        const target = event.target.closest('button, input, [role="button"]');
        if (target) {
            this.addTapFeedback(target);
        }
    }
    
    /**
     * Add visual feedback for tap
     * @param {HTMLElement} element - Tapped element
     */
    addTapFeedback(element) {
        element.style.transform = 'scale(0.95)';
        element.style.transition = 'transform 0.1s ease';
        
        setTimeout(() => {
            element.style.transform = '';
            element.style.transition = '';
        }, 100);
    }
    
    /**
     * Set up orientation change handlers
     */
    setupOrientationHandlers() {
        // Screen orientation API (if supported)
        if (screen.orientation) {
            screen.orientation.addEventListener('change', () => {
                this.handleOrientationChange();
            });
        }
    }
    
    /**
     * Handle orientation change
     */
    handleOrientationChange() {
        const oldOrientation = this.orientation;
        this.updateScreenSize();
        
        if (this.orientation !== oldOrientation) {
            console.log(`Orientation changed to: ${this.orientation}`);
            
            // Apply orientation-specific optimizations
            this.applyOrientationOptimizations();
            
            // Dispatch custom event
            const event = new CustomEvent('orientationChange', {
                detail: { 
                    orientation: this.orientation,
                    screenSize: this.screenSize
                }
            });
            document.dispatchEvent(event);
        }
    }
    
    /**
     * Set up battery monitoring
     */
    async setupBatteryMonitoring() {
        if ('getBattery' in navigator) {
            try {
                const battery = await navigator.getBattery();
                
                this.batteryLevel = battery.level;
                this.isCharging = battery.charging;
                
                // Listen for battery changes
                battery.addEventListener('levelchange', () => {
                    this.batteryLevel = battery.level;
                    this.adjustPerformanceForBattery();
                });
                
                battery.addEventListener('chargingchange', () => {
                    this.isCharging = battery.charging;
                    this.adjustPerformanceForBattery();
                });
                
                console.log(`Battery: ${Math.round(this.batteryLevel * 100)}%, Charging: ${this.isCharging}`);
                
            } catch (error) {
                console.warn('Battery API not available:', error);
            }
        }
    }
    
    /**
     * Adjust performance based on battery level
     */
    adjustPerformanceForBattery() {
        const batteryPercent = this.batteryLevel * 100;
        
        // Enable battery optimizations when battery is low
        if (batteryPercent < 20 && !this.isCharging) {
            this.enableBatteryOptimizations();
        } else if (batteryPercent > 50 || this.isCharging) {
            this.disableBatteryOptimizations();
        }
    }
    
    /**
     * Enable battery optimization mode
     */
    enableBatteryOptimizations() {
        if (this.mobileSettings.batteryOptimizations) return;
        
        console.log('Enabling battery optimizations');
        this.mobileSettings.batteryOptimizations = true;
        
        // Reduce frame rate
        this.setPerformanceMode('battery');
        
        // Dispatch event for other components
        const event = new CustomEvent('batteryOptimization', {
            detail: { enabled: true, batteryLevel: this.batteryLevel }
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Disable battery optimization mode
     */
    disableBatteryOptimizations() {
        if (!this.mobileSettings.batteryOptimizations) return;
        
        console.log('Disabling battery optimizations');
        this.mobileSettings.batteryOptimizations = false;
        
        // Restore normal performance
        this.setPerformanceMode('auto');
        
        // Dispatch event for other components
        const event = new CustomEvent('batteryOptimization', {
            detail: { enabled: false, batteryLevel: this.batteryLevel }
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Apply mobile-specific optimizations
     */
    applyMobileOptimizations() {
        if (!this.isMobile && !this.isTablet) return;
        
        console.log('Applying mobile optimizations');
        
        // Add mobile class to body
        document.body.classList.add('mobile-device');
        
        if (this.isTouchDevice) {
            document.body.classList.add('touch-device');
        }
        
        // Prevent zoom
        this.preventZoom();
        
        // Optimize viewport
        this.optimizeViewport();
        
        // Apply touch optimizations
        this.applyTouchOptimizations();
        
        // Set initial performance mode
        this.setPerformanceMode('auto');
    }
    
    /**
     * Prevent unwanted zoom
     */
    preventZoom() {
        // Update viewport meta tag
        let viewport = document.querySelector('meta[name="viewport"]');
        if (!viewport) {
            viewport = document.createElement('meta');
            viewport.name = 'viewport';
            document.head.appendChild(viewport);
        }
        
        viewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';
    }
    
    /**
     * Optimize viewport for mobile
     */
    optimizeViewport() {
        // Add CSS for safe areas
        const style = document.createElement('style');
        style.textContent = `
            /* Mobile viewport optimizations */
            html, body {
                overflow-x: hidden;
                -webkit-overflow-scrolling: touch;
            }
            
            /* Prevent text size adjustment */
            html {
                -webkit-text-size-adjust: 100%;
                -ms-text-size-adjust: 100%;
            }
            
            /* Smooth scrolling on mobile */
            * {
                -webkit-overflow-scrolling: touch;
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * Apply touch-specific optimizations
     */
    applyTouchOptimizations() {
        if (!this.isTouchDevice) return;
        
        this.mobileSettings.touchOptimizations = true;
        
        // Add touch-specific CSS
        const style = document.createElement('style');
        style.textContent = `
            /* Touch optimizations */
            button, input, select, textarea {
                -webkit-appearance: none;
                border-radius: 8px;
            }
            
            /* Remove tap highlight */
            * {
                -webkit-tap-highlight-color: transparent;
                -webkit-touch-callout: none;
                -webkit-user-select: none;
                -khtml-user-select: none;
                -moz-user-select: none;
                -ms-user-select: none;
                user-select: none;
            }
            
            /* Allow text selection where needed */
            input, textarea, [contenteditable] {
                -webkit-user-select: text;
                -khtml-user-select: text;
                -moz-user-select: text;
                -ms-user-select: text;
                user-select: text;
            }
            
            /* Touch-friendly scrollbars */
            ::-webkit-scrollbar {
                width: 8px;
                height: 8px;
            }
            
            ::-webkit-scrollbar-thumb {
                background: rgba(0,0,0,0.3);
                border-radius: 4px;
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * Apply responsive optimizations
     */
    applyResponsiveOptimizations() {
        // Adjust UI based on screen size
        if (this.screenSize.width < 480) {
            document.body.classList.add('small-screen');
        } else {
            document.body.classList.remove('small-screen');
        }
        
        if (this.screenSize.width < 768) {
            document.body.classList.add('mobile-layout');
        } else {
            document.body.classList.remove('mobile-layout');
        }
    }
    
    /**
     * Apply orientation-specific optimizations
     */
    applyOrientationOptimizations() {
        document.body.classList.remove('portrait', 'landscape');
        document.body.classList.add(this.orientation);
        
        // Adjust video container for orientation
        const videoContainer = document.querySelector('.video-container');
        if (videoContainer) {
            if (this.orientation === 'portrait' && this.isMobile) {
                videoContainer.style.maxHeight = '40vh';
            } else {
                videoContainer.style.maxHeight = '';
            }
        }
    }
    
    /**
     * Set performance mode
     * @param {string} mode - 'auto', 'performance', 'battery'
     */
    setPerformanceMode(mode) {
        this.performanceMode = mode;
        
        const settings = {
            auto: { frameRate: 30, quality: 'high' },
            performance: { frameRate: 30, quality: 'high' },
            battery: { frameRate: 15, quality: 'medium' }
        };
        
        const config = settings[mode] || settings.auto;
        
        // Dispatch performance mode change
        const event = new CustomEvent('performanceModeChange', {
            detail: { mode, config }
        });
        document.dispatchEvent(event);
        
        console.log(`Performance mode set to: ${mode}`);
    }
    
    /**
     * Set up performance monitoring
     */
    setupPerformanceMonitoring() {
        // Monitor frame rate and adjust accordingly
        setInterval(() => {
            this.monitorPerformance();
        }, 5000); // Check every 5 seconds
    }
    
    /**
     * Monitor performance and adjust settings
     */
    monitorPerformance() {
        // Get performance metrics if available
        if (window.app && window.app.videoStreamManager) {
            const metrics = window.app.videoStreamManager.getPerformanceMetrics();
            
            // Auto-adjust based on performance
            if (this.performanceMode === 'auto') {
                if (metrics.currentFps < 20 && !this.mobileSettings.reducedFrameRate) {
                    this.enableReducedFrameRate();
                } else if (metrics.currentFps > 25 && this.mobileSettings.reducedFrameRate) {
                    this.disableReducedFrameRate();
                }
            }
        }
    }
    
    /**
     * Enable reduced frame rate for performance
     */
    enableReducedFrameRate() {
        this.mobileSettings.reducedFrameRate = true;
        console.log('Enabled reduced frame rate for mobile performance');
        
        // Notify video stream manager
        const event = new CustomEvent('mobileOptimization', {
            detail: { reducedFrameRate: true }
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Disable reduced frame rate
     */
    disableReducedFrameRate() {
        this.mobileSettings.reducedFrameRate = false;
        console.log('Disabled reduced frame rate');
        
        // Notify video stream manager
        const event = new CustomEvent('mobileOptimization', {
            detail: { reducedFrameRate: false }
        });
        document.dispatchEvent(event);
    }
    
    /**
     * Get device type string
     * @returns {string} - Device type
     */
    getDeviceType() {
        if (this.isMobile) return 'mobile';
        if (this.isTablet) return 'tablet';
        return 'desktop';
    }
    
    /**
     * Get mobile status
     * @returns {Object} - Mobile status
     */
    getMobileStatus() {
        return {
            isMobile: this.isMobile,
            isTablet: this.isTablet,
            isTouchDevice: this.isTouchDevice,
            orientation: this.orientation,
            screenSize: this.screenSize,
            batteryLevel: this.batteryLevel,
            isCharging: this.isCharging,
            performanceMode: this.performanceMode,
            settings: { ...this.mobileSettings }
        };
    }
    
    /**
     * Cleanup mobile manager
     */
    cleanup() {
        // Remove event listeners
        window.removeEventListener('resize', this.handleResize);
        window.removeEventListener('orientationchange', this.handleOrientationChange);
        
        if (window.visualViewport) {
            window.visualViewport.removeEventListener('resize', this.handleViewportResize);
        }
        
        console.log('Mobile Manager cleaned up');
    }
}