#!/usr/bin/env python3
"""
Ultra-safe loopback-only static file server for NT75 WebHID Configurator.
- Binds STRICTLY to 127.0.0.1 (never exposed to LAN/Internet)
- Zero CORS headers, strict CSP (connect-src 'none' — browser cannot make any network calls)
- Only serves static files from this directory (read-only)
- Stop immediately after configuring your keyboard (Ctrl+C)
"""

import http.server
import os
import socketserver
import sys
import webbrowser

HOST = "127.0.0.1"
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))


class SafeStaticHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def end_headers(self):
        # Strictly prevent external network calls, framing, or cross-origin access
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self'; connect-src 'none'; frame-ancestors 'none';",
        )
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def main():
    url = f"http://{HOST}:{PORT}/"
    print("============================================================")
    print(" NT75 WebHID Configurator (Loopback Only — 127.0.0.1)")
    print(f" URL: {url}")
    print(" Security: No 0.0.0.0 bind, no CORS, CSP connect-src 'none'")
    print(" Press Ctrl+C after saving to keyboard to close immediately.")
    print("============================================================")
    with ReusableTCPServer((HOST, PORT), SafeStaticHandler) as httpd:
        try:
            webbrowser.open(url)
        except Exception:
            pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped cleanly.")


if __name__ == "__main__":
    main()
