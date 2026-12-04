"""Compatibility entry point for the browser-based PNG renderer."""
import subprocess
from pathlib import Path

if __name__ == '__main__':
    subprocess.run(['node', str(Path(__file__).with_name('render.cjs'))], check=True)
