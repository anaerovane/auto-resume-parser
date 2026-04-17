@echo off
chcp 65001 >nul
title 一键启动所有服务

echo ================================================================
echo          简历解析系统 - 一键启动
echo ================================================================
echo.
echo 正在启动服务...
echo.

cd /d "%~dp0"

echo [1/2] 启动后端服务器 (3000端口)...
start "后端服务器-3000端口" cmd /k "chcp 65001 >nul && cd /d \"%~dp0\" && node server.js"
timeout /t 3 /nobreak >nul

echo [2/2] 启动前端服务器 (5176端口)...
start "前端服务器-5176端口" cmd /k "chcp 65001 >nul && cd /d \"%~dp0\modern-ui\" && npm run dev"

echo.
echo ================================================================
echo 所有服务正在启动...
echo.
echo 后端服务器: http://localhost:3000
echo 前端服务器: http://localhost:5176
echo.
echo 请访问: http://localhost:5176
echo.
echo 提示: 
echo   - 后端日志窗口标题: "后端服务器-3000端口"
echo   - 前端日志窗口标题: "前端服务器-5176端口"
echo ================================================================
echo.
echo 按任意键打开浏览器...
pause >nul

start http://localhost:5176

echo.
echo 浏览器已打开！
echo 按任意键退出此窗口（不会影响正在运行的服务器）
pause >nul
