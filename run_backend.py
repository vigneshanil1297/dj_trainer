"""Standalone entry point for PyInstaller — runs the FastAPI backend via uvicorn."""
import os
import sys

if __name__ == '__main__':
    import uvicorn
    port = int(os.environ.get('DJ_TRAINER_PORT', '8000'))
    uvicorn.run('backend.main:app', host='127.0.0.1', port=port, log_level='warning')
