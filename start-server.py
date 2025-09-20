#!/usr/bin/env python3
"""
Simple HTTP server for Sign Language Translator
Run this script to start a local server for testing the application
"""

import http.server
import socketserver
import os
import sys
import webbrowser
from pathlib import Path

# Configuration
PORT = 8080
HOST = 'localhost'

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    """Custom handler to serve files with proper MIME types"""
    
    def end_headers(self):
        # Add CORS headers for local development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()
    
    def guess_type(self, path):
        """Override to set correct MIME types"""
        result = super().guess_type(path)
        
        # Handle different return types from super().guess_type()
        if isinstance(result, tuple):
            mimetype, encoding = result
        else:
            mimetype = result
            encoding = None
        
        # Ensure JavaScript files are served with correct MIME type
        if path.endswith('.js'):
            return 'application/javascript'
        elif path.endswith('.json'):
            return 'application/json'
        elif path.endswith('.wasm'):
            return 'application/wasm'
        
        return mimetype

def start_server():
    """Start the HTTP server"""
    # Change to the script directory
    script_dir = Path(__file__).parent
    os.chdir(script_dir)
    
    print(f"Starting Sign Language Translator server...")
    print(f"Server will be available at: http://{HOST}:{PORT}")
    print(f"Serving files from: {script_dir}")
    print("\nPress Ctrl+C to stop the server")
    print("-" * 50)
    
    try:
        with socketserver.TCPServer((HOST, PORT), CustomHTTPRequestHandler) as httpd:
            print(f"Server running on http://{HOST}:{PORT}")
            
            # Open browser automatically
            try:
                webbrowser.open(f'http://{HOST}:{PORT}')
                print("Browser opened automatically")
            except Exception as e:
                print(f"Could not open browser automatically: {e}")
                print(f"Please open http://{HOST}:{PORT} in your browser")
            
            print("\nAvailable pages:")
            print(f"  Main App: http://{HOST}:{PORT}/index.html")
            print(f"  Test Fixes: http://{HOST}:{PORT}/test-fixes.html")
            print(f"  Camera Test: http://{HOST}:{PORT}/simple-camera-test.html")
            print(f"  Debug Test: http://{HOST}:{PORT}/debug-test.html")
            
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print("\n\nServer stopped by user")
    except OSError as e:
        if e.errno == 48:  # Address already in use
            print(f"\nError: Port {PORT} is already in use")
            print("Please try a different port or stop the existing server")
            print("You can change the PORT variable in this script")
        else:
            print(f"\nError starting server: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\nUnexpected error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    start_server()
