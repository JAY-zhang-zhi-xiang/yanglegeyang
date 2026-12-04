@echo off
chcp 65001 >nul
title 羊了个羊 · 职业牌
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   [x] 未检测到 Node.js
  echo       请先安装 Node 22.5 或更高版本: https://nodejs.org
  echo.
  pause
  exit /b 1
)

echo ============================================
echo    羊了个羊 · 职业牌
echo ============================================
echo    网页端    http://localhost:8787/
echo    管理后台  http://localhost:8787/admin/
echo --------------------------------------------
echo    默认管理员  admin / admin123
echo    关闭本窗口即停止服务
echo ============================================
echo.
echo 正在启动服务...
echo.

rem 等服务起来后自动打开浏览器
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8787/admin/"

node --no-warnings server\index.js

echo.
echo 服务已停止。
pause
