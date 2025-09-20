/**
 * ModelValidator - Comprehensive model testing and validation system
 */

class ModelValidator {
    constructor() {
        this.validationResults = [];
        this.benchmarkData = [];
        this.testGestures = [
            'Hello', 'Yes', 'No', 'Thank You', 'Please',
            'A', 'B', 'C', 'D', 'E'
        ];
        
        this.validationMetrics = {
            accuracy: 0,
            precision: {},
            recall: {},
            f1Score: {},
            confusionMatrix: {},
            inferenceTime: [],
            memoryUsage: []
        };
    }
    
    /**
     * Run comprehensive model validation
     */
    async validateModel(gestureClassifier) {
        console.log('🔬 Starting comprehensive model validation...');
        
        if (!gestureClassifier || !gestureClassifier.isModelLoaded) {
            throw new Error('Gesture classifier not available or model not loaded');
        }
        
        try {
            // Test model architecture
            await this.validateModelArchitecture(gestureClassifier);
            
            // Test inference performance
            await this.validateInferencePerformance(gestureClassifier);
            
            // Test gesture recognition accuracy
            await this.validateGestureAccuracy(gestureClassifier);
            
            // Test edge cases
            await this.validateEdgeCases(gestureClassifier);
            
            // Test temporal consistency
            await this.validateTemporalConsistency(gestureClassifier);
            
            // Generate validation report
            const report = this.generateValidationReport();
            console.log('✅ Model validation completed:', report);
            
            return report;
            
        } catch (error) {
            console.error('❌ Model validation failed:', error);
            throw error;
        }
    }
    
    /**
     * Validate model architecture
     */
    async validateModelArchitecture(gestureClassifier) {
        console.log('🏗️ Validating model architecture...');
        
        const model = gestureClassifier.model;
        
        // Check model structure
        const layers = model.layers;
        const inputShape = model.inputs[0].shape;
        const outputShape = model.outputs[0].shape;
        
        this.addValidationResult('Architecture', 'Layer Count', layers.length >= 3, 
            `Model has ${layers.length} layers`);
        
        this.addValidationResult('Architecture', 'Input Shape', inputShape.length >= 2,
            `Input shape: [${inputShape.slice(1).join(', ')}]`);
        
        this.addValidationResult('Architecture', 'Output Shape', 
            outputShape[1] === gestureClassifier.gestureLabels.length,
            `Output classes: ${outputShape[1]}, Expected: ${gestureClassifier.gestureLabels.length}`);
        
        // Check for proper activation functions
        const hasReLU = layers.some(layer => layer.activation && layer.activation.name === 'relu');
        const hasSoftmax = layers.some(layer => layer.activation && layer.activation.name === 'softmax');
        
        this.addValidationResult('Architecture', 'ReLU Activation', hasReLU,
            hasReLU ? 'ReLU activation found' : 'No ReLU activation found');
        
        this.addValidationResult('Architecture', 'Softmax Output', hasSoftmax,
            hasSoftmax ? 'Softmax output layer found' : 'No softmax output layer');
        
        // Check model compilation
        const isCompiled = model.optimizer !== null;
        this.addValidationResult('Architecture', 'Model Compilation', isCompiled,
            isCompiled ? 'Model is compiled' : 'Model not compiled');
    }
    
    /**
     * Validate inference performance
     */
    async validateInferencePerformance(gestureClassifier) {
        console.log('⚡ Validating inference performance...');
        
        const performanceTests = [];
        const memoryTests = [];
        
        // Generate test data
        const testData = this.generateTestLandmarks(100);
        
        for (let i = 0; i < testData.length; i++) {
            const startTime = performance.now();
            const startMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
            
            try {
                await gestureClassifier.classifyGesture(testData[i]);
                
                const endTime = performance.now();
                const endMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
                
                performanceTests.push(endTime - startTime);
                memoryTests.push(endMemory - startMemory);
                
            } catch (error) {
                console.warn(`Inference test ${i} failed:`, error);
            }
        }
        
        // Analyze performance
        const avgInferenceTime = performanceTests.reduce((a, b) => a + b, 0) / performanceTests.length;
        const maxInferenceTime = Math.max(...performanceTests);
        const minInferenceTime = Math.min(...performanceTests);
        
        this.validationMetrics.inferenceTime = performanceTests;
        this.validationMetrics.memoryUsage = memoryTests;
        
        this.addValidationResult('Performance', 'Average Inference Time', 
            avgInferenceTime < 100, `${avgInferenceTime.toFixed(2)}ms`);
        
        this.addValidationResult('Performance', 'Max Inference Time', 
            maxInferenceTime < 200, `${maxInferenceTime.toFixed(2)}ms`);
        
        this.addValidationResult('Performance', 'Inference Consistency', 
            (maxInferenceTime - minInferenceTime) < 100, 
            `Variance: ${(maxInferenceTime - minInferenceTime).toFixed(2)}ms`);
    }
    
    /**
     * Validate gesture recognition accuracy
     */
    async validateGestureAccuracy(gestureClassifier) {
        console.log('🎯 Validating gesture recognition accuracy...');
        
        const accuracyTests = [];
        const gestureResults = {};
        
        // Initialize results for each gesture
        this.testGestures.forEach(gesture => {
            gestureResults[gesture] = {
                truePositives: 0,
                falsePositives: 0,
                falseNegatives: 0,
                totalTests: 0
            };
        });
        
        // Test each gesture multiple times
        for (const targetGesture of this.testGestures) {
            for (let i = 0; i < 20; i++) {
                try {
                    const testLandmarks = this.generateGestureTestData(targetGesture, i);
                    const result = await gestureClassifier.classifyGestureWithFiltering(testLandmarks);
                    
                    gestureResults[targetGesture].totalTests++;
                    
                    if (result && result.gesture === targetGesture && result.confidence > 0.7) {
                        gestureResults[targetGesture].truePositives++;
                        accuracyTests.push(true);
                    } else {
                        gestureResults[targetGesture].falseNegatives++;
                        accuracyTests.push(false);
                        
                        // Check for false positives
                        if (result && result.gesture !== targetGesture) {
                            gestureResults[result.gesture].falsePositives++;
                        }
                    }
                    
                } catch (error) {
                    console.warn(`Accuracy test for ${targetGesture} failed:`, error);
                    accuracyTests.push(false);
                }
            }
        }
        
        // Calculate metrics
        const overallAccuracy = accuracyTests.filter(Boolean).length / accuracyTests.length;
        this.validationMetrics.accuracy = overallAccuracy;
        
        // Calculate precision, recall, and F1 score for each gesture
        this.testGestures.forEach(gesture => {
            const tp = gestureResults[gesture].truePositives;
            const fp = gestureResults[gesture].falsePositives;
            const fn = gestureResults[gesture].falseNegatives;
            
            const precision = tp / (tp + fp) || 0;
            const recall = tp / (tp + fn) || 0;
            const f1 = 2 * (precision * recall) / (precision + recall) || 0;
            
            this.validationMetrics.precision[gesture] = precision;
            this.validationMetrics.recall[gesture] = recall;
            this.validationMetrics.f1Score[gesture] = f1;
        });
        
        this.addValidationResult('Accuracy', 'Overall Accuracy', 
            overallAccuracy > 0.7, `${(overallAccuracy * 100).toFixed(1)}%`);
        
        this.addValidationResult('Accuracy', 'Gesture Coverage', 
            Object.keys(this.validationMetrics.precision).length === this.testGestures.length,
            `${Object.keys(this.validationMetrics.precision).length}/${this.testGestures.length} gestures tested`);
    }
    
    /**
     * Validate edge cases
     */
    async validateEdgeCases(gestureClassifier) {
        console.log('🔍 Validating edge cases...');
        
        const edgeCases = [
            {
                name: 'Empty Landmarks',
                test: () => gestureClassifier.classifyGesture({ landmarks: [] }),
                shouldFail: true
            },
            {
                name: 'Invalid Landmarks',
                test: () => gestureClassifier.classifyGesture({ 
                    landmarks: Array(21).fill({ x: NaN, y: NaN, z: NaN }) 
                }),
                shouldFail: true
            },
            {
                name: 'Partial Landmarks',
                test: () => gestureClassifier.classifyGesture({ 
                    landmarks: Array(10).fill(0).map((_, i) => ({ x: 0.5, y: 0.5, z: 0, index: i }))
                }),
                shouldFail: true
            },
            {
                name: 'Out of Bounds Landmarks',
                test: () => gestureClassifier.classifyGesture({
                    landmarks: Array(21).fill(0).map((_, i) => ({ x: 2.0, y: 2.0, z: 0, index: i }))
                }),
                shouldFail: false // Should handle gracefully
            },
            {
                name: 'Very Low Confidence',
                test: async () => {
                    const result = await gestureClassifier.classifyGesture(this.generateNoisyLandmarks());
                    return result && result.confidence < 0.3;
                },
                shouldFail: false
            }
        ];
        
        for (const edgeCase of edgeCases) {
            try {
                const result = await edgeCase.test();
                const passed = edgeCase.shouldFail ? !result : !!result;
                
                this.addValidationResult('Edge Cases', edgeCase.name, passed,
                    passed ? 'Handled correctly' : 'Not handled properly');
                    
            } catch (error) {
                const passed = edgeCase.shouldFail;
                this.addValidationResult('Edge Cases', edgeCase.name, passed,
                    passed ? 'Failed as expected' : `Unexpected error: ${error.message}`);
            }
        }
    }
    
    /**
     * Validate temporal consistency
     */
    async validateTemporalConsistency(gestureClassifier) {
        console.log('⏱️ Validating temporal consistency...');
        
        // Test same gesture multiple times in sequence
        for (const gesture of this.testGestures.slice(0, 3)) { // Test first 3 gestures
            const results = [];
            
            for (let i = 0; i < 10; i++) {
                try {
                    const testData = this.generateGestureTestData(gesture, i * 0.1);
                    const result = await gestureClassifier.classifyGestureWithFiltering(testData);
                    results.push(result);
                } catch (error) {
                    console.warn(`Temporal test for ${gesture} failed:`, error);
                }
            }
            
            // Check consistency
            const validResults = results.filter(r => r && r.confidence > 0.5);
            const consistentResults = validResults.filter(r => r.gesture === gesture);
            const consistency = consistentResults.length / validResults.length;
            
            this.addValidationResult('Temporal Consistency', `${gesture} Consistency`,
                consistency > 0.8, `${(consistency * 100).toFixed(1)}% consistent`);
        }
    }
    
    /**
     * Generate test landmarks for performance testing
     */
    generateTestLandmarks(count) {
        const testData = [];
        
        for (let i = 0; i < count; i++) {
            const landmarks = Array(21).fill(0).map((_, idx) => ({
                x: 0.3 + Math.random() * 0.4,
                y: 0.3 + Math.random() * 0.4,
                z: (Math.random() - 0.5) * 0.1,
                index: idx,
                name: `landmark_${idx}`
            }));
            
            testData.push({
                landmarks: landmarks,
                handedness: Math.random() > 0.5 ? 'Right' : 'Left',
                confidence: 0.8 + Math.random() * 0.2,
                timestamp: Date.now(),
                boundingBox: { x: 0.2, y: 0.2, width: 0.6, height: 0.6 }
            });
        }
        
        return testData;
    }
    
    /**
     * Generate gesture-specific test data
     */
    generateGestureTestData(gesture, variation = 0) {
        // Use the same pattern generators as the gesture classifier
        const landmarks = this.generateGesturePattern(gesture, variation);
        
        return {
            landmarks: landmarks,
            handedness: 'Right',
            confidence: 0.9,
            timestamp: Date.now(),
            boundingBox: { x: 0.2, y: 0.2, width: 0.6, height: 0.6 }
        };
    }
    
    /**
     * Generate gesture pattern (simplified version)
     */
    generateGesturePattern(gesture, variation = 0) {
        const landmarks = [];
        const baseWrist = { x: 0.5, y: 0.7, z: 0 };
        
        for (let i = 0; i < 21; i++) {
            let landmark;
            
            switch (gesture) {
                case 'Hello':
                    landmark = this.generateHelloLandmark(i, baseWrist, variation);
                    break;
                case 'Yes':
                    landmark = this.generateYesLandmark(i, baseWrist, variation);
                    break;
                case 'No':
                    landmark = this.generateNoLandmark(i, baseWrist, variation);
                    break;
                default:
                    landmark = this.generateDefaultLandmark(i, baseWrist, variation);
            }
            
            landmarks.push({
                ...landmark,
                index: i,
                name: `landmark_${i}`
            });
        }
        
        return landmarks;
    }
    
    /**
     * Generate Hello gesture landmark
     */
    generateHelloLandmark(index, baseWrist, variation) {
        if (index === 0) return { ...baseWrist };
        
        // Simplified Hello pattern - all fingers extended
        const fingerIndex = Math.floor((index - 1) / 4);
        const jointIndex = (index - 1) % 4;
        const progress = jointIndex / 3;
        
        return {
            x: baseWrist.x + (fingerIndex - 2) * 0.04 + (Math.random() - 0.5) * variation,
            y: baseWrist.y - 0.1 - progress * 0.15 + (Math.random() - 0.5) * variation,
            z: baseWrist.z + (Math.random() - 0.5) * variation * 0.5
        };
    }
    
    /**
     * Generate Yes gesture landmark
     */
    generateYesLandmark(index, baseWrist, variation) {
        if (index === 0) return { ...baseWrist };
        
        // Simplified Yes pattern - fist with thumb up
        if (index >= 1 && index <= 4) { // Thumb extended
            const progress = (index - 1) / 3;
            return {
                x: baseWrist.x - 0.1 + progress * 0.15 + (Math.random() - 0.5) * variation,
                y: baseWrist.y - 0.1 - progress * 0.1 + (Math.random() - 0.5) * variation,
                z: baseWrist.z + (Math.random() - 0.5) * variation * 0.5
            };
        } else { // Other fingers curled
            return {
                x: baseWrist.x + (Math.random() - 0.5) * 0.1 + (Math.random() - 0.5) * variation,
                y: baseWrist.y - 0.05 + (Math.random() - 0.5) * 0.1 + (Math.random() - 0.5) * variation,
                z: baseWrist.z + (Math.random() - 0.5) * variation * 0.5
            };
        }
    }
    
    /**
     * Generate No gesture landmark
     */
    generateNoLandmark(index, baseWrist, variation) {
        if (index === 0) return { ...baseWrist };
        
        // Simplified No pattern - index finger extended, others curled
        if (index >= 5 && index <= 8) { // Index finger extended
            const progress = (index - 5) / 3;
            return {
                x: baseWrist.x + 0.05 + (Math.random() - 0.5) * variation,
                y: baseWrist.y - 0.15 - progress * 0.15 + (Math.random() - 0.5) * variation,
                z: baseWrist.z + (Math.random() - 0.5) * variation * 0.5
            };
        } else { // Other fingers curled
            return {
                x: baseWrist.x + (Math.random() - 0.5) * 0.1 + (Math.random() - 0.5) * variation,
                y: baseWrist.y - 0.05 + (Math.random() - 0.5) * 0.1 + (Math.random() - 0.5) * variation,
                z: baseWrist.z + (Math.random() - 0.5) * variation * 0.5
            };
        }
    }
    
    /**
     * Generate default gesture landmark
     */
    generateDefaultLandmark(index, baseWrist, variation) {
        return {
            x: baseWrist.x + (Math.random() - 0.5) * 0.2 + (Math.random() - 0.5) * variation,
            y: baseWrist.y + (Math.random() - 0.5) * 0.2 + (Math.random() - 0.5) * variation,
            z: baseWrist.z + (Math.random() - 0.5) * variation * 0.5
        };
    }
    
    /**
     * Generate noisy landmarks for edge case testing
     */
    generateNoisyLandmarks() {
        const landmarks = Array(21).fill(0).map((_, i) => ({
            x: Math.random(),
            y: Math.random(),
            z: (Math.random() - 0.5) * 0.2,
            index: i,
            name: `landmark_${i}`
        }));
        
        return {
            landmarks: landmarks,
            handedness: 'Right',
            confidence: 0.5,
            timestamp: Date.now(),
            boundingBox: { x: 0, y: 0, width: 1, height: 1 }
        };
    }
    
    /**
     * Add validation result
     */
    addValidationResult(category, test, passed, details) {
        const result = {
            category,
            test,
            passed,
            details,
            timestamp: Date.now()
        };
        
        this.validationResults.push(result);
        
        const status = passed ? '✅' : '❌';
        console.log(`${status} ${category} - ${test}: ${details}`);
    }
    
    /**
     * Generate comprehensive validation report
     */
    generateValidationReport() {
        const totalTests = this.validationResults.length;
        const passedTests = this.validationResults.filter(r => r.passed).length;
        const failedTests = totalTests - passedTests;
        
        const report = {
            summary: {
                totalTests,
                passedTests,
                failedTests,
                successRate: Math.round((passedTests / totalTests) * 100),
                overallAccuracy: Math.round(this.validationMetrics.accuracy * 100)
            },
            categories: {},
            metrics: this.validationMetrics,
            recommendations: [],
            status: failedTests === 0 ? 'EXCELLENT' : (failedTests <= 2 ? 'GOOD' : 'NEEDS_IMPROVEMENT')
        };
        
        // Group results by category
        const categories = [...new Set(this.validationResults.map(r => r.category))];
        categories.forEach(category => {
            const categoryResults = this.validationResults.filter(r => r.category === category);
            report.categories[category] = {
                total: categoryResults.length,
                passed: categoryResults.filter(r => r.passed).length,
                failed: categoryResults.filter(r => !r.passed).length,
                results: categoryResults
            };
        });
        
        // Generate recommendations
        this.generateModelRecommendations(report);
        
        return report;
    }
    
    /**
     * Generate model improvement recommendations
     */
    generateModelRecommendations(report) {
        const failedTests = this.validationResults.filter(r => !r.passed);
        
        // Performance recommendations
        const avgInferenceTime = this.validationMetrics.inferenceTime.reduce((a, b) => a + b, 0) / 
                                this.validationMetrics.inferenceTime.length;
        
        if (avgInferenceTime > 100) {
            report.recommendations.push('Consider model optimization: average inference time is high');
        }
        
        // Accuracy recommendations
        if (this.validationMetrics.accuracy < 0.8) {
            report.recommendations.push('Model accuracy is below 80% - consider retraining with more data');
        }
        
        // Architecture recommendations
        const architectureFailures = failedTests.filter(t => t.category === 'Architecture');
        if (architectureFailures.length > 0) {
            report.recommendations.push('Model architecture issues detected - review layer configuration');
        }
        
        // Edge case recommendations
        const edgeCaseFailures = failedTests.filter(t => t.category === 'Edge Cases');
        if (edgeCaseFailures.length > 2) {
            report.recommendations.push('Multiple edge case failures - improve input validation and error handling');
        }
        
        // Temporal consistency recommendations
        const temporalFailures = failedTests.filter(t => t.category === 'Temporal Consistency');
        if (temporalFailures.length > 0) {
            report.recommendations.push('Temporal consistency issues - consider improving smoothing algorithms');
        }
        
        // General recommendations
        if (report.summary.successRate < 90) {
            report.recommendations.push('Overall validation success rate is below 90% - comprehensive model review recommended');
        }
    }
}

// Create global model validator
window.modelValidator = new ModelValidator();