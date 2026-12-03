"""Serves an `expo export -p web` folder, mapping /a/b to a/b.html and dynamic segments to any [param].html."""
import http.server, os, sys
import mimetypes; mimetypes.add_type("application/wasm", ".wasm")

ROOT = sys.argv[1]
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8099

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def translate_path(self, path):
        path = path.split('?')[0].split('#')[0]
        full = os.path.join(ROOT, path.lstrip('/'))
        if os.path.isfile(full):
            return full
        if os.path.isfile(full + '.html'):
            return full + '.html'
        # A folder route such as /admin/affiliation is its index.html, without a redirect.
        if os.path.isfile(os.path.join(full, 'index.html')):
            return os.path.join(full, 'index.html')
        if path in ('', '/'):
            return os.path.join(ROOT, 'index.html')
        parent, _ = os.path.split(full)
        if os.path.isdir(parent):
            for name in sorted(os.listdir(parent)):
                if name.startswith('[') and name.endswith('].html'):
                    return os.path.join(parent, name)
        return full

    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        super().end_headers()

    def log_message(self, *a):
        pass

http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
