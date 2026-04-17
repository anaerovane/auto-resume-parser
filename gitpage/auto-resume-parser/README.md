# 简历解析工具

本地网页应用，用于解析简历PDF并转换为Markdown格式。

## 功能

- **三列布局**：
  - 左侧：操作区（上传PDF、转换按钮）
  - 中间：PDF预览
  - 右侧：Markdown结果展示

- PDF上传和预览
- 调用 MinerU API 将PDF转换为Markdown

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 启动服务器

```bash
npm start
```

### 3. 访问应用

在浏览器中打开: `http://localhost:3000`

## 使用说明

1. 点击或拖拽PDF文件到左侧上传区域
2. 文件上传后会在中间列显示PDF预览
3. 点击"转换为 Markdown"按钮
4. 转换后的Markdown会显示在右侧列

## API 配置

API Token 和接口地址已配置在 `server.js` 文件中。如需修改，请编辑：

```javascript
const API_TOKEN = 'your-token-here';
const API_URL = 'https://mineru.net/api/v4/extract/task';
```

## 注意事项

- 该应用是本地服务，需要公网可访问的URL才能让MinerU API访问到PDF文件
- 目前使用localhost，可能无法被外部API访问
- 如需完整功能，需要将PDF上传到公网可访问的云存储服务
