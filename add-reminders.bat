@echo off
rem Adds two daily reminders (Sunday to Thursday, 10:00 and 18:00) that open the LeetCode practice site.
schtasks /Create /F /TN "LeetCode practice 10AM" /SC WEEKLY /D SUN,MON,TUE,WED,THU /ST 10:00 /TR "explorer.exe https://shakednagar1.github.io/leetcode-practice/"
schtasks /Create /F /TN "LeetCode practice 6PM" /SC WEEKLY /D SUN,MON,TUE,WED,THU /ST 18:00 /TR "explorer.exe https://shakednagar1.github.io/leetcode-practice/"
echo.
echo Done. The LeetCode site will open at 10:00 and 18:00, Sunday to Thursday.
pause
