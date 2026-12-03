import ctypes
import sys
from pathlib import Path

import webview


def get_base_dir() -> Path:
    """Return the bundled base directory in development and packaged builds."""
    if getattr(sys, 'frozen', False):
        return Path(sys._MEIPASS)
    return Path(__file__).resolve().parent


def disable_context_menu(window: webview.Window) -> None:
    """Prevent right-click 'Inspect / Reload' browser menus."""
    window.evaluate_js("document.addEventListener('contextmenu', e => e.preventDefault());")


if __name__ == '__main__':
    if sys.platform == 'win32':
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
            'yitbarek.calculator.desktop.1'
        )

    base_dir = get_base_dir()
    html_file = base_dir / 'web' / 'index.html'
    icon_file = base_dir / 'assets' / 'calculator.ico'

    window = webview.create_window(
        title='Calculator',
        url=html_file.as_uri(),
        width=360,
        height=560,
        resizable=False,
        background_color='#262626',
    )
    window.events.loaded += lambda: disable_context_menu(window)
    webview.start(
        icon=str(icon_file) if icon_file.exists() else None,
        debug=False,
    )
