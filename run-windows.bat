@echo off
title NT75 WebHID Configurator (127.0.0.1 Only)
echo Starting NT75 WebHID Configurator on 127.0.0.1:8765...
echo Close this window when you are done configuring your keyboard.
python "%~dp0serve-local.py" 8765
if errorlevel 1 (
    py -3 "%~dp0serve-local.py" 8765
)
pause
