@echo off
rem Copies the LeetCode practice shortcut into your Windows Startup folder,
rem so the site opens every time you turn on the computer.
copy /Y "%~dp0LeetCode practice.url" "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\"
echo Done. The LeetCode site will open when you start your computer.
pause
