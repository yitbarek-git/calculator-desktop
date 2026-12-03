import ctypes
import sys
from pathlib import Path

import webview


def get_base_dir() -> Path:
    """Return the bundled base directory in development and packaged builds."""
    if getattr(sys, 'frozen', False):
        return Path(sys._MEIPASS)
    return Path(__file__).resolve().parent


if __name__ == '__main__':
    # Force Windows 11 taskbar to use your app's icon instead of the default Python square
    if sys.platform == 'win32':
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
            'yitbarek.calculator.desktop.1'
        )

    base_dir = get_base_dir()
    html_file = base_dir / 'web' / 'index.html'
    icon_file = base_dir / 'assets' / 'calculator.ico'

    webview.create_window(
        title='Calculator',
        url=html_file.as_uri(),
        width=400,
        height=620,
        resizable=False,
    )
    webview.start(icon=str(icon_file) if icon_file.exists() else None)
