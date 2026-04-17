@echo off
chcp 65001 >nul
echo ========================================
echo   简历解析系统 - 诊断工具
echo ========================================
echo.

echo [1/4] 检查后端服务器...
echo 正在检查 http://localhost:3000 ...
curl -s -o nul -w "状态码: %%{http_code}" http://localhost:3000/ || echo 后端未运行
echo.
echo.

echo [2/4] 检查前端开发服务器...
echo 正在检查 http://localhost:5176 ...
curl -s -o nul -w "状态码: %%{http_code}" http://localhost:5176/ || echo 前端未运行
echo.
echo.

echo [3/4] 测试后端上传接口...
echo 注意: 此测试需要实际的 PDF 文件
echo 提示: 请确保后端 server.js 正在运行
echo.

echo [4/4] 检查配置文件...
if exist "config.json" (
    echo ✓ config.json 存在
    type config.json | findstr "endpoint"
) else (
    echo ✗ config.json 不存在
)
echo.

echo ========================================
echo   诊断完成
echo ========================================
echo.
echo 如果后端未运行，请执行:
echo   cd "d:\新创\简历解析 - 0329基础版"
echo   node server.js
echo.
echo 如果前端未运行，请执行:
echo   cd "d:\新创\简历解析 - 0329基础版\modern-ui"
echo   npm run dev
echo.
pause
