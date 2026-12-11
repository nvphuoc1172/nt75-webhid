@echo off
title NT75 Global Layer Switcher (TG0 / TG1 / TG2)
echo Starting NT75 Global Layer Switcher (F16 / F17 / F18)...
echo Keep this window minimized so TG0/TG1/TG2 work in every app and game.
python "%~dp0nt75-layer-switch.py"
if errorlevel 1 (
    py -3 "%~dp0nt75-layer-switch.py"
)
pause
