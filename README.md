# Calculator

A small desktop calculator built with Python, pywebview, HTML, CSS, and JavaScript.

## Run from source

Requires Python 3. Install the dependencies and launch the app:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python main.py
```

## Build for Windows

Build on Windows with the same Python environment used to install the dependencies:

```powershell
python -m PyInstaller --clean main.spec
```

The standalone app will be created at `dist/Calculator.exe`. The `web` folder is bundled into the executable. The `build` and `dist` folders are generated output and are excluded from Git.

## Downloadable releases

To publish a Windows download, create a release in your Git hosting service and attach `dist/Calculator.exe` as a release asset. Build the executable on Windows; separate macOS and Linux builds must be produced on those platforms.
