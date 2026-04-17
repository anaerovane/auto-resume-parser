@echo off
chcp 65001 >nul
title 简历解析 - 实时日志监控

echo ================================================================
echo          实时日志监控
echo ================================================================
echo.
echo 正在加载日志...
echo.

cd /d "%~dp0"

if exist "server_output.log" (
    echo 显示最新的100行日志:
    echo ================================================================
    powershell -Command "Get-Content 'server_output.log' -Tail 100 | Write-Host"
    echo ================================================================
    echo.
    echo 按 Ctrl+C 停止监控
    echo.
    echo 实时监控中... (每2秒刷新)
    echo ================================================================
    powershell -Command "Get-Content 'server_output.log' -Wait"
) else (
    echo 错误: 找不到日志文件 server_output.log
    echo.
    echo 请先运行: node server.js
    echo.
    pause
)
