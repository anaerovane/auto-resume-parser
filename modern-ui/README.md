# 简历解析系统 - 现代化UI重构版

基于原简历解析系统的现代化UI重构，采用React + TypeScript + Tailwind CSS技术栈，提供亮色多动态的单栏设计，支持进程展开/折叠功能。

## 🚀 功能特性

### 页面设计
- **简历结构化页面**：单栏流程设计，可视化进度，可折叠步骤
- **AI生成简历页面**：对话式引导，实时预览，进度可视化  
- **简历筛选页面**：批量处理，可视化排名，详情展开
- **设置页面**：分类清晰，配置直观，实时验证

### 技术特性
- **现代化UI**：亮色主题，丰富动态效果，统一设计系统
- **响应式设计**：支持桌面端和移动端
- **性能优化**：代码分割，懒加载，虚拟列表
- **开发体验**：完整的工具链，TypeScript类型安全

## 🛠️ 技术栈

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite
- **样式系统**：Tailwind CSS v4 + 自定义设计系统
- **路由管理**：React Router v6
- **状态管理**：Zustand
- **HTTP客户端**：Axios + React Query
- **UI组件**：自定义组件库 + Lucide React图标
- **代码质量**：ESLint + Prettier + Husky
- **开发工具**：TypeScript, Hot Module Replacement

## 📁 项目结构

```
modern-ui/
├── src/
│   ├── components/          # 公共组件
│   │   ├── layout/         # 布局组件
│   │   ├── ui/             # UI基础组件
│   │   └── shared/         # 功能组件
│   ├── pages/              # 页面组件
│   │   ├── ResumeParser/   # 简历结构化
│   │   ├── ResumeAI/       # AI生成简历
│   │   ├── ResumeScreening/# 简历筛选
│   │   └── Settings/       # 设置
│   ├── hooks/              # 自定义Hooks
│   ├── stores/             # 状态管理
│   ├── services/           # API服务
│   ├── utils/              # 工具函数
│   ├── types/              # TypeScript类型定义
│   ├── styles/             # 样式文件
│   └── assets/             # 静态资源
├── public/                 # 静态资源
└── 配置文件
```

## 🚦 快速开始

### 环境要求
- Node.js 18+ 
- npm 8+ 或 yarn 1.22+

### 安装依赖
```bash
npm install
```

### 开发环境
```bash
npm run dev
```
访问 http://localhost:5173

### 构建生产版本
```bash
npm run build
```

### 代码检查
```bash
npm run lint        # ESLint检查
npm run lint:fix    # 自动修复
npm run format      # Prettier格式化
npm run type-check  # TypeScript类型检查
```

## 🔧 配置说明

### 环境变量
复制 `.env.example` 为 `.env` 并配置：
```bash
cp .env.example .env
```

### API配置
新前端通过HTTP调用原项目的 `server.js` API接口，确保原项目在端口3000运行。

### 设计系统
在 `tailwind.config.js` 中配置：
- 颜色系统（主色、辅助色、中性色）
- 字体系统（Inter + JetBrains Mono）
- 间距系统（4px倍数）
- 圆角系统（4px, 8px, 12px, 16px）
- 阴影系统（多层次阴影）
- 动画系统（丰富动态效果）

## 📱 页面设计

### 1. 简历结构化页面
```
┌─────────────────────────────────────────────┐
│  Header：Logo + 页面导航                     │
├─────────────────────────────────────────────┤
│  ProgressTracker（可折叠）                   │
│  ╭────────────────────────────────────╮    │
│  │ 1. 上传简历 ▣ 2. 解析内容 ▢ 3. 编辑 ▢ 4. 导出 │
│  ╰────────────────────────────────────╯    │
├─────────────────────────────────────────────┤
│             当前步骤内容区                   │
│  （根据选中步骤动态渲染对应组件）              │
└─────────────────────────────────────────────┘
```

### 2. AI生成简历页面
对话式引导，实时预览，进度可视化

### 3. 简历筛选页面
批量处理，可视化排名，详情展开

### 4. 设置页面
分类清晰，配置直观，实时验证

## 🎨 设计系统

### 色彩方案
- **主色调**：蓝色系（#3b82f6）
- **成功色**：绿色系（#10b981）
- **警告色**：橙色系（#f59e0b）
- **错误色**：红色系（#ef4444）
- **中性色**：灰色系（9个梯度）

### 动画系统
- **悬停动画**：按钮放大、卡片上浮、图标旋转
- **点击反馈**：波纹效果、按压效果
- **状态过渡**：加载状态、完成状态、错误状态
- **页面过渡**：淡入淡出、滑动、缩放

## 🔌 API兼容性

新前端100%兼容现有API接口：

| 接口 | 方法 | 功能 |
|------|------|------|
| `/upload` | POST | PDF文件上传到MinerU |
| `/convert` | POST | 获取转换后的Markdown |
| `/api/format` | POST | 大模型格式化简历 |
| `/api/template` | POST | 获取/保存模板 |
| `/api/config` | POST | 获取/保存配置 |

## 📊 开发计划

### 第1周：项目准备与备份
- [x] 完整备份现有项目
- [x] 搭建开发环境
- [x] 初始化Vite + React + TypeScript项目
- [x] 配置Tailwind CSS和设计系统
- [x] 配置工具链（ESLint, Prettier, Husky）
- [x] 从原项目复制必要资源文件

### 第2周：基础架构与组件库
- [ ] 创建核心Store（配置、模板、简历数据状态管理）
- [ ] 开发UI基础组件（Button, Input, Card, ProgressBar等）
- [ ] 实现布局组件（Header, ProgressTracker, CollapsibleSection）
- [ ] 创建API客户端（兼容现有接口）
- [ ] 开发共享功能组件（FileUpload, PDFViewer）

### 第3-8周：页面开发与优化
- [ ] 简历结构化页面实现
- [ ] AI生成简历页面实现
- [ ] 简历筛选页面实现
- [ ] 设置页面实现
- [ ] 测试、优化与部署

## 📄 许可证

本项目基于原简历解析系统进行UI重构，遵循原项目的许可证。

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

## 📞 支持

如有问题，请查看：
- [项目说明文档](../项目说明.md)
- [使用说明文档](../使用说明.md)
- 或创建Issue

---

**现代化UI重构版** · 基于React + TypeScript + Tailwind CSS