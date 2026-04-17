# 文件上传失败问题修复

## 问题描述
简历解析模块显示"文件上传失败"

## 问题原因
**Vite 代理配置不完整**：原来的 `vite.config.ts` 只代理了 `/api` 路径，但前端上传和转换接口使用的是：
- `/upload` - 文件上传
- `/convert` - PDF转Markdown
- `/extracted-images` - 图片访问
- `/uploads` - 上传文件目录

这些路径没有被代理到后端服务器（http://localhost:3000），导致请求失败。

## 解决方案

### 1. 修改 Vite 代理配置
**文件**: `modern-ui/vite.config.ts`

添加了以下代理规则：
```typescript
proxy: {
  '/api': {
    target: 'http://localhost:3000',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, '')
  },
  // 代理上传和转换接口
  '/upload': {
    target: 'http://localhost:3000',
    changeOrigin: true,
  },
  '/convert': {
    target: 'http://localhost:3000',
    changeOrigin: true,
  },
  '/extracted-images': {
    target: 'http://localhost:3000',
    changeOrigin: true,
  },
  '/uploads': {
    target: 'http://localhost:3000',
    changeOrigin: true,
  }
}
```

### 2. 改进错误处理
**文件**: `modern-ui/src/pages/ResumeParser/steps/UploadStep.tsx`

增强了错误处理和调试信息：
- ✅ 添加详细的控制台日志
- ✅ 显示 HTTP 状态码
- ✅ 显示完整的错误信息
- ✅ 先检查 HTTP 状态，再解析 JSON

## 测试步骤

### 1. 确保后端服务器运行
```bash
cd "d:\新创\简历解析 - 0329基础版"
node server.js
```

应该看到类似输出：
```
服务器运行在 http://localhost:3000
```

### 2. 重启前端开发服务器
```bash
cd "d:\新创\简历解析 - 0329基础版\modern-ui"
# 先停止当前的 dev server (Ctrl+C)
# 然后重新启动
npm run dev
```

### 3. 测试上传功能
1. 打开浏览器访问: `http://localhost:5176`
2. 进入"简历解析"模块
3. 选择一个 PDF 文件
4. 点击"上传并继续"按钮
5. 打开浏览器开发者工具 (F12)，查看 Console 标签

### 4. 预期结果
**成功情况**:
```
开始上传文件到 /upload...
上传响应状态: 200
上传结果: { success: true, useV4: false, taskId: "...", ... }
```

**失败情况（会显示详细错误）**:
```
上传响应状态: 500
上传失败，响应内容: { "error": "具体错误信息" }
```

## 常见问题排查

### 问题1: 后端未启动
**症状**: `Failed to fetch` 或 `ECONNREFUSED`
**解决**: 启动后端服务器 `node server.js`

### 问题2: 端口冲突
**症状**: 后端启动失败
**解决**: 检查 3000 端口是否被占用

### 问题3: 代理未生效
**症状**: 404 Not Found
**解决**: 
1. 重启前端开发服务器
2. 检查 `vite.config.ts` 配置
3. 清除浏览器缓存

### 问题4: MinerU 配置错误
**症状**: 上传成功但转换失败
**解决**: 检查 `config.json` 中的 MinerU 配置

## 调试技巧

### 1. 测试后端上传接口
在浏览器控制台运行：
```javascript
fetch('http://localhost:3000/upload', {
  method: 'POST',
  body: new FormData()
}).then(r => r.json()).then(console.log)
```

### 2. 测试代理是否生效
在浏览器控制台运行：
```javascript
fetch('/upload', {
  method: 'POST',
  body: new FormData()
}).then(r => r.json()).then(console.log)
```

如果两个请求都成功，说明代理配置正确。

### 3. 查看网络请求
打开开发者工具 → Network 标签：
- 查看请求的 URL
- 查看请求的状态码
- 查看响应内容

## 修改的文件清单
- ✅ `modern-ui/vite.config.ts` - 添加代理配置
- ✅ `modern-ui/src/pages/ResumeParser/steps/UploadStep.tsx` - 改进错误处理

## 下一步
如果问题仍然存在，请提供：
1. 浏览器控制台的错误信息
2. 后端服务器的日志
3. Network 标签中的请求详情
