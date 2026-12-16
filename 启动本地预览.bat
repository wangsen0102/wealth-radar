@echo off
chcp 65001 >nul
title 拾金闯关 · 电脑与 iPhone 15 同步预览服务
echo ============================================================
echo   拾金闯关 · Liquid Glass x 多邻国闯关式小工具原型
echo.
echo   [电脑打开]  http://127.0.0.1:8788
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4" ^| findstr /v "127.0.0.1"') do (
    for /f "tokens=1" %%b in ("%%a") do (
        echo   [iPhone 15] http://%%b:8788  (连同一 Wi-Fi 用 Safari 打开)
    )
)
echo.
echo   关闭此窗口即可停止服务
echo ============================================================
echo.
start "" "http://127.0.0.1:8788"
python -m http.server 8788 --directory "%~dp0app\dist" --bind 0.0.0.0
pause
