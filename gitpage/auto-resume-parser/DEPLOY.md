# 简历解析工具 - GitHub Pages 版本

2026中国大学生计算机设计大赛人工智能赛道参赛作品

## 功能特性

- 📄 支持PDF、Markdown、TXT文件上传
- 💡 使用豆包大模型进行简历信息提取
- 📋 生成结构化简历表单
- ✨ 支持文本一键润色
- 🎨 美观的四列布局界面
- 🔧 灵活的简历模板管理

## 部署到GitHub Pages

### 方法一：直接上传到仓库

1. 在GitHub上创建一个新仓库
2. 将 `pages` 文件夹中的所有文件上传到仓库
3. 进入仓库的 **Settings** 页面
4. 在左侧菜单中找到 **Pages**
5. 在 **Build and deployment** 部分：
   - Source: 选择 `Deploy from a branch`
   - Branch: 选择 `main` 或 `master` 分支
   - 文件夹: 选择 `/ (root)`
6. 点击 **Save**
7. 等待几分钟，页面会自动部署完成
8. 访问地址：`https://你的用户名.github.io/仓库名/`

### 方法二：使用gh-pages分支

```bash
# 1. 克隆仓库
git clone https://github.com/你的用户名/仓库名.git
cd 仓库名

# 2. 创建gh-pages分支
git checkout --orphan gh-pages
git rm -rf .

# 3. 复制pages文件夹内容到根目录
# 手动复制 pages/ 中的所有文件到仓库根目录

# 4. 提交并推送
git add .
git commit -m "Deploy to GitHub Pages"
git push origin gh-pages
```

然后在仓库的 Settings > Pages 中：
- Source: `Deploy from a branch`
- Branch: `gh-pages`
- 文件夹: `/ (root)`

## 使用说明

### 1. 配置API Key

在页面左侧的API配置区域输入你的 Volcengine Ark API Key

API Key格式：`sk-...`

### 2. 上传简历

- **方式一**：点击上传区域，选择PDF/Markdown/TXT文件
- **方式二**：直接拖拽文件到上传区域
- **方式三**：点击"解析PDF"按钮，直接粘贴Markdown内容

### 3. 生成简历表单

1. 上传或粘贴Markdown内容后
2. 点击"📋 生成简历表单"按钮
3. 等待大模型处理完成
4. 在右侧查看和编辑结构化的简历信息

### 4. 润色文本

- 在描述性质的字段旁会出现"✨ 润色"按钮
- 点击按钮可自动润色文本内容

### 5. 导出简历

- 点击"📥 导出"按钮
- 简历会以Markdown格式下载

## 技术说明

### 纯前端架构

本项目是纯前端应用，无需后端服务器：
- 所有API调用直接在浏览器中完成
- API Key仅存储在本地浏览器的localStorage中
- 数据不会上传到第三方服务器

### 配置文件

- `config.js` - 应用配置（API端点、模型名称、简历模板）
- `styles.css` - 样式文件
- `app.js` - 核心逻辑

### API配置

在 `config.js` 中可以修改：

```javascript
const APP_CONFIG = {
    llm: {
        endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
        model: 'doubao-seed-2-0-lite-260215'
    },
    // ...
};
```

### 简历模板

在 `config.js` 的 `APP_CONFIG.template.sections` 中可以自定义简历模板，支持：
- 添加/删除简历部分
- 自定义字段
- 多种字段类型（text、textarea、number、date、select、radio、checkbox）
- 支持多段经历

## 注意事项

1. **API Key安全**：API Key仅保存在本地，不会上传到服务器
2. **跨域问题**：PDF转Markdown功能因跨域限制暂不支持，建议先手动转换为Markdown
3. **浏览器兼容**：建议使用Chrome、Edge等现代浏览器
4. **数据存储**：简历模板保存在localStorage中，清除浏览器数据会丢失自定义模板

## 本地开发

```bash
# 进入pages目录
cd pages

# 使用任何HTTP服务器运行，例如：
python -m http.server 8080
# 或
npx serve .
# 或
npx http-server .
```

然后在浏览器中访问 `http://localhost:8080`

## 许可证

本项目仅供学习交流使用。
