# 简历解析系统 - 完整测试清单

## ✅ 已修复的问题

### 1. 文件上传失败
- **原因**: Vite 代理配置不完整
- **修复**: 添加了 `/upload`, `/convert` 等路径的代理
- **文件**: `vite.config.ts`

### 2. AI解析失败 - Cannot read properties of undefined (reading 'success')
- **原因**: API 响应格式不匹配（后端返回 `formData`，前端期望 `data`）
- **修复**: 兼容多种响应格式，修改数据访问逻辑
- **文件**: `apiClient.ts`, `ParseStep.tsx`

## 📋 测试前检查

### 后端检查
```bash
# 1. 确保在正确的目录
cd "d:\新创\简历解析 - 0329基础版"

# 2. 检查 config.json 是否存在
dir config.json

# 3. 启动服务器
node server.js
```

**预期输出**:
```
✓ 服务器运行在 http://localhost:3000
✓ 已从 config.json 加载配置
```

### 前端检查
```bash
# 1. 确保在正确的目录
cd "d:\新创\简历解析 - 0329基础版\modern-ui"

# 2. 安装依赖（首次运行）
npm install

# 3. 启动开发服务器
npm run dev
```

**预期输出**:
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5176/
```

## 🧪 完整测试流程

### 步骤 1: 上传简历
- [ ] 打开 http://localhost:5176
- [ ] 点击"简历解析"菜单
- [ ] 点击上传区域或拖拽 PDF 文件
- [ ] 选择测试 PDF 文件
- [ ] 点击"上传并继续"
- [ ] **打开 F12 控制台**，查看日志

**预期控制台输出**:
```
开始上传文件到 /upload...
上传响应状态: 200
上传结果: { success: true, useV4: false, taskId: "..." }
文件上传成功！（纯文本模式）
```

**成功标志**: 自动跳转到步骤 2

### 步骤 2: 转换为 Markdown
- [ ] 自动开始转换（或手动点击）
- [ ] 查看转换进度条
- [ ] 查看 Markdown 内容预览
- [ ] 查看提取的图片（如果有）
- [ ] 点击"确认并继续"

**预期控制台输出**:
```
开始转换PDF，请求数据: { taskId: "..." }
转换响应状态: 200
转换结果: { success: true, markdown: "...", images: [...] }
转换成功！
```

**成功标志**: 自动跳转到步骤 3

### 步骤 3: AI 解析内容
- [ ] 自动开始解析（或手动点击）
- [ ] 查看 AI 解析进度
- [ ] 等待解析完成
- [ ] 查看结构化数据预览

**预期控制台输出**:
```
正在获取简历模板...
获取到模板: { sections: [...] }
正在调用AI解析简历...
AI解析响应: { basicInfo: {...}, education: [...], ... }
正在构建解析结果...
解析结果: { markdown: "...", structuredData: {...}, ... }
AI解析完成！
```

**成功标志**: 显示"AI解析完成！"Toast，自动跳转到步骤 4

### 步骤 4: 编辑信息
- [ ] 查看提取的个人信息
- [ ] 查看教育背景
- [ ] 查看工作经历
- [ ] 尝试编辑某个字段
- [ ] 点击"保存并继续"

### 步骤 5: 导出简历
- [ ] 选择导出格式（JSON/Markdown/PDF）
- [ ] 点击"导出"按钮
- [ ] 检查下载的文件

## ❌ 故障排查

### 问题 1: 上传失败 - Failed to fetch

**症状**: 
```
文件上传失败: Failed to fetch
```

**原因**: 后端未启动或代理配置错误

**解决**:
```bash
# 1. 检查后端是否运行
netstat -ano | findstr :3000

# 2. 如果没有输出，启动后端
cd "d:\新创\简历解析 - 0329基础版"
node server.js

# 3. 重启前端
# Ctrl+C 停止前端，然后重新 npm run dev
```

### 问题 2: 上传失败 - 404 Not Found

**症状**:
```
文件上传失败 (404): Not Found
```

**原因**: 代理配置未生效

**解决**:
1. 停止前端开发服务器（Ctrl+C）
2. 检查 `vite.config.ts` 是否有 `/upload` 代理
3. 重新启动 `npm run dev`
4. 清除浏览器缓存（Ctrl+Shift+Delete）

### 问题 3: AI 解析失败 - Cannot read properties of undefined

**症状**:
```
解析失败: Cannot read properties of undefined (reading 'success')
```

**原因**: 代码未更新或缓存问题

**解决**:
```bash
# 1. 硬刷新浏览器
Ctrl + Shift + R

# 2. 如果仍有问题，重新构建
cd "d:\新创\简历解析 - 0329基础版\modern-ui"
npm run build

# 3. 清除 Vite 缓存
rm -rf node_modules/.vite
npm run dev
```

### 问题 4: AI 解析失败 - API 调用限制

**症状**:
```
解析失败: AI API调用限制已满
```

**原因**: LLM API 调用次数达到上限

**解决**:
1. 打开"设置"页面
2. 检查 API 配置
3. 更换 API Key 或等待重置

### 问题 5: 转换为 Markdown 失败

**症状**:
```
转换失败 (500): 解析失败
```

**原因**: MinerU 配置错误

**解决**:
1. 检查 `config.json` 中的 MinerU 配置
2. 确认 MinerU Token 有效
3. 查看后端服务器日志

## 🔍 调试技巧

### 1. 查看 Network 请求

1. 打开开发者工具（F12）
2. 切换到 Network 标签
3. 执行上传/转换/解析操作
4. 查看请求详情

**检查项**:
- Request URL: 是否正确（应该是 `/upload`, `/convert`, `/api/format`）
- Status Code: 是否为 200
- Response: 返回的 JSON 结构是否正确

### 2. 测试后端接口

在浏览器控制台直接测试：

```javascript
// 测试上传接口（需要选择文件）
const formData = new FormData()
formData.append('pdf', yourFile)
fetch('/upload', { method: 'POST', body: formData })
  .then(r => r.json())
  .then(console.log)
  .catch(console.error)

// 测试模板接口
fetch('/api/template')
  .then(r => r.json())
  .then(console.log)
```

### 3. 查看后端日志

在后端终端查看：
- 是否收到请求
- 请求的路径和方法
- 是否有错误信息

### 4. 使用诊断脚本

```bash
cd "d:\新创\简历解析 - 0329基础版\modern-ui"
test-connection.bat
```

## 📊 预期完成状态

全部测试通过后，应该看到：

- ✅ 步骤 1: 上传简历 - 完成
- ✅ 步骤 2: 转换为 Markdown - 完成
- ✅ 步骤 3: AI 解析内容 - 完成
- ✅ 步骤 4: 编辑信息 - 完成
- ✅ 步骤 5: 导出简历 - 完成

进度条显示 **100%**

## 📝 记录问题

如果测试过程中遇到问题，请记录：

1. **错误信息**: 完整的错误文本
2. **操作步骤**: 如何重现
3. **控制台日志**: F12 控制台输出
4. **Network 信息**: 请求和响应详情
5. **后端日志**: 服务器输出

## 🎯 下一步

测试全部通过后：

1. 测试多个不同的 PDF 简历
2. 测试包含图片的简历（v4 模式）
3. 测试批量简历筛选功能
4. 导出不同格式的简历
5. 检查导出的文件内容是否正确

---

**祝测试顺利！** 🚀
