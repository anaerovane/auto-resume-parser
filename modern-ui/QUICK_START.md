# 🚀 快速启动指南

## 问题已修复 ✅

**文件上传失败** 问题已解决！

### 修复内容
1. ✅ 添加了完整的 Vite 代理配置
2. ✅ 改进了错误处理和调试日志
3. ✅ 统一了前后端 API 路径

## 启动步骤

### 第一步：启动后端服务器
```bash
# 打开第一个终端窗口
cd "d:\新创\简历解析 - 0329基础版"
node server.js
```

你应该看到：
```
✓ 服务器运行在 http://localhost:3000
✓ 配置已加载
```

### 第二步：启动前端开发服务器
```bash
# 打开第二个终端窗口
cd "d:\新创\简历解析 - 0329基础版\modern-ui"
npm run dev
```

你应该看到：
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5176/
➜  Network: use --host to expose
```

### 第三步：访问应用
打开浏览器访问：**http://localhost:5176**

## 测试上传功能

1. 点击左侧菜单的 **"简历解析"**
2. 点击上传区域或拖拽 PDF 文件
3. 点击 **"上传并继续"** 按钮
4. 打开浏览器开发者工具（F12）查看 Console

### 预期成功输出
```
开始上传文件到 /upload...
上传响应状态: 200
上传结果: { success: true, useV4: false, taskId: "xxx" }
文件上传成功！（纯文本模式）
```

## 故障排查

### ❌ 如果看到 "Failed to fetch"
**原因**: 后端服务器未启动  
**解决**: 
```bash
cd "d:\新创\简历解析 - 0329基础版"
node server.js
```

### ❌ 如果看到 404 错误
**原因**: 代理配置未生效  
**解决**: 
1. 停止前端开发服务器（Ctrl+C）
2. 重新启动: `npm run dev`
3. 清除浏览器缓存

### ❌ 如果看到 500 错误
**原因**: MinerU 配置问题  
**解决**: 检查 `config.json` 文件中的配置

## 诊断工具

运行诊断脚本：
```bash
cd "d:\新创\简历解析 - 0329基础版\modern-ui"
test-connection.bat
```

## 需要帮助？

如果问题仍然存在，请提供：
1. 浏览器控制台的错误信息（截图）
2. Network 标签中的请求详情
3. 后端服务器的日志输出

## 端口说明

- **后端**: 3000 (server.js)
- **前端**: 5176 (Vite dev server)

代理配置会自动将以下请求转发到后端：
- `/upload` → `http://localhost:3000/upload`
- `/convert` → `http://localhost:3000/convert`
- `/api/*` → `http://localhost:3000/*`
- `/extracted-images/*` → `http://localhost:3000/extracted-images/*`
- `/uploads/*` → `http://localhost:3000/uploads/*`
