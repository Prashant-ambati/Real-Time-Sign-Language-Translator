/**
 * SystemTester - Comprehensive testing and debugging system
 */

class SystemTester {
    constructor() {
        this.testResults = [];
        this.performanceBaseline = {
            fps: { min: 15, target: 30, max: 60 },
            inferenceTime: { max: 100, target: 50 },
            memoryUsage: { warning: 70, critical: 85 },
            initTime: { max: 10000 } // 10 seconds
        };
        
        this.testCategories = {
            DEPENDENCIES: 'dependencies',
            CAMERA: 'camera',
            MODELS: 'models',
            PERFORMANCE: 'performance',
            UI: 'ui',
            ACCESSIBILITY: 'accessibility',
            INTEGRATION: 'integration'
        };
        
        this.isRunning = false;
        this.testStartTime = 0;
    }
    
    /**
     * Run comprehensive system tests
     */
    async runAllTests() {
        console.log('🧪 Starting comprehensive system tests...');
        this.isRunning = true;
        this.testStartTime = performance.now();
        this.testResults = [];
        
        try {
            // Test dependencies first
            await this.testDependencies();
            
            // Test camera system
            await this.testCameraSystem();
            
            // Test AI models
            await this.testAIModels();
            
            // Test performance
            await this.testPerformance();
            
            // Test UI components
            await this.testUIComponents();
            
            // Test accessibility
            await this.testAccessibility();
            
            // Test integration
            await this.testIntegration();
            
            // Generate report
            const report = this.generateTestReport();
            console.log('✅ System tests completed:', report);
            
            return report;
            
        } catch (error) {
            console.error('❌ System tests failed:', error);
            throw error;
        } finally {
            this.isRunning = false;
        }
    }
    
    /**
     * Test all dependencies
     */
    async testDependencies() {
        console.log('🔍 Testing dependencies...');
        
        const tests = [
            {
                name: 'MediaPipe Hands',
                test: () => typeof Hands !== 'undefined' || typeof window.Hands !== 'undefined',
                critical: true
            },
            {
                name: 'TensorFlow.js',
                test: () => typeof tf !== 'undefined',
                critical: true
            },
            {
                name: 'getUserMedia API',
                test: () => navigator.mediaDevices && navigator.mediaDevices.getUserMedia,
                critical: true
            },
            {
                name: 'WebGL Support',
                test: () => this.checkWebGLSupport(),
                critical: true
            },
            {
                name: 'Web Speech API',
                test: () => 'speechSynthesis' in window,
                critical: false
            },
            {
                name: 'Service Worker',
                test: () => 'serviceWorker' in navigator,
                critical: false
            },
            {
                name: 'IndexedDB',
                test: () => 'indexedDB' in window,
                critical: false
            },
            {
                name: 'Performance API',
                test: () => 'performance' in window && 'memory' in performance,
                critical: false
            }
        ];
        
        for (const test of tests) {
            try {
                const result = await test.test();
                this.addTestResult(this.testCategories.DEPENDENCIES, test.name, result, test.critical);
            } catch (error) {
                this.addTestResult(this.testCategories.DEPENDENCIES, test.name, false, test.critical, error.message);
            }
        }
    }
    
    /**
     * Test camera system
     */
    async testCameraSystem() {
        console.log('📹 Testing camera system...');
        
        try {
            // Test camera enumeration
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === 'videoinput');
            
            this.addTestResult(
                this.testCategories.CAMERA, 
                'Camera Devices Available', 
                videoDevices.length > 0, 
                true,
                `Found ${videoDevices.length} video devices`
            );
            
            // Test camera access (with timeout)
            try {
                const stream = await Promise.race([
                    navigator.mediaDevices.getUserMedia({ video: true, audio: false }),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('Camera access timeout')), 5000))
                ]);
                
                this.addTestResult(this.testCategories.CAMERA, 'Camera Access', true, true, 'Camera access granted');
                
                // Test video stream properties
                const videoTrack = stream.getVideoTracks()[0];
                const settings = videoTrack.getSettings();
                
                this.addTestResult(
                    this.testCategories.CAMERA, 
                    'Video Stream Quality', 
                    settings.width >= 320 && settings.height >= 240, 
                    false,
                    `Resolution: ${settings.width}x${settings.height}`
                );
                
                // Clean up
                stream.getTracks().forEach(track => track.stop());
                
            } catch (error) {
                this.addTestResult(this.testCategories.CAMERA, 'Camera Access', false, true, error.message);
            }
            
        } catch (error) {
            this.addTestResult(this.testCategories.CAMERA, 'Camera System', false, true, error.message);
        }
    }
    
    /**
     * Test AI models
     */
    async testAIModels() {
        console.log('🧠 Testing AI models...');
        
        try {
            // Test TensorFlow.js backend
            await tf.ready();
            const backend = tf.getBackend();
            
            this.addTestResult(
                this.testCategories.MODELS, 
                'TensorFlow.js Backend', 
                backend === 'webgl' || backend === 'cpu', 
                true,
                `Backend: ${backend}`
            );
            
            // Test MediaPipe Hands initialization
            try {
                const HandsConstructor = typeof Hands !== 'undefined' ? Hands : window.Hands;
                const hands = new HandsConstructor({
                    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
                });
                
                hands.setOptions({
                    maxNumHands: 1,
                    modelComplexity: 0,
                    minDetectionConfidence: 0.5,
                    minTrackingConfidence: 0.5
                });
                
                this.addTestResult(this.testCategories.MODELS, 'MediaPipe Hands', true, true, 'MediaPipe initialized');
                
            } catch (error) {
                this.addTestResult(this.testCategories.MODELS, 'MediaPipe Hands', false, true, error.message);
            }
            
            // Test gesture classifier model creation
            try {
                const model = tf.sequential({
                    layers: [
                        tf.layers.dense({ inputShape: [63], units: 32, activation: 'relu' }),
                        tf.layers.dense({ units: 16, activation: 'relu' }),
                        tf.layers.dense({ units: 10, activation: 'softmax' })
                    ]
                });
                
                model.compile({
                    optimizer: 'adam',
                    loss: 'categoricalCrossentropy',
                    metrics: ['accuracy']
                });
                
                // Test prediction
                const input = tf.randomNormal([1, 63]);
                const prediction = model.predict(input);
                
                this.addTestResult(
                    this.testCategories.MODELS, 
                    'Gesture Classifier', 
                    prediction.shape[1] === 10, 
                    true,
                    'Model created and tested'
                );
                
                // Clean up
                input.dispose();
                prediction.dispose();
                model.dispose();
                
            } catch (error) {
                this.addTestResult(this.testCategories.MODELS, 'Gesture Classifier', false, true, error.message);
            }
            
        } catch (error) {
            this.addTestResult(this.testCategories.MODELS, 'AI Models', false, true, error.message);
        }
    }
    
    /**
     * Test performance
     */
    async testPerformance() {
        console.log('⚡ Testing performance...');
        
        try {
            // Test memory usage
            if (performance.memory) {
                const memoryUsage = (performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100;
                
                this.addTestResult(
                    this.testCategories.PERFORMANCE, 
                    'Memory Usage', 
                    memoryUsage < this.performanceBaseline.memoryUsage.warning, 
                    false,
                    `${Math.round(memoryUsage)}% used`
                );
            }
            
            // Test frame processing performance
            const frameProcessingTimes = [];
            for (let i = 0; i < 10; i++) {
                const start = performance.now();
                
                // Simulate frame processing
                const canvas = document.createElement('canvas');
                canvas.width = 640;
                canvas.height = 480;
                const ctx = canvas.getContext('2d');
                const imageData = ctx.createImageData(640, 480);
                
                const end = performance.now();
                frameProcessingTimes.push(end - start);
            }
            
            const avgFrameTime = frameProcessingTimes.reduce((a, b) => a + b) / frameProcessingTimes.length;
            const estimatedFPS = 1000 / avgFrameTime;
            
            this.addTestResult(
                this.testCategories.PERFORMANCE, 
                'Frame Processing', 
                estimatedFPS >= this.performanceBaseline.fps.min, 
                false,
                `Estimated FPS: ${Math.round(estimatedFPS)}`
            );
            
            // Test TensorFlow.js performance
            const tensorOps = [];
            for (let i = 0; i < 5; i++) {
                const start = performance.now();
                
                const a = tf.randomNormal([100, 100]);
                const b = tf.randomNormal([100, 100]);
                const c = tf.matMul(a, b);
                await c.data();
                
                const end = performance.now();
                tensorOps.push(end - start);
                
                a.dispose();
                b.dispose();
                c.dispose();
            }
            
            const avgTensorTime = tensorOps.reduce((a, b) => a + b) / tensorOps.length;
            
            this.addTestResult(
                this.testCategories.PERFORMANCE, 
                'TensorFlow.js Performance', 
                avgTensorTime < 100, 
                false,
                `Avg tensor op: ${Math.round(avgTensorTime)}ms`
            );
            
        } catch (error) {
            this.addTestResult(this.testCategories.PERFORMANCE, 'Performance Tests', false, false, error.message);
        }
    }
    
    /**
     * Test UI components
     */
    async testUIComponents() {
        console.log('🎨 Testing UI components...');
        
        const requiredElements = [
            'startButton', 'stopButton', 'speechToggle', 'videoElement', 
            'outputCanvas', 'gestureText', 'confidenceScore', 'confidenceBar',
            'fpsCounter', 'inferenceTime', 'cameraStatus', 'modelStatus'
        ];
        
        for (const elementId of requiredElements) {
            const element = document.getElementById(elementId);
            this.addTestResult(
                this.testCategories.UI, 
                `Element: ${elementId}`, 
                !!element, 
                true,
                element ? 'Found' : 'Missing'
            );
        }
        
        // Test responsive design
        const viewport = document.querySelector('meta[name="viewport"]');
        this.addTestResult(
            this.testCategories.UI, 
            'Responsive Viewport', 
            !!viewport, 
            false,
            viewport ? 'Viewport meta tag present' : 'Missing viewport meta tag'
        );
        
        // Test CSS animations
        const hasAnimations = document.querySelector('style')?.textContent.includes('@keyframes');
        this.addTestResult(
            this.testCategories.UI, 
            'CSS Animations', 
            hasAnimations, 
            false,
            hasAnimations ? 'Animations defined' : 'No animations found'
        );
    }
    
    /**
     * Test accessibility features
     */
    async testAccessibility() {
        console.log('♿ Testing accessibility...');
        
        // Test ARIA labels
        const buttonsWithAria = document.querySelectorAll('button[aria-label]').length;
        this.addTestResult(
            this.testCategories.ACCESSIBILITY, 
            'ARIA Labels', 
            buttonsWithAria > 0, 
            false,
            `${buttonsWithAria} buttons with ARIA labels`
        );
        
        // Test live regions
        const liveRegions = document.querySelectorAll('[aria-live]').length;
        this.addTestResult(
            this.testCategories.ACCESSIBILITY, 
            'Live Regions', 
            liveRegions > 0, 
            false,
            `${liveRegions} live regions found`
        );
        
        // Test keyboard navigation
        const focusableElements = document.querySelectorAll('button, input, [tabindex]').length;
        this.addTestResult(
            this.testCategories.ACCESSIBILITY, 
            'Focusable Elements', 
            focusableElements > 0, 
            false,
            `${focusableElements} focusable elements`
        );
        
        // Test color contrast (basic check)
        const hasHighContrastSupport = document.querySelector('style')?.textContent.includes('prefers-contrast');
        this.addTestResult(
            this.testCategories.ACCESSIBILITY, 
            'High Contrast Support', 
            hasHighContrastSupport, 
            false,
            hasHighContrastSupport ? 'High contrast media query found' : 'No high contrast support'
        );
        
        // Test reduced motion support
        const hasReducedMotionSupport = document.querySelector('style')?.textContent.includes('prefers-reduced-motion');
        this.addTestResult(
            this.testCategories.ACCESSIBILITY, 
            'Reduced Motion Support', 
            hasReducedMotionSupport, 
            false,
            hasReducedMotionSupport ? 'Reduced motion media query found' : 'No reduced motion support'
        );
    }
    
    /**
     * Test integration between components
     */
    async testIntegration() {
        console.log('🔗 Testing integration...');
        
        // Test global app object
        const hasGlobalApp = typeof window.app !== 'undefined';
        this.addTestResult(
            this.testCategories.INTEGRATION, 
            'Global App Object', 
            hasGlobalApp, 
            true,
            hasGlobalApp ? 'App object available' : 'App object missing'
        );
        
        // Test error handler
        const hasErrorHandler = typeof window.errorHandler !== 'undefined';
        this.addTestResult(
            this.testCategories.INTEGRATION, 
            'Error Handler', 
            hasErrorHandler, 
            false,
            hasErrorHandler ? 'Error handler available' : 'Error handler missing'
        );
        
        // Test health monitor
        const hasHealthMonitor = typeof window.healthMonitor !== 'undefined';
        this.addTestResult(
            this.testCategories.INTEGRATION, 
            'Health Monitor', 
            hasHealthMonitor, 
            false,
            hasHealthMonitor ? 'Health monitor available' : 'Health monitor missing'
        );
        
        // Test event system
        try {
            const testEvent = new CustomEvent('test:integration');
            document.dispatchEvent(testEvent);
            
            this.addTestResult(
                this.testCategories.INTEGRATION, 
                'Event System', 
                true, 
                false,
                'Custom events working'
            );
        } catch (error) {
            this.addTestResult(
                this.testCategories.INTEGRATION, 
                'Event System', 
                false, 
                false,
                error.message
            );
        }
    }
    
    /**
     * Check WebGL support
     */
    checkWebGLSupport() {
        try {
            const canvas = document.createElement('canvas');
            return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
        } catch (e) {
            return false;
        }
    }
    
    /**
     * Add test result
     */
    addTestResult(category, name, passed, critical, details = '') {
        const result = {
            category,
            name,
            passed,
            critical,
            details,
            timestamp: Date.now()
        };
        
        this.testResults.push(result);
        
        const status = passed ? '✅' : (critical ? '❌' : '⚠️');
        console.log(`${status} ${category}: ${name} - ${details}`);
    }
    
    /**
     * Generate comprehensive test report
     */
    generateTestReport() {
        const totalTime = performance.now() - this.testStartTime;
        const totalTests = this.testResults.length;
        const passedTests = this.testResults.filter(r => r.passed).length;
        const criticalFailures = this.testResults.filter(r => !r.passed && r.critical).length;
        const warnings = this.testResults.filter(r => !r.passed && !r.critical).length;
        
        const report = {
            summary: {
                totalTests,
                passedTests,
                failedTests: totalTests - passedTests,
                criticalFailures,
                warnings,
                successRate: Math.round((passedTests / totalTests) * 100),
                totalTime: Math.round(totalTime)
            },
            categories: {},
            recommendations: [],
            status: criticalFailures === 0 ? (warnings === 0 ? 'EXCELLENT' : 'GOOD') : 'NEEDS_ATTENTION'
        };
        
        // Group results by category
        Object.values(this.testCategories).forEach(category => {
            const categoryResults = this.testResults.filter(r => r.category === category);
            report.categories[category] = {
                total: categoryResults.length,
                passed: categoryResults.filter(r => r.passed).length,
                failed: categoryResults.filter(r => !r.passed).length,
                results: categoryResults
            };
        });
        
        // Generate recommendations
        this.generateRecommendations(report);
        
        return report;
    }
    
    /**
     * Generate recommendations based on test results
     */
    generateRecommendations(report) {
        const failedTests = this.testResults.filter(r => !r.passed);
        
        failedTests.forEach(test => {
            switch (test.category) {
                case this.testCategories.DEPENDENCIES:
                    if (test.name === 'WebGL Support') {
                        report.recommendations.push('Enable hardware acceleration in browser settings for better performance');
                    } else if (test.name === 'MediaPipe Hands') {
                        report.recommendations.push('Check internet connection and try refreshing the page');
                    }
                    break;
                    
                case this.testCategories.CAMERA:
                    if (test.name === 'Camera Access') {
                        report.recommendations.push('Grant camera permissions and ensure no other apps are using the camera');
                    }
                    break;
                    
                case this.testCategories.PERFORMANCE:
                    if (test.name === 'Memory Usage') {
                        report.recommendations.push('Close other browser tabs to free up memory');
                    } else if (test.name === 'Frame Processing') {
                        report.recommendations.push('Consider using a more powerful device or reducing video quality');
                    }
                    break;
                    
                case this.testCategories.ACCESSIBILITY:
                    report.recommendations.push('Consider improving accessibility features for better user experience');
                    break;
            }
        });
        
        // General recommendations
        if (report.summary.criticalFailures > 0) {
            report.recommendations.push('Address critical failures before using the application');
        }
        
        if (report.summary.warnings > 2) {
            report.recommendations.push('Consider addressing warnings for optimal experience');
        }
    }
    
    /**
     * Run performance stress test
     */
    async runStressTest(duration = 30000) {
        console.log('🔥 Running performance stress test...');
        
        const results = {
            fps: [],
            memory: [],
            inferenceTime: [],
            errors: []
        };
        
        const startTime = performance.now();
        const endTime = startTime + duration;
        
        while (performance.now() < endTime) {
            try {
                // Simulate heavy computation
                const start = performance.now();
                
                // Create and process tensors
                const tensor = tf.randomNormal([100, 100]);
                const result = tf.matMul(tensor, tensor);
                await result.data();
                
                const inferenceTime = performance.now() - start;
                results.inferenceTime.push(inferenceTime);
                
                // Track memory
                if (performance.memory) {
                    const memoryUsage = (performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100;
                    results.memory.push(memoryUsage);
                }
                
                // Clean up
                tensor.dispose();
                result.dispose();
                
                // Simulate frame rate
                await new Promise(resolve => requestAnimationFrame(resolve));
                
            } catch (error) {
                results.errors.push(error.message);
            }
        }
        
        return {
            duration: performance.now() - startTime,
            avgInferenceTime: results.inferenceTime.reduce((a, b) => a + b, 0) / results.inferenceTime.length,
            maxMemoryUsage: Math.max(...results.memory),
            errorCount: results.errors.length,
            samples: results.inferenceTime.length
        };
    }
}

// Create global system tester
window.systemTester = new SystemTester();