@echo off
rem Vitrina - sets up the shop computer: the screen opens by itself, full screen, every time Windows starts.
rem It only adds a shortcut to Startup and keeps the display awake. Run it again any time; it just refreshes the setup.
title Vitrina setup
set "URL=https://luach-sport.github.io/vitrina/tv/"
set "B=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%B%" set "B=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%B%" (
  echo Could not find Chrome or Edge on this computer.
  echo Open %URL% in any browser instead.
  pause
  exit /b 1
)
set "DATA=%LocalAppData%\Vitrina\browser"
if not exist "%DATA%" mkdir "%DATA%"
set "RUN=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Vitrina.cmd"
(
  echo @echo off
  echo rem Vitrina shop screen - remove this file to stop the screen from starting with Windows.
  echo timeout /t 10 /nobreak ^>nul
  echo start "" "%B%" --app=%URL% --start-fullscreen --user-data-dir="%DATA%" --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check --disable-session-crashed-bubble --disable-features=Translate --password-store=basic
) > "%RUN%"
rem Keep the display and the computer awake while plugged in (ignored if Windows does not allow it).
powercfg /change monitor-timeout-ac 0 >nul 2>&1
powercfg /change standby-timeout-ac 0 >nul 2>&1
echo.
echo  Vitrina is set up.
echo  The screen will open by itself every time this computer starts.
echo  Starting it now...
echo  (To leave full screen press Alt+F4.)
echo.
start "" "%B%" --app=%URL% --start-fullscreen --user-data-dir="%DATA%" --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check --disable-session-crashed-bubble --disable-features=Translate --password-store=basic
timeout /t 6 >nul
