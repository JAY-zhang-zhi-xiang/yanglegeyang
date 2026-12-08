@echo off
chcp 65001 >nul
title 东小龙消消乐综合平台 · 课程版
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
echo    东小龙消消乐综合平台 · 课程版
echo ============================================
echo    游戏首页  http://localhost:419/
echo    游戏社区  http://localhost:419/community.html
echo    管理后台  http://localhost:419/admin.html
echo --------------------------------------------
echo    默认管理员  admin / Admin123456
echo    关闭本窗口即停止服务
echo ============================================
echo.
echo 正在启动服务...
echo.

rem 等服务起来后自动打开浏览器
start "" cmd /c "timeout /t 2 >nul & start http://localhost:419/"

node backend\app.js

echo.
echo 服务已停止。
pause
