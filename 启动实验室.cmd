@echo off
cd /d "%~dp0"
title LightTrace Lab
if not defined SPWM_HOME start "" /b powershell.exe -NoProfile -WindowStyle Hidden -Command "for($n=0;$n -lt 20;$n++){try{if((Invoke-RestMethod http://127.0.0.1:17651/health).version -eq 1){Start-Process http://127.0.0.1:17651;break}}catch{};Start-Sleep -Milliseconds 400}"
runtime\node.exe server.cjs
if not defined SPWM_HOME if errorlevel 1 pause