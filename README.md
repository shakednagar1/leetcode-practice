# LeetCode practice

My personal site for working through the NeetCode 150 list, one small step at a time.

**Live site:** https://shakednagar1.github.io/leetcode-practice/

## What it does
- **Today:** shows the 2 problems to solve today, with a short description, a hidden hint, and a link to the problem on LeetCode.
- **This week:** 10 problems, Sunday to Thursday. Doing one early counts.
- **Weekend:** up to 4 redos of problems whose latest rating is 4 or 5, plus up to 2 "memory check" problems (blast from the past) that were hard and got easier after a redo.
- **Rating:** after each problem I rate the logic and the syntax from 1 to 5 and write notes.
- **Statistics:** which topics and kinds of problems (Easy / Medium / Hard) are hardest for me, logic vs syntax, and common words in my notes.
- **Backup:** progress is saved in the browser; a button downloads a backup file.

My accepted LeetCode solutions are pushed automatically by LeetHub to
[leetcode-solutions](https://github.com/shakednagar1/leetcode-solutions).

## Tech
Plain HTML, CSS and JavaScript, with no build step. Hosted on GitHub Pages. Problem descriptions and hints are my own short summaries; the full problems are on LeetCode.

## Open it when the computer starts (Windows)
Double-click `add-to-startup.bat` once. It copies `LeetCode practice.url` into the Windows Startup folder.
To stop it, delete the shortcut from `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup`.

## Daily reminders (Windows)
Double-click `add-reminders.bat` once. The site opens at 10:00 and 18:00, Sunday to Thursday, while the computer is on.
To stop them, double-click `remove-reminders.bat`.
