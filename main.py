import sys
from pathlib import Path

import webview


def get_html_path() -> Path:
    """Return the bundled calculator page in development and packaged builds."""
    if getattr(sys, 'frozen', False):
        base_dir = Path(sys._MEIPASS)
    else:
        base_dir = Path(__file__).resolve().parent

    return base_dir / 'web' / 'index.html'


if __name__ == '__main__':
    html_file = get_html_path()

    webview.create_window(
        title='Calculator',
        url=html_file.as_uri(),
        width=400,
        height=620,
        resizable=False,
    )
    webview.start()
