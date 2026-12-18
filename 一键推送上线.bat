@echo off
chcp 65001 >nul
echo ========================================================
echo   拾金作战盘 · 一键推送更新至 GitHub Pages 线上网址
echo ========================================================
cd /d "%~dp0"
git add .
git commit -m "fix: enable tap/swipe confirm and update CICC 132023360 holding"
git push
echo.
echo [完成] 代码已推送到 GitHub，约 30 秒后线上网址自动更新！
pause
