#!/usr/bin/env python3
"""Kai's local test server (18 Dec 2026): the same as games/delivery-artist/tools/serve.py, but the browser never keeps an old file.

  python3 games/kai-stunts/tools/serve-local.py 5310 games

Without this, a browser mixed an old map file with new code ("the requested module ... does not provide an export"), and even a hard
reload didn't help, because each level loads its files after the page. Now the browser asks about every file and only fetches the
ones that changed. (For an hour it also wiped the browser's copy on every page, which made each new area slow to open: not needed.)
"""
import functools, http.server, importlib.util, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('serve', os.path.join(HERE, '..', '..', 'delivery-artist', 'tools', 'serve.py'))
serve = importlib.util.module_from_spec(spec)
spec.loader.exec_module(serve)


class Fresh(serve.Handler):
    def end_headers(self):
        if not any(h.lower().startswith(b'cache-control') for h in getattr(self, '_headers_buffer', [])):
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    for name in sorted(os.listdir(serve.ROOT)):
        serve.desk_for(name)
    with http.server.ThreadingHTTPServer(('127.0.0.1', serve.PORT), functools.partial(Fresh, directory=serve.ROOT)) as httpd:
        print(f'Serving {serve.ROOT} on http://127.0.0.1:{serve.PORT}, always fresh', flush=True)
        httpd.serve_forever()
