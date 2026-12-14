@echo off
rem Removes the 10:00 and 18:00 LeetCode reminders.
schtasks /Delete /F /TN "LeetCode practice 10AM"
schtasks /Delete /F /TN "LeetCode practice 6PM"
echo.
echo Reminders removed.
pause
