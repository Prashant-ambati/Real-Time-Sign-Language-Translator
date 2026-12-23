# 🤟 Sign Language Translator

[Showcase](https://prashant-ambati.github.io/Prashant-ambati/showcases/gesture-explorer/) · **[Open live app](https://prashant-ambati.github.io/Real-Time-Sign-Language-Translator/)** · [App source](docs/demo.js) · No sign-in required

Change the hand pose and inspect the label produced by the project’s rule-based classifier.

Synthetic landmarks exercise the original detectBasicGesture function. The labels are heuristic and do not constitute sign-language translation. No camera required.

Run locally with `python3 -m http.server 8000 --directory docs` and open http://localhost:8000.

A real-time browser-based sign language translator using computer vision and machine learning. Built by [Prashant Ambati](https://prashantambat.xyz).

![Sign Language Translator](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)
![Browser Support](https://img.shields.io/badge/Browser-Chrome%20%7C%20Firefox%20%7C%20Safari%20%7C%20Edge-orange)

## ✨ Features

### 🎯 Core Functionality
- **Real-time Hand Gesture Recognition** using MediaPipe Hands
- **AI-Powered Classification** with TensorFlow.js
- **Speech Synthesis** for recognized gestures
- **Offline Functionality** with service worker caching
- **Performance Monitoring** with real-time metrics

### 🎨 User Experience
- **Responsive Design** for mobile and desktop
- **Accessibility Features** with WCAG 2.1 AA compliance
- **Keyboard Navigation** support
- **High Contrast Mode** support
- **Reduced Motion** support for accessibility

### 🔧 Technical Features
- **Comprehensive Error Handling** with automatic recovery
- **Health Monitoring** and diagnostics
- **Performance Optimization** with adaptive frame rates
- **Memory Management** with automatic cleanup
- **Cross-Browser Compatibility**


## 🛠️ Technologies Used

| Technology | Purpose | Version |
|------------|---------|---------|
| **MediaPipe Hands** | Hand landmark detection | Latest |
| **TensorFlow.js** | Gesture classification | Latest |
| **Web Speech API** | Text-to-speech synthesis | Native |
| **Service Worker** | Offline functionality | Native |
| **Tailwind CSS** | Responsive styling | CDN |
| **Vanilla JavaScript** | Core application logic | ES6+ |

## 📋 Browser Requirements

### Minimum Requirements
- **Chrome 88+** (recommended)
- **Firefox 85+**
- **Safari 14+**
- **Edge 88+**

### Required Features
- ✅ Camera access (getUserMedia)
- ✅ WebGL support
- ✅ JavaScript ES6+
- ✅ Service Worker support (for offline)
- ✅ Web Speech API (for audio output)

## 🏃‍♂️ Quick Start

### Option 1: Direct Browser Access
1. Download or clone the repository
2. Open `index.html` in a modern web browser
3. Allow camera permissions when prompted
4. Start making sign language gestures!

### Option 2: Local Server (Recommended)
```bash
# Clone the repository
git clone https://github.com/Prashant-ambati/Real-Time-Sign-Language-Translator.git
cd Real-Time-Sign-Language-Translator

# Serve with Python (Python 3)
python -m http.server 8000

# Or with Node.js (if you have http-server installed)
npx http-server

# Or with PHP
php -S localhost:8000
```

Then visit `http://localhost:8000` in your browser.

## 📖 Usage Guide

### Getting Started
1. **Camera Setup**: Click "Start Camera" and allow camera permissions
2. **Position Yourself**: Ensure good lighting and position your hand clearly in view
3. **Make Gestures**: Start with basic gestures like "Hello", "Yes", "No"
4. **View Results**: See recognized gestures and confidence scores in real-time

### Settings
- **Speech Output**: Toggle audio pronunciation of recognized gestures
- **Performance Metrics**: Monitor FPS, processing time, and memory usage
- **Detailed Metrics**: View comprehensive performance statistics

### Keyboard Shortcuts
- `Space`: Start/Stop Camera
- `S`: Toggle Speech Output
- `R`: Reset Application
- `H`: Show Help
- `Escape`: Close Error Messages

## 🏗️ Architecture

### Core Components

```
📁 js/
├── 🎯 app.js                    # Main application controller
├── 📹 video-stream-manager.js   # Camera and video handling
├── 🤲 hand-detection-engine.js  # MediaPipe integration
├── 🧠 gesture-classifier.js     # TensorFlow.js classification
├── 🎨 ui-controller.js          # User interface management
├── 🔊 output-manager.js         # Text and speech output
├── 📊 performance-monitor.js    # Performance tracking
├── 🚨 error-handler.js          # Error handling and recovery
├── 🏥 health-monitor.js         # System health monitoring
├── 📱 mobile-manager.js         # Mobile optimizations
├── ♿ accessibility-manager.js  # Accessibility features
└── 📴 offline-manager.js        # Offline functionality
```

### Data Flow
```
Camera Feed → MediaPipe → Feature Extraction → TensorFlow.js → Classification → Output
     ↓              ↓              ↓               ↓              ↓          ↓
Performance ← Error Handling ← Health Monitor ← UI Updates ← Speech ← Display
```

## 🔧 Development

### Project Structure
```
sign-language-translator/
├── 📄 index.html              # Main application page
├── 📄 debug-test.html         # Debug and testing page
├── 📄 test-performance-monitor.html # Performance testing
├── 🔧 sw.js                  # Service worker
├── 📁 js/                    # JavaScript modules
├── 📄 README.md              # This file
├── 📄 DEPLOYMENT.md          # Deployment guide
└── 📄 LICENSE                # MIT license
```

### Adding New Gestures
1. Extend the `gestureLabels` array in `gesture-classifier.js`
2. Add training data for the new gesture
3. Retrain the model or update the classification logic
4. Test the new gesture recognition

### Performance Optimization
- Monitor FPS and inference time in the performance panel
- Adjust `modelComplexity` in MediaPipe settings
- Modify confidence thresholds for better accuracy
- Use frame skipping for lower-end devices

## 🧪 Testing

### Manual Testing
1. Open `debug-test.html` for comprehensive system testing
2. Test camera access, MediaPipe initialization, and TensorFlow.js
3. Verify performance metrics and error handling

### Performance Testing
1. Open `test-performance-monitor.html`
2. Run performance simulations and stress tests
3. Monitor memory usage and frame rates

### Cross-Browser Testing
Test on multiple browsers and devices to ensure compatibility.

## 🚀 Deployment

### Static Hosting (Recommended)
Deploy to any static hosting service:
- **Netlify**: Drag and drop the folder
- **Vercel**: Connect your GitHub repository
- **GitHub Pages**: Enable in repository settings
- **Firebase Hosting**: Use Firebase CLI

### Server Requirements
- HTTPS required for camera access
- No server-side processing needed
- CDN recommended for better performance

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment instructions.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Guidelines
1. Follow existing code style and patterns
2. Add comprehensive error handling
3. Include performance considerations
4. Test across multiple browsers
5. Update documentation as needed

### Areas for Contribution
- 🎯 Additional gesture recognition models
- 🌍 Multi-language support
- 📱 Mobile app version
- 🎨 UI/UX improvements
- 🧪 Automated testing suite

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Prashant Ambati**
- Website: [prashantambat.xyz](https://prashantambat.xyz)
- Email: prashantambati12@gmail.com
- GitHub: [@Prashant-ambati](https://github.com/Prashant-ambati)

## 🙏 Acknowledgments

- **MediaPipe Team** for the excellent hand tracking library
- **TensorFlow.js Team** for making ML accessible in browsers
- **Web Accessibility Initiative** for accessibility guidelines
- **Sign Language Community** for inspiration and feedback

## 📊 Project Stats

![GitHub stars](https://img.shields.io/github/stars/Prashant-ambati/Real-Time-Sign-Language-Translator)
![GitHub forks](https://img.shields.io/github/forks/Prashant-ambati/Real-Time-Sign-Language-Translator)
![GitHub issues](https://img.shields.io/github/issues/Prashant-ambati/Real-Time-Sign-Language-Translator)
![GitHub last commit](https://img.shields.io/github/last-commit/Prashant-ambati/Real-Time-Sign-Language-Translator)

---

<div align="center">
  <p><strong>Built with ❤️ for accessibility and inclusion</strong></p>
  <p>If this project helps you, please consider giving it a ⭐!</p>
</div>
## Browser workspace

Use the run library to save up to 12 reports in this browser and compare them side by side. Export a current run as CSV or JSON, or import a JSON report from this app. Reports include entered text and results. Review them before sharing. Uploaded image pixels are excluded.
