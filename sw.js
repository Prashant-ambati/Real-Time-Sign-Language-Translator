/**
 * Service Worker for Sign Language Translator
 * Provides offline functionality and caching
 */

const CACHE_NAME = 'sign-language-translator-v1.0.0';
const STATIC_CACHE = 'static-v1.0.0';
const DYNAMIC_CACHE = 'dynamic-v1.0.0';
const MODEL_CACHE = 'models-v1.0.0';

// Static assets to cache immediately
const STATIC_ASSETS = [
    './',
    './index.html',
    './js/app.js',
    './js/video-stream-manager.js',
    './js/hand-detection-engine.js',
    './js/feature-processor.js',
    './js/gesture-classifier.js',
    './js/output-manager.js',
    './js/ui-controller.js',
    './js/error-handler.js',
    './js/health-monitor.js',
    './js/system-tester.js',
    './js/model-validator.js',
    './js/performance-monitor.js',
    './js/offline-manager.js',
    './js/accessibility-manager.js',
    './js/mobile-manager.js',
    './README.md',
    // CDN resources (will be cached when accessed)
    'https://cdn.tailwindcss.com',
    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@latest/dist/tf.min.js'
];

// MediaPipe resources to cache
const MEDIAPIPE_ASSETS = [
    'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
    'https://cdn.jsdelivr.net/npm/@mediapipe/control_utils/control_utils.js',
    'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
    'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js'
];

// Model files and large assets
const MODEL_ASSETS = [
    // TensorFlow.js model files (when available)
    './models/gesture-classifier.json',
    './models/gesture-classifier.bin',
    './models/model.json',
    // MediaPipe model files
    'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.wasm',
    'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands_solution_packed_assets.data'
];

/**
 * Service Worker Installation
 */
self.addEventListener('install', (event) => {
    console.log('Service Worker: Installing...');
    
    event.waitUntil(
        Promise.all([
            // Cache static assets
            caches.open(STATIC_CACHE).then((cache) => {
                console.log('Service Worker: Caching static assets');
                return cache.addAll(STATIC_ASSETS.map(url => new Request(url, {
                    mode: 'cors',
                    credentials: 'omit'
                })));
            }).catch(error => {
                console.warn('Service Worker: Failed to cache some static assets:', error);
            }),
            
            // Cache MediaPipe assets
            caches.open(DYNAMIC_CACHE).then((cache) => {
                console.log('Service Worker: Caching MediaPipe assets');
                return Promise.allSettled(
                    MEDIAPIPE_ASSETS.map(url => 
                        cache.add(new Request(url, {
                            mode: 'cors',
                            credentials: 'omit'
                        }))
                    )
                );
            })
        ]).then(() => {
            console.log('Service Worker: Installation complete');
            // Force activation of new service worker
            return self.skipWaiting();
        })
    );
});

/**
 * Service Worker Activation
 */
self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activating...');
    
    event.waitUntil(
        Promise.all([
            // Clean up old caches
            caches.keys().then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== STATIC_CACHE && 
                            cacheName !== DYNAMIC_CACHE && 
                            cacheName !== MODEL_CACHE) {
                            console.log('Service Worker: Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            }),
            
            // Take control of all clients
            self.clients.claim()
        ]).then(() => {
            console.log('Service Worker: Activation complete');
        })
    );
});

/**
 * Fetch Event Handler
 */
self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);
    
    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }
    
    // Skip chrome-extension and other non-http requests
    if (!url.protocol.startsWith('http')) {
        return;
    }
    
    event.respondWith(
        handleFetchRequest(request)
    );
});

/**
 * Handle fetch requests with caching strategy
 * @param {Request} request - The fetch request
 * @returns {Promise<Response>} - The response
 */
async function handleFetchRequest(request) {
    const url = new URL(request.url);
    
    try {
        // Strategy 1: Cache First for static assets
        if (isStaticAsset(url)) {
            return await cacheFirst(request, STATIC_CACHE);
        }
        
        // Strategy 2: Cache First for MediaPipe and TensorFlow assets
        if (isMLAsset(url)) {
            return await cacheFirst(request, DYNAMIC_CACHE);
        }
        
        // Strategy 3: Cache First for model files
        if (isModelAsset(url)) {
            return await cacheFirst(request, MODEL_CACHE);
        }
        
        // Strategy 4: Network First for other resources
        return await networkFirst(request, DYNAMIC_CACHE);
        
    } catch (error) {
        console.error('Service Worker: Fetch error:', error);
        
        // Fallback to offline page or cached version
        return await handleFetchError(request);
    }
}

/**
 * Cache First strategy
 * @param {Request} request - The request
 * @param {string} cacheName - Cache name to use
 * @returns {Promise<Response>} - The response
 */
async function cacheFirst(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
        // Return cached version
        return cachedResponse;
    }
    
    // Fetch from network and cache
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            // Clone response before caching
            const responseClone = networkResponse.clone();
            await cache.put(request, responseClone);
        }
        
        return networkResponse;
    } catch (error) {
        console.warn('Service Worker: Network fetch failed:', error);
        throw error;
    }
}

/**
 * Network First strategy
 * @param {Request} request - The request
 * @param {string} cacheName - Cache name to use
 * @returns {Promise<Response>} - The response
 */
async function networkFirst(request, cacheName) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            // Cache successful responses
            const cache = await caches.open(cacheName);
            const responseClone = networkResponse.clone();
            await cache.put(request, responseClone);
        }
        
        return networkResponse;
    } catch (error) {
        // Fallback to cache
        const cache = await caches.open(cacheName);
        const cachedResponse = await cache.match(request);
        
        if (cachedResponse) {
            return cachedResponse;
        }
        
        throw error;
    }
}

/**
 * Handle fetch errors with fallbacks
 * @param {Request} request - The failed request
 * @returns {Promise<Response>} - Fallback response
 */
async function handleFetchError(request) {
    const url = new URL(request.url);
    
    // Try to find cached version in any cache
    const cacheNames = await caches.keys();
    
    for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const cachedResponse = await cache.match(request);
        
        if (cachedResponse) {
            return cachedResponse;
        }
    }
    
    // Return offline fallback
    if (request.destination === 'document') {
        // Return cached index.html for navigation requests
        const cache = await caches.open(STATIC_CACHE);
        const fallback = await cache.match('./index.html');
        if (fallback) {
            return fallback;
        }
    }
    
    // Return a basic offline response
    return new Response('Offline - Content not available', {
        status: 503,
        statusText: 'Service Unavailable',
        headers: {
            'Content-Type': 'text/plain'
        }
    });
}

/**
 * Check if URL is a static asset
 * @param {URL} url - The URL to check
 * @returns {boolean} - Whether it's a static asset
 */
function isStaticAsset(url) {
    const staticExtensions = ['.html', '.css', '.js', '.json', '.md'];
    const pathname = url.pathname.toLowerCase();
    
    return staticExtensions.some(ext => pathname.endsWith(ext)) ||
           pathname === '/' ||
           url.hostname === 'cdn.tailwindcss.com';
}

/**
 * Check if URL is an ML/AI asset
 * @param {URL} url - The URL to check
 * @returns {boolean} - Whether it's an ML asset
 */
function isMLAsset(url) {
    const mlDomains = [
        'cdn.jsdelivr.net',
        'unpkg.com'
    ];
    
    const mlPaths = [
        '/npm/@tensorflow/',
        '/npm/@mediapipe/',
        '/tensorflow/',
        '/mediapipe/'
    ];
    
    return mlDomains.includes(url.hostname) ||
           mlPaths.some(path => url.pathname.includes(path));
}

/**
 * Check if URL is a model asset
 * @param {URL} url - The URL to check
 * @returns {boolean} - Whether it's a model asset
 */
function isModelAsset(url) {
    const modelExtensions = ['.wasm', '.data', '.bin', '.pb'];
    const pathname = url.pathname.toLowerCase();
    
    return modelExtensions.some(ext => pathname.endsWith(ext)) ||
           pathname.includes('/models/') ||
           pathname.includes('model') ||
           pathname.includes('weights');
}

/**
 * Message handler for cache management
 */
self.addEventListener('message', (event) => {
    const { type, payload } = event.data;
    
    switch (type) {
        case 'CACHE_MODEL':
            handleCacheModel(payload).then(() => {
                event.ports[0].postMessage({ success: true });
            }).catch(error => {
                event.ports[0].postMessage({ success: false, error: error.message });
            });
            break;
            
        case 'CLEAR_CACHE':
            handleClearCache(payload).then(() => {
                event.ports[0].postMessage({ success: true });
            }).catch(error => {
                event.ports[0].postMessage({ success: false, error: error.message });
            });
            break;
            
        case 'GET_CACHE_STATUS':
            handleGetCacheStatus().then(status => {
                event.ports[0].postMessage({ success: true, status });
            }).catch(error => {
                event.ports[0].postMessage({ success: false, error: error.message });
            });
            break;
    }
});

/**
 * Cache a model file
 * @param {Object} payload - Cache payload
 */
async function handleCacheModel(payload) {
    const { url, data } = payload;
    const cache = await caches.open(MODEL_CACHE);
    
    if (data) {
        // Cache blob data
        const response = new Response(data, {
            headers: {
                'Content-Type': 'application/octet-stream',
                'Cache-Control': 'max-age=31536000' // 1 year
            }
        });
        await cache.put(url, response);
    } else {
        // Cache from URL
        await cache.add(url);
    }
    
    console.log('Service Worker: Cached model:', url);
}

/**
 * Clear specific cache
 * @param {Object} payload - Clear payload
 */
async function handleClearCache(payload) {
    const { cacheName } = payload;
    
    if (cacheName) {
        await caches.delete(cacheName);
        console.log('Service Worker: Cleared cache:', cacheName);
    } else {
        // Clear all caches
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
        console.log('Service Worker: Cleared all caches');
    }
}

/**
 * Get cache status information
 * @returns {Object} - Cache status
 */
async function handleGetCacheStatus() {
    const cacheNames = await caches.keys();
    const status = {};
    
    for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        status[cacheName] = {
            size: keys.length,
            urls: keys.map(request => request.url)
        };
    }
    
    return status;
}

console.log('Service Worker: Script loaded');