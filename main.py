import ctypes
import sys
from pathlib import Path
from typing import Optional

import webview


def get_base_dir() -> Path:
    """Return the bundled base directory in development and packaged builds."""
    if getattr(sys, 'frozen', False):
        return Path(sys._MEIPASS)
    return Path(__file__).resolve().parent


class WindowApi:
    """Expose window controls (like F11 fullscreen toggle) to JavaScript."""
    def __init__(self) -> None:
        self._window: Optional[webview.Window] = None

    def toggle_fullscreen(self) -> None:
        if self._window:
            self._window.toggle_fullscreen()


def on_loaded(window: webview.Window) -> None:
    """Prevent right-click browser context menus."""
    window.evaluate_js("document.addEventListener('contextmenu', e => e.preventDefault());")


if __name__ == '__main__':
    if sys.platform == 'win32':
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
            'yitbarek.calculator.desktop.1'
        )

    base_dir = get_base_dir()
    html_file = base_dir / 'web' / 'index.html'
    icon_file = base_dir / 'assets' / 'calculator.ico'

    api = WindowApi()
    window = webview.create_window(
        title='Calculator',
        url=html_file.as_uri(),
        width=380,
        height=620,
        min_size=(320, 500),
        resizable=True,
        background_color='#262626',
        js_api=api,
    )
    api._window = window
    window.events.loaded += lambda: on_loaded(window)

    webview.start(
        icon=str(icon_file) if icon_file.exists() else None,
        debug=False,
    )
