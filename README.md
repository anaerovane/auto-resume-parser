# 简历解析系统 - 现代化AI简历处理平台

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/node-%3E%3D18.0-green.svg)
![React](https://img.shields.io/badge/react-18.0-blue.svg)
![TypeScript](https://img.shields.io/badge/typescript-5.0-blue.svg)

一个基于现代化技术栈的智能简历解析与处理系统，集成了AI大模型能力，实现从PDF解析、内容生成到智能筛选的全流程自动化处理。

## ✨ 核心特性

### 🔍 智能简历解析
- **多格式支持**：精准解析PDF简历，提取文本、表格、图片等结构化信息
- **AI深度分析**：基于大模型技术实现内容理解和智能分类
- **实时预览**：上传后即时显示PDF预览和解析结果

### 🤖 AI智能生成
- **对话式交互**：通过自然语言对话引导用户创建专业简历
- **模板化输出**：提供多种行业标准简历模板
- **实时生成**：边输入边预览，即时看到生成效果

### 📊 批量简历筛选
- **智能排名**：基于预设标准对多份简历进行自动评分和排序
- **可视化对比**：多维度展示简历匹配度和分析报告
- **批量处理**：支持同时上传和处理多份简历

### ⚙️ 灵活配置管理
- **API配置**：支持多种LLM和解析服务API配置
- **模板管理**：可视化模板编辑和版本控制
- **个性化设置**：界面主题、语言等个性化配置

## 🏗️ 系统架构

```mermaid
graph TB
    subgraph "前端 Frontend"
        A[React 18 + TypeScript] --> B[Vite构建工具]
        B --> C[Tailwind CSS v4]
        C --> D[组件化架构]
        D --> E[响应式设计]
    end
    
    subgraph "后端 Backend"
        F[Node.js + Express] --> G[RESTful API]
        G --> H[文件处理中间件]
        H --> I[外部API集成]
    end
    
    subgraph "外部服务 External Services"
        J[MinerU API<br/>PDF解析] --> K[LLM API<br/>内容生成]
        L[本地文件存储] --> M[日志系统]
    end
    
    E --> G
    I --> J
    I --> K
```

## 🚀 快速开始

### 环境要求
- **Node.js**: 18.x 或更高版本
- **npm**: 8.x 或更高版本
- **操作系统**: Windows 10+/macOS 10.15+/Linux Ubuntu 20.04+

### 一键启动（推荐）
```bash
# Windows用户
双击运行 `一键启动.bat` 或 `start-all.bat`

# macOS/Linux用户
chmod +x start-all.sh
./start-all.sh
```

### 手动安装
```bash
# 1. 克隆项目
git clone <项目地址>
cd "简历解析 - 0329基础版"

# 2. 安装后端依赖
npm install

# 3. 安装前端依赖
cd modern-ui
npm install
cd ..

# 4. 配置API密钥
cp secrets.example.json secrets.json
# 编辑secrets.json文件，添加您的API密钥

# 5. 启动服务
# 终端1：启动后端
npm start

# 终端2：启动前端
cd modern-ui
npm run dev
```

### 访问应用
- **前端界面**: http://localhost:5176
- **后端API**: http://localhost:3000
- **健康检查**: http://localhost:3000/health

## ⚙️ 配置说明

### API密钥配置
在项目根目录创建 `secrets.json` 文件：

```json
{
  "llm_api": {
    "endpoint": "https://api.example.com/v3/chat/completions",
    "apiKey": "your-llm-api-key-here",
    "model": "example-model-name"
  },
  "mineru_api": {
    "baseUrl": "https://mineru.net/api/v4",
    "token": "your-mineru-api-token-here",
    "mode": "v1"
  }
}
```

### 配置加载优先级
```mermaid
graph LR
    A[secrets.json<br/>统一配置文件] --> B{配置加载}
    C[secret.json<br/>旧版配置] --> B
    D[secret.js<br/>LLM配置] --> B
    E[config.json<br/>用户配置] --> B
    B --> F[系统运行]
```

### 安全提示
- 所有敏感配置文件已自动排除在版本控制之外
- API密钥请妥善保管，定期轮换
- 生产环境建议使用环境变量配置

## 📱 功能模块

### 1. 简历结构化解析
```mermaid
sequenceDiagram
    participant User as 用户
    participant Frontend as 前端界面
    participant Backend as 后端服务
    participant MinerU as MinerU API
    participant LLM as 大模型API
    
    User->>Frontend: 上传PDF简历
    Frontend->>Backend: POST /upload
    Backend->>MinerU: 上传文件并解析
    MinerU-->>Backend: 返回解析结果
    Backend->>LLM: 结构化处理
    LLM-->>Backend: 返回结构化数据
    Backend-->>Frontend: 返回Markdown
    Frontend-->>User: 显示解析结果
```

### 2. AI简历生成
- **智能对话**: 基于上下文理解用户需求
- **模板匹配**: 自动推荐最适合的简历模板
- **实时优化**: 提供内容优化建议和格式调整

### 3. 简历批量筛选
- **多文件并发处理**: 同时处理多份简历
- **智能评分算法**: 基于职位要求自动评分
- **可视化报告**: 生成详细的分析报告

## 🛠️ 技术栈

### 前端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18.x | 前端框架 |
| TypeScript | 5.x | 类型安全 |
| Vite | 4.x | 构建工具 |
| Tailwind CSS | 3.x | 样式系统 |
| Zustand | 4.x | 状态管理 |
| React Query | 5.x | 数据同步 |
| Framer Motion | 10.x | 动画效果 |

### 后端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | 18.x | 运行时环境 |
| Express | 4.x | Web框架 |
| Multer | 1.x | 文件上传 |
| Axios | 1.x | HTTP客户端 |
| Winston | 3.x | 日志系统 |

### 开发工具
- **代码质量**: ESLint + Prettier + Husky
- **类型检查**: TypeScript严格模式
- **热重载**: 前后端开发服务器热更新
- **调试工具**: Chrome DevTools + VS Code调试

## 📁 项目结构

```
简历解析 - 0329基础版/
├── server.js                 # 后端主服务
├── package.json             # 后端依赖
├── secrets.example.json     # API配置示例
├── .gitignore              # Git忽略配置
├── modern-ui/              # 前端项目
│   ├── src/
│   │   ├── components/     # 可复用组件
│   │   ├── pages/         # 页面组件
│   │   ├── stores/        # 状态管理
│   │   ├── services/      # API服务
│   │   └── types/         # TypeScript类型
│   ├── package.json       # 前端依赖
│   └── vite.config.ts     # 构建配置
├── uploads/               # 上传文件存储
├── logs/                  # 系统日志
└── prompts/               # AI提示词模板
```

## 🔧 开发指南

### 环境设置
```bash
# 安装开发依赖
npm install --save-dev

# 配置开发环境
cp .env.example .env
```

### 开发命令
```bash
# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 代码质量检查
npm run lint

# 类型检查
npm run type-check
```

### 测试
```bash
# 运行单元测试
npm test

# 运行集成测试
npm run test:integration

# 生成测试报告
npm run test:coverage
```

## 🚢 部署指南

### 生产环境部署
```bash
# 1. 构建前端
cd modern-ui
npm run build

# 2. 启动生产服务
npm run preview

# 3. 使用进程管理
pm2 start server.js --name "resume-parser"
```

### Docker部署
```dockerfile
# 使用官方镜像
FROM node:18-alpine

# 设置工作目录
WORKDIR /app

# 复制文件
COPY package*.json ./
COPY server.js ./
COPY modern-ui/ ./modern-ui/

# 安装依赖
RUN npm install
RUN cd modern-ui && npm install

# 构建前端
RUN cd modern-ui && npm run build

# 暴露端口
EXPOSE 3000 5176

# 启动命令
CMD ["npm", "start"]
```

### 云平台部署
- **Vercel**: 适合前端部署
- **Railway**: 全栈部署解决方案
- **Docker Compose**: 多服务编排部署

## 📈 性能优化

### 前端优化
- **代码分割**: 按路由懒加载组件
- **图片优化**: 自动压缩和懒加载
- **缓存策略**: 智能缓存API响应
- **虚拟列表**: 大数据列表性能优化

### 后端优化
- **连接池**: 外部API连接复用
- **请求合并**: 减少外部API调用
- **文件流处理**: 大文件内存优化
- **错误重试**: 智能故障恢复机制

## 🔒 安全特性

### 数据安全
- **本地化处理**: 敏感数据不离开用户环境
- **配置分离**: API密钥独立存储管理
- **输入验证**: 严格的输入验证和过滤
- **访问控制**: 完善的权限控制机制

### API安全
- **CORS配置**: 严格的前端域名限制
- **请求限流**: 防止API滥用攻击
- **日志审计**: 完整的操作日志记录
- **错误处理**: 安全的错误信息返回

## 🤝 贡献指南

### 开发流程
1. Fork项目仓库
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 创建Pull Request

### 代码规范
- 遵循TypeScript严格模式
- 使用ESLint和Prettier代码格式化
- 编写单元测试和集成测试
- 更新相关文档

### 提交信息规范
- `feat`: 新功能
- `fix`: Bug修复
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 代码重构
- `test`: 测试相关
- `chore`: 构建过程或辅助工具变更

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 📞 支持与反馈

- **问题反馈**: 通过GitHub Issues提交问题
- **功能建议**: 欢迎提交功能建议和改进意见
- **技术交流**: 加入开发者社区交流技术细节

## 🎯 未来发展

### 近期计划
- [ ] 增加更多简历模板
- [ ] 优化AI生成算法
- [ ] 完善移动端适配
- [ ] 增强批量处理能力

### 长期规划
- [ ] 多语言国际化支持
- [ ] 云端协作功能
- [ ] 智能推荐系统
- [ ] 生态系统集成

---

**感谢使用简历解析系统！** 如果您觉得这个项目有用，请给个Star ⭐ 支持我们的工作！

> 注意：本项目为开源项目，使用外部API服务可能产生相关费用，请根据实际使用情况配置和管理API配额。