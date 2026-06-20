"""Local development server for the Rain Route Lab web app."""

import os

from flask import Flask, abort, send_file

app = Flask(__name__)


@app.get("/")
def index():
    """Serve the simulator entry point."""
    return send_file("index.html")


@app.get("/<path:asset>")
def assets(asset):
    """Serve only the browser assets needed by the page."""
    if asset not in {"styles.css", "app.js"}:
        abort(404)
    return send_file(asset)


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=int(os.environ.get("PORT", "5000")),
        debug=True,
    )
