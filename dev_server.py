#!/usr/bin/env python3
"""
Development HTTP server with no-cache headers to prevent browser caching.
Use this for development to ensure files are always reloaded.

Usage:
    python dev_server.py [port] [directory]
    
Example:
    python dev_server.py 8000 .
"""

import sys
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import unquote
import mimetypes

class NoCacheHTTPRequestHandler(SimpleHTTPRequestHandler):
    """HTTP request handler that adds no-cache headers to all responses."""
    
    def end_headers(self):
        """Add no-cache headers before ending headers."""
        # Prevent caching
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        
        # Add CORS headers (useful for development)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        
        super().end_headers()
    
    def do_GET(self):
        """Handle GET requests with additional logging."""
        print(f"Serving: {self.path}")
        return super().do_GET()
    
    def do_OPTIONS(self):
        """Handle OPTIONS requests for CORS."""
        self.send_response(200)
        self.end_headers()

def run_server(port=8000, directory='.'):
    """Run the development server."""
    # Change to the specified directory
    if directory != '.':
        os.chdir(directory)
    
    server_address = ('', port)
    httpd = HTTPServer(server_address, NoCacheHTTPRequestHandler)
    
    print(f"Development server running at http://localhost:{port}")
    print(f"Serving directory: {os.getcwd()}")
    print("Press Ctrl+C to stop the server")
    print("Note: All files will be served with no-cache headers")
    
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        httpd.shutdown()

if __name__ == '__main__':
    port = 8000
    directory = '.'
    
    # Parse command line arguments
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            print(f"Invalid port: {sys.argv[1]}")
            sys.exit(1)
    
    if len(sys.argv) > 2:
        directory = sys.argv[2]
        if not os.path.exists(directory):
            print(f"Directory does not exist: {directory}")
            sys.exit(1)
    
    run_server(port, directory)
