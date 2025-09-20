/**
 * AccessibilityManager - Comprehensive accessibility support
 */

class AccessibilityManager {
    constructor() {
        this.preferences = {
            highContrast: false,
            reducedMotion: false,
            largeText: false,
            screenReader: false,
            keyboardOnly: false,
            colorBlindFriendly: false
        };
        
        this.ariaLiveRegions = new Map();
        this.focusManager = null;
        this.keyboardNavigation = null;
        
        // Accessibility state
        this.currentFocus = null;
        this.focusHistory = [];
        this.skipLinks = [];
        
        this.initialize();
    }
    
    /**
     * Initialize accessibility manager
     */
    initialize() {
        console.log('Initializing Accessibility Manager...');
        
        // Detect user preferences
        this.detectUserPreferences();
        
        // Set up ARIA live regions
        this.setupAriaLiveRegions();
        
        // Initialize keyboard navigation
        this.initializeKeyboardNavigation();
        
        // Set up focus management
        this.setupFocusManagement();
        
        // Add accessibility enhancements
        this.addAccessibilityEnhancements();
        
        // Set up screen reader support
        this.setupScreenReaderSupport();
        
        // Apply initial accessibility settings
        this.applyAccessibilitySettings();
        
        console.log('Accessibility Manager initialized');
    }
    
    /**
     * Detect user accessibility preferences
     */
    detectUserPreferences() {
        // High contrast preference
        if (window.matchMedia && window.matchMedia('(prefers-contrast: high)').matches) {
            this.preferences.highContrast = true;
            console.log('High contrast mode detected');
        }
        
        // Reduced motion preference
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.preferences.reducedMotion = true;
            console.log('Reduced motion preference detected');
        }
        
        // Large text preference (approximation)
        if (window.matchMedia && window.matchMedia('(min-resolution: 2dppx)').matches) {
            this.preferences.largeText = true;
        }
        
        // Screen reader detection (heuristic)
        this.detectScreenReader();
        
        // Keyboard-only navigation detection
        this.detectKeyboardOnlyNavigation();
    }
    
    /**
     * Detect screen reader usage (heuristic)
     */
    detectScreenReader() {
        // Check for common screen reader indicators
        const indicators = [
            navigator.userAgent.includes('NVDA'),
            navigator.userAgent.includes('JAWS'),
            navigator.userAgent.includes('VoiceOver'),
            window.speechSynthesis && window.speechSynthesis.getVoices().length > 0,
            document.querySelector('[aria-live]') !== null
        ];
        
        this.preferences.screenReader = indicators.some(indicator => indicator);
        
        if (this.preferences.screenReader) {
            console.log('Screen reader usage detected');
        }
    }
    
    /**
     * Detect keyboard-only navigation
     */
    detectKeyboardOnlyNavigation() {
        let mouseUsed = false;
        let keyboardUsed = false;
        
        // Track mouse usage
        document.addEventListener('mousedown', () => {
            mouseUsed = true;
        }, { once: true });
        
        // Track keyboard usage
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') {
                keyboardUsed = true;
                
                // If keyboard used before mouse, likely keyboard-only
                if (!mouseUsed) {
                    this.preferences.keyboardOnly = true;
                    this.enableKeyboardOnlyMode();
                }
            }
        }, { once: true });
    }
    
    /**
     * Set up ARIA live regions for announcements
     */
    setupAriaLiveRegions() {
        // Create polite announcements region
        const politeRegion = this.createAriaLiveRegion('polite', 'status-announcements');
        this.ariaLiveRegions.set('polite', politeRegion);
        
        // Create assertive announcements region
        const assertiveRegion = this.createAriaLiveRegion('assertive', 'urgent-announcements');
        this.ariaLiveRegions.set('assertive', assertiveRegion);
        
        // Create gesture announcements region
        const gestureRegion = this.createAriaLiveRegion('polite', 'gesture-announcements');
        this.ariaLiveRegions.set('gestures', gestureRegion);
        
        console.log('ARIA live regions created');
    }
    
    /**
     * Create an ARIA live region
     * @param {string} politeness - 'polite' or 'assertive'
     * @param {string} id - Element ID
     * @returns {HTMLElement} - Created element
     */
    createAriaLiveRegion(politeness, id) {
        const region = document.createElement('div');
        region.id = id;
        region.setAttribute('aria-live', politeness);
        region.setAttribute('aria-atomic', 'true');
        region.setAttribute('role', 'status');
        region.style.position = 'absolute';
        region.style.left = '-10000px';
        region.style.width = '1px';
        region.style.height = '1px';
        region.style.overflow = 'hidden';
        
        document.body.appendChild(region);
        return region;
    }
    
    /**
     * Initialize keyboard navigation
     */
    initializeKeyboardNavigation() {
        this.keyboardNavigation = {
            focusableElements: [],
            currentIndex: -1,
            trapFocus: false
        };
        
        // Set up keyboard event handlers
        document.addEventListener('keydown', (e) => this.handleKeyboardNavigation(e));
        
        // Update focusable elements periodically
        this.updateFocusableElements();
        setInterval(() => this.updateFocusableElements(), 5000);
    }
    
    /**
     * Handle keyboard navigation
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleKeyboardNavigation(event) {
        switch (event.key) {
            case 'Tab':
                this.handleTabNavigation(event);
                break;
            case 'Escape':
                this.handleEscapeKey(event);
                break;
            case 'Enter':
            case ' ':
                this.handleActivation(event);
                break;
            case 'ArrowUp':
            case 'ArrowDown':
            case 'ArrowLeft':
            case 'ArrowRight':
                this.handleArrowNavigation(event);
                break;
        }
    }
    
    /**
     * Handle Tab navigation
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleTabNavigation(event) {
        if (this.keyboardNavigation.trapFocus) {
            event.preventDefault();
            
            const direction = event.shiftKey ? -1 : 1;
            this.moveFocus(direction);
        }
        
        // Track focus for keyboard-only detection
        this.trackFocus(event.target);
    }
    
    /**
     * Handle Escape key
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleEscapeKey(event) {
        // Close modals, clear errors, etc.
        const errorContainer = document.getElementById('errorContainer');
        if (errorContainer && !errorContainer.classList.contains('hidden')) {
            errorContainer.classList.add('hidden');
            event.preventDefault();
        }
        
        // Return focus to previous element
        if (this.focusHistory.length > 0) {
            const previousFocus = this.focusHistory.pop();
            if (previousFocus && previousFocus.focus) {
                previousFocus.focus();
            }
        }
    }
    
    /**
     * Handle activation (Enter/Space)
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleActivation(event) {
        const target = event.target;
        
        // Handle button activation
        if (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button') {
            if (!target.disabled) {
                target.click();
                event.preventDefault();
            }
        }
        
        // Handle checkbox/toggle activation
        if (target.type === 'checkbox') {
            // Let default behavior handle it
            return;
        }
    }
    
    /**
     * Handle arrow key navigation
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleArrowNavigation(event) {
        const target = event.target;
        
        // Handle slider controls
        if (target.type === 'range') {
            // Let default behavior handle it
            return;
        }
        
        // Handle custom navigation groups
        const navGroup = target.closest('[role=\"radiogroup\"], [role=\"tablist\"], [role=\"menu\"]');
        if (navGroup) {
            event.preventDefault();
            this.handleGroupNavigation(navGroup, event.key);
        }
    }
    
    /**
     * Handle navigation within groups
     * @param {HTMLElement} group - Navigation group
     * @param {string} key - Arrow key pressed
     */
    handleGroupNavigation(group, key) {
        const items = Array.from(group.querySelectorAll('[role=\"radio\"], [role=\"tab\"], [role=\"menuitem\"]'));
        const currentIndex = items.indexOf(document.activeElement);
        
        let newIndex;
        if (key === 'ArrowUp' || key === 'ArrowLeft') {
            newIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        } else {
            newIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        }
        
        if (items[newIndex]) {
            items[newIndex].focus();
        }
    }
    
    /**
     * Set up focus management
     */
    setupFocusManagement() {
        this.focusManager = {
            focusRing: true,
            focusTrapping: false,
            focusRestoration: true
        };
        
        // Track focus changes
        document.addEventListener('focusin', (e) => this.onFocusIn(e));
        document.addEventListener('focusout', (e) => this.onFocusOut(e));
        
        // Enhance focus visibility
        this.enhanceFocusVisibility();
    }
    
    /**
     * Handle focus in events
     * @param {FocusEvent} event - Focus event
     */
    onFocusIn(event) {
        this.currentFocus = event.target;
        this.trackFocus(event.target);
        
        // Announce focus changes for screen readers
        if (this.preferences.screenReader) {
            this.announceFocusChange(event.target);
        }
    }
    
    /**
     * Handle focus out events
     * @param {FocusEvent} event - Focus event
     */
    onFocusOut(event) {
        // Store previous focus for restoration
        if (this.focusManager.focusRestoration) {
            this.focusHistory.push(event.target);
            
            // Limit history size
            if (this.focusHistory.length > 10) {
                this.focusHistory.shift();
            }
        }
    }
    
    /**
     * Track focus for analytics and keyboard detection
     * @param {HTMLElement} element - Focused element
     */
    trackFocus(element) {
        if (element && element.tagName) {
            // This helps detect keyboard-only users
            this.preferences.keyboardOnly = true;
        }
    }
    
    /**
     * Announce focus changes for screen readers
     * @param {HTMLElement} element - Focused element
     */
    announceFocusChange(element) {
        if (!element) return;
        
        let announcement = '';
        
        // Get element description
        const label = element.getAttribute('aria-label') || 
                     element.getAttribute('title') || 
                     element.textContent?.trim() || 
                     element.placeholder;
        
        if (label) {
            const role = element.getAttribute('role') || element.tagName.toLowerCase();
            announcement = `${label}, ${role}`;
            
            // Add state information
            if (element.disabled) {
                announcement += ', disabled';
            }
            if (element.checked !== undefined) {
                announcement += element.checked ? ', checked' : ', unchecked';
            }
            if (element.getAttribute('aria-expanded')) {
                const expanded = element.getAttribute('aria-expanded') === 'true';
                announcement += expanded ? ', expanded' : ', collapsed';
            }
            
            this.announce(announcement, 'polite');
        }
    }
    
    /**
     * Enhance focus visibility
     */
    enhanceFocusVisibility() {
        const style = document.createElement('style');
        style.textContent = `
            /* Enhanced focus indicators */
            *:focus {
                outline: 3px solid #3b82f6 !important;
                outline-offset: 2px !important;
            }
            
            /* High contrast focus */
            @media (prefers-contrast: high) {
                *:focus {
                    outline: 4px solid #000000 !important;
                    outline-offset: 2px !important;
                    background-color: #ffff00 !important;
                    color: #000000 !important;
                }
            }
            
            /* Keyboard-only focus (hide mouse focus) */
            .keyboard-only *:focus:not(.focus-visible) {
                outline: none !important;
            }
            
            .keyboard-only *:focus-visible {
                outline: 3px solid #3b82f6 !important;
                outline-offset: 2px !important;
            }
            
            /* Skip links */
            .skip-link {
                position: absolute;
                top: -40px;
                left: 6px;
                background: #000;
                color: #fff;
                padding: 8px;
                text-decoration: none;
                z-index: 1000;
                border-radius: 4px;
            }
            
            .skip-link:focus {
                top: 6px;
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * Add accessibility enhancements to existing elements
     */
    addAccessibilityEnhancements() {
        // Add skip links
        this.addSkipLinks();
        
        // Enhance form elements
        this.enhanceFormElements();
        
        // Add ARIA labels where missing
        this.addMissingAriaLabels();
        
        // Enhance interactive elements
        this.enhanceInteractiveElements();
        
        // Add landmark roles
        this.addLandmarkRoles();
    }
    
    /**
     * Add skip links for keyboard navigation
     */
    addSkipLinks() {
        const skipLink = document.createElement('a');
        skipLink.href = '#main-content';
        skipLink.className = 'skip-link';
        skipLink.textContent = 'Skip to main content';
        skipLink.addEventListener('click', (e) => {
            e.preventDefault();
            const mainContent = document.getElementById('main-content') || 
                              document.querySelector('main') ||
                              document.querySelector('.container');
            if (mainContent) {
                mainContent.focus();
                mainContent.scrollIntoView();
            }
        });
        
        document.body.insertBefore(skipLink, document.body.firstChild);
        this.skipLinks.push(skipLink);
    }
    
    /**
     * Enhance form elements with accessibility features
     */
    enhanceFormElements() {
        // Enhance buttons
        document.querySelectorAll('button').forEach(button => {
            if (!button.getAttribute('aria-label') && !button.textContent.trim()) {
                button.setAttribute('aria-label', 'Button');
            }
        });
        
        // Enhance inputs
        document.querySelectorAll('input').forEach(input => {
            if (!input.getAttribute('aria-label') && !input.getAttribute('aria-labelledby')) {
                const label = input.placeholder || input.type || 'Input field';
                input.setAttribute('aria-label', label);
            }
            
            // Add required indicator
            if (input.required && !input.getAttribute('aria-required')) {
                input.setAttribute('aria-required', 'true');
            }
        });
        
        // Enhance checkboxes and radios
        document.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach(input => {
            if (!input.getAttribute('role')) {
                input.setAttribute('role', input.type);
            }
        });
    }
    
    /**
     * Add missing ARIA labels
     */
    addMissingAriaLabels() {
        // Video element
        const video = document.getElementById('videoElement');
        if (video && !video.getAttribute('aria-label')) {
            video.setAttribute('aria-label', 'Camera video feed for sign language recognition');
        }
        
        // Canvas element
        const canvas = document.getElementById('outputCanvas');
        if (canvas && !canvas.getAttribute('aria-label')) {
            canvas.setAttribute('aria-label', 'Hand landmark visualization overlay');
        }
        
        // Status indicators
        document.querySelectorAll('#cameraStatus, #modelStatus').forEach(status => {
            if (!status.getAttribute('aria-live')) {
                status.setAttribute('aria-live', 'polite');
            }
        });
    }
    
    /**
     * Enhance interactive elements
     */
    enhanceInteractiveElements() {
        // Add button role to clickable elements
        document.querySelectorAll('[onclick], .clickable').forEach(element => {
            if (!element.getAttribute('role') && element.tagName !== 'BUTTON') {
                element.setAttribute('role', 'button');
                element.setAttribute('tabindex', '0');
            }
        });
        
        // Enhance progress bars
        document.querySelectorAll('.confidence-bar').forEach(bar => {
            bar.setAttribute('role', 'progressbar');
            bar.setAttribute('aria-valuemin', '0');
            bar.setAttribute('aria-valuemax', '100');
            bar.setAttribute('aria-label', 'Gesture recognition confidence');
        });
    }
    
    /**
     * Add landmark roles for navigation
     */
    addLandmarkRoles() {
        // Main content area
        const container = document.querySelector('.container');
        if (container && !container.getAttribute('role')) {
            container.setAttribute('role', 'main');
            container.id = 'main-content';
        }
        
        // Header
        const header = document.querySelector('header');
        if (header && !header.getAttribute('role')) {
            header.setAttribute('role', 'banner');
        }
        
        // Navigation areas
        document.querySelectorAll('.controls, .settings').forEach(nav => {
            if (!nav.getAttribute('role')) {
                nav.setAttribute('role', 'region');
                nav.setAttribute('aria-label', 'Application controls');
            }
        });
    }
    
    /**
     * Set up screen reader support
     */
    setupScreenReaderSupport() {
        // Announce application ready state
        setTimeout(() => {
            this.announce('Sign Language Translator loaded and ready', 'polite');
        }, 2000);
        
        // Set up gesture announcements
        document.addEventListener('gestureRecognized', (e) => {
            const { gesture, confidence } = e.detail;
            const confidencePercent = Math.round(confidence * 100);
            this.announce(`Gesture recognized: ${gesture}, confidence ${confidencePercent} percent`, 'polite');
        });
        
        // Set up status announcements
        document.addEventListener('statusChange', (e) => {
            const { status, message } = e.detail;
            this.announce(`Status: ${message}`, status === 'error' ? 'assertive' : 'polite');
        });
    }
    
    /**
     * Apply accessibility settings based on preferences
     */
    applyAccessibilitySettings() {
        const body = document.body;
        
        // High contrast mode
        if (this.preferences.highContrast) {
            body.classList.add('high-contrast');
        }
        
        // Reduced motion
        if (this.preferences.reducedMotion) {
            body.classList.add('reduced-motion');
        }
        
        // Large text
        if (this.preferences.largeText) {
            body.classList.add('large-text');
        }
        
        // Keyboard-only mode
        if (this.preferences.keyboardOnly) {
            this.enableKeyboardOnlyMode();
        }
        
        // Screen reader optimizations
        if (this.preferences.screenReader) {
            body.classList.add('screen-reader');
        }
    }
    
    /**
     * Enable keyboard-only mode
     */
    enableKeyboardOnlyMode() {
        document.body.classList.add('keyboard-only');
        
        // Hide mouse cursor over interactive elements
        const style = document.createElement('style');
        style.textContent = `
            .keyboard-only button:hover,
            .keyboard-only input:hover,
            .keyboard-only [role="button"]:hover {
                cursor: default;
            }
        `;
        document.head.appendChild(style);
        
        console.log('Keyboard-only mode enabled');
    }
    
    /**
     * Update list of focusable elements
     */
    updateFocusableElements() {
        const focusableSelectors = [
            'button:not([disabled])',
            'input:not([disabled])',
            'select:not([disabled])',
            'textarea:not([disabled])',
            'a[href]',
            '[tabindex]:not([tabindex="-1"])',
            '[role="button"]:not([disabled])'
        ];
        
        this.keyboardNavigation.focusableElements = Array.from(
            document.querySelectorAll(focusableSelectors.join(', '))
        );
    }
    
    /**
     * Move focus in specified direction
     * @param {number} direction - 1 for forward, -1 for backward
     */
    moveFocus(direction) {
        const elements = this.keyboardNavigation.focusableElements;
        const currentIndex = elements.indexOf(document.activeElement);
        
        let newIndex = currentIndex + direction;
        
        if (newIndex >= elements.length) {
            newIndex = 0;
        } else if (newIndex < 0) {
            newIndex = elements.length - 1;
        }
        
        if (elements[newIndex]) {
            elements[newIndex].focus();
        }
    }
    
    /**
     * Announce message to screen readers
     * @param {string} message - Message to announce
     * @param {string} priority - 'polite' or 'assertive'
     */
    announce(message, priority = 'polite') {
        const region = this.ariaLiveRegions.get(priority) || this.ariaLiveRegions.get('polite');
        
        if (region) {
            // Clear previous message
            region.textContent = '';
            
            // Set new message after a brief delay
            setTimeout(() => {
                region.textContent = message;
            }, 100);
        }
        
        console.log(`Accessibility announcement (${priority}): ${message}`);
    }
    
    /**
     * Get accessibility status
     * @returns {Object} - Accessibility status
     */
    getAccessibilityStatus() {
        return {
            preferences: { ...this.preferences },
            focusableElements: this.keyboardNavigation.focusableElements.length,
            ariaLiveRegions: this.ariaLiveRegions.size,
            currentFocus: this.currentFocus?.tagName || null,
            skipLinksCount: this.skipLinks.length
        };
    }
    
    /**
     * Cleanup accessibility manager
     */
    cleanup() {
        // Remove event listeners
        document.removeEventListener('keydown', this.handleKeyboardNavigation);
        document.removeEventListener('focusin', this.onFocusIn);
        document.removeEventListener('focusout', this.onFocusOut);
        
        // Remove ARIA live regions
        this.ariaLiveRegions.forEach(region => {
            if (region.parentNode) {
                region.parentNode.removeChild(region);
            }
        });
        
        console.log('Accessibility Manager cleaned up');
    }
}