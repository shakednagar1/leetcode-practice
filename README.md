# Daily practice & job-search tracker

A small web app I built for myself to stay consistent: **2 LeetCode problems a day, 1 job application a day, and a streak to keep it going.** It plans the day, shows what's left, and turns my own ratings into statistics, so I can see what's hard for me and fix it.

**Live:** https://shakednagar1.github.io/leetcode-practice/

![Today page: streak bar and today's tasks](screenshots/today.jpg)

## Features
- **Today page.** One place for everything I need to do today: the day's problems with a hidden hint, the job application, and weekend redos. Unfinished problems from the week roll over to the weekend.
- **Streak with goals.** A progress bar to the next goal (3, 7, 14, 30... days). A day counts only when that day's whole list is done.
- **Spaced repetition.** After each problem I rate the logic and the syntax (1-5). Problems rated 4-5 come back as weekend redos; hard problems that got easier come back later as a "memory check".
- **LeetCode stats.** Problems per week, ahead/behind schedule, hardest topics and difficulty levels, logic vs syntax.
- **Job tracker.** Open jobs ranked in turns: one pick weighs my chance of getting in and the location, the next weighs how much I'd learn and the location; a weekly top 5; every application with the resume version I sent, the job text, and its status; answer rate, days to an answer, and which sources get answers.

![LeetCode progress](screenshots/leetcode.jpg)
![Job search stats](screenshots/jobs.jpg)

## How it's built
- Plain **HTML, CSS and JavaScript**, no framework and no build step. Hosted on **GitHub Pages**.
- Three pages share small modules (`app.js` for problems and ratings, `jobs.js` for applications, `home.js` for the day plan and streak).
- All data is stored in the browser (`localStorage`), never in this repository. Backup/restore and import are JSON files, merged without duplicates.
- Tested with **Playwright**, using a mocked clock to check weekdays, weekends and streaks. The screenshots above use made-up demo data.
- My accepted LeetCode solutions are pushed automatically by LeetHub to [leetcode-solutions](https://github.com/shakednagar1/leetcode-solutions). Problem summaries and hints are my own; the full problems are on LeetCode.

## Pages
- `index.html` **Today**: the to-do list, this week, and the streak.
- `leetcode.html` **LeetCode**: progress over time, stats, all 150 NeetCode problems, backup.
- `jobs.html` **Jobs**: open jobs, applications and their status, stats, import.
- `project.html` **Project**: my own task list for the project I am building, with urgency, progress and a note on what I learned from each step.

## Personal setup (Windows)
### Open it when the computer starts
Double-click `add-to-startup.bat` once. It copies `LeetCode practice.url` into the Windows Startup folder.
To stop it, delete the shortcut from `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup`.

### Daily reminders
Double-click `add-reminders.bat` once. The site opens at 10:00 and 18:00, Sunday to Thursday, while the computer is on.
To stop them, double-click `remove-reminders.bat`.

