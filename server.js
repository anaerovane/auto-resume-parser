const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const fetch = require('node-fetch');
const AdmZip = require('adm-zip');
const logger = require('./logger');

// 配置管理 - 优先从secrets.json加载，支持向后兼容
const SECRETS_JSON_PATH = path.join(__dirname, 'secrets.json');
const SECRET_JSON_PATH = path.join(__dirname, 'secret.json');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const SECRET_JS_PATH = path.join(__dirname, 'secret.js');

// 全局配置变量
let LLM_CONFIG = {
    endpoint: '',
    apiKey: '',
    model: ''
};

let MINERU_V4 = {
    baseUrl: 'https://mineru.net/api/v4',
    token: '',
    mode: 'v4'  // 'v1' = 纯文本, 'v4' = 图文
};

// 加载配置文件
function loadAllConfig() {
    try {
        // 1. 优先尝试从secrets.json加载（统一配置文件）
        if (fs.existsSync(SECRETS_JSON_PATH)) {
            const secrets = JSON.parse(fs.readFileSync(SECRETS_JSON_PATH, 'utf8'));

            // 加载LLM配置
            if (secrets.llm_api) {
                LLM_CONFIG.endpoint = secrets.llm_api.endpoint || '';
                LLM_CONFIG.apiKey = secrets.llm_api.apiKey || '';
                LLM_CONFIG.model = secrets.llm_api.model || '';
            }

            // 加载MinerU配置
            if (secrets.mineru_api) {
                MINERU_V4.baseUrl = secrets.mineru_api.baseUrl || 'https://mineru.net/api/v4';
                MINERU_V4.token = secrets.mineru_api.token || '';
                MINERU_V4.mode = secrets.mineru_api.mode || 'v4';
            }

            logger.info('已从 secrets.json 加载配置');
            return;
        }

        // 2. 如果secrets.json不存在，尝试从secret.json加载（旧版统一配置）
        if (fs.existsSync(SECRET_JSON_PATH)) {
            const secrets = JSON.parse(fs.readFileSync(SECRET_JSON_PATH, 'utf8'));

            // 加载LLM配置
            if (secrets.llm_api) {
                LLM_CONFIG.endpoint = secrets.llm_api.endpoint || '';
                LLM_CONFIG.apiKey = secrets.llm_api.apiKey || '';
                LLM_CONFIG.model = secrets.llm_api.model || '';
            }

            // 加载MinerU配置
            if (secrets.mineru_api) {
                MINERU_V4.baseUrl = secrets.mineru_api.baseUrl || 'https://mineru.net/api/v4';
                MINERU_V4.token = secrets.mineru_api.token || '';
                MINERU_V4.mode = secrets.mineru_api.mode || 'v4';
            }

            logger.info('已从 secret.json 加载配置');
            return;
        }

        // 3. 如果以上都不存在，尝试从secret.js和config.json加载（向后兼容）
        logger.info('secrets.json 和 secret.json 都不存在，尝试从旧配置文件加载');

        // 从secret.js加载LLM配置
        if (fs.existsSync(SECRET_JS_PATH)) {
            try {
                const { LLM_CONFIG: oldLLMConfig } = require(SECRET_JS_PATH);
                Object.assign(LLM_CONFIG, oldLLMConfig);
                logger.info('已从 secret.js 加载LLM配置');
            } catch (e) {
                logger.warn('加载 secret.js 失败:', e.message);
            }
        }

        // 从config.json加载配置（包括MinerU）
        if (fs.existsSync(CONFIG_PATH)) {
            try {
                const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
                Object.assign(LLM_CONFIG, cfg);
                if (cfg.mineruBaseUrl) MINERU_V4.baseUrl = cfg.mineruBaseUrl;
                if (cfg.mineruToken) MINERU_V4.token = cfg.mineruToken;
                if (cfg.mineruMode) MINERU_V4.mode = cfg.mineruMode;
                logger.info('已从 config.json 加载配置');
            } catch (e) {
                logger.warn('加载 config.json 失败:', e.message);
            }
        }

    } catch (e) {
        logger.error('加载配置文件失败:', e.message);
    }
}

// 保存配置到config.json（保持向后兼容）
function saveConfig(cfg) {
    try {
        const current = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8') || '{}');
        const merged = { ...current, ...cfg };
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(merged, null, 2));

        // 更新内存中的配置
        Object.assign(LLM_CONFIG, cfg);
        if (cfg.mineruBaseUrl !== undefined) MINERU_V4.baseUrl = cfg.mineruBaseUrl;
        if (cfg.mineruToken !== undefined) MINERU_V4.token = cfg.mineruToken;
        if (cfg.mineruMode !== undefined) MINERU_V4.mode = cfg.mineruMode;

        logger.info('配置已保存到 config.json');
    } catch (e) {
        logger.error('保存配置失败:', e.message);
    }
}

// 初始化加载配置
loadAllConfig();

const app = express();
const PORT = 3000;

// 添加CORS支持
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// 确保目录存在
const uploadDir = path.join(__dirname, 'uploads');
const promptsDir = path.join(__dirname, 'prompts');
const extractedDir = path.join(__dirname, 'extracted-images');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(promptsDir)) fs.mkdirSync(promptsDir, { recursive: true });
if (!fs.existsSync(extractedDir)) fs.mkdirSync(extractedDir, { recursive: true });

// 配置multer上传
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('只允许上传PDF文件'));
        }
    },
    limits: { fileSize: 10 * 1024 * 1024 }
});

// 允许CORS
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

// 解析JSON
app.use(express.json());
app.use(express.static(__dirname));
app.use('/extracted-images', express.static(extractedDir));

// 请求日志中间件
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.http(`${req.method} ${req.url} ${res.statusCode} ${duration}ms`);
    });
    next();
});

const MINERU_API = 'https://mineru.net/api/v1/agent';

// 加载prompts
function loadPrompt(name) {
    const filePath = path.join(promptsDir, name);
    if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath, 'utf8');
    }
    return '';
}

// 加载简历模板
function loadResumeTemplate() {
    const templatePath = path.join(promptsDir, 'resume_template.json');
    if (fs.existsSync(templatePath)) {
        return JSON.parse(fs.readFileSync(templatePath, 'utf8'));
    }
    return { sections: [] };
}

// 保存简历模板
function saveResumeTemplate(template) {
    const templatePath = path.join(promptsDir, 'resume_template.json');
    fs.writeFileSync(templatePath, JSON.stringify(template, null, 2));
}

// 文件上传到MinerU
app.post('/upload', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '未选择文件' });
        }

        const filePath = req.file.path;
        const fileName = req.file.originalname;

        logger.info('文件已保存:', filePath);

        // 根据配置模式选择 API：v4(图文) 或 v1(纯文本)
        const useV4 = MINERU_V4.mode === 'v4' && MINERU_V4.token;

        if (useV4) {
            logger.info('[v4] 使用 MinerU v4 批量 API...');
            const batchUrl = `${MINERU_V4.baseUrl}/file-urls/batch`;
            const response = await fetch(batchUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${MINERU_V4.token}`
                },
                body: JSON.stringify({
                    files: [{ name: fileName, data_id: 'upload_' + Date.now() }],
                    model_version: 'vlm',
                    enable_formula: false,
                    enable_table: true
                })
            });

            const responseData = await response.json();
            if (responseData.code !== 0) {
                throw new Error(responseData.msg || '获取上传链接失败');
            }

            const batchId = responseData.data.batch_id;
            const uploadUrl = responseData.data.file_urls[0];
            logger.info('[v4] batch_id:', batchId);

            // 上传文件到 OSS
            logger.info('[v4] 正在上传文件到OSS...');
            const fileBuffer = fs.readFileSync(filePath);
            const uploadResponse = await fetch(uploadUrl, {
                method: 'PUT',
                headers: { 'Content-Length': fileBuffer.length },
                body: fileBuffer
            });

            if (uploadResponse.status !== 200) {
                throw new Error('文件上传到OSS失败');
            }

            fs.unlinkSync(filePath);
            res.json({ success: true, useV4: true, batchId, filename: fileName, size: req.file.size });
        } else {
            logger.info('[v1] 使用 MinerU v1 接口（纯文本）...');
            const parseFileUrl = `${MINERU_API}/parse/file`;
            const response = await fetch(parseFileUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ file_name: fileName, language: 'ch' })
            });

            const responseData = await response.json();
            if (responseData.code !== 0) {
                throw new Error(responseData.msg || '获取上传链接失败');
            }

            const taskId = responseData.data.task_id;
            const ossUploadUrl = responseData.data.file_url;
            logger.info('获取到任务ID:', taskId);

            logger.info('正在上传文件到OSS...');
            const fileBuffer = fs.readFileSync(filePath);
            const uploadResponse = await fetch(ossUploadUrl, {
                method: 'PUT',
                body: fileBuffer
            });

            if (uploadResponse.status !== 200 && uploadResponse.status !== 201) {
                throw new Error('文件上传到OSS失败');
            }

            fs.unlinkSync(filePath);
            res.json({ success: true, useV4: false, taskId, filename: fileName, size: req.file.size });
        }
    } catch (error) {
        logger.error('上传错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 转换PDF为Markdown
app.post('/convert', async (req, res) => {
    try {
        const { taskId, batchId, useV4 } = req.body;
        
        console.log('\n' + '='.repeat(60));
        console.log('📄 [转换API] 收到转换请求');
        console.log('  taskId:', taskId);
        console.log('  batchId:', batchId);
        console.log('  useV4:', useV4);
        console.log('='.repeat(60));

        // v4 图文模式：使用 batchId 查询
        if (useV4 && batchId) {
            console.log('[v4] 使用图文模式解析...');
            logger.info('[v4] 开始轮询解析结果:', batchId);
            const queryUrl = `${MINERU_V4.baseUrl}/extract-results/batch/${batchId}`;
            let zipUrl = null;

            for (let i = 0; i < 40; i++) {
                await new Promise(resolve => setTimeout(resolve, 5000));
                const statusResponse = await fetch(queryUrl, {
                    headers: { 'Authorization': `Bearer ${MINERU_V4.token}` }
                });
                const statusData = await statusResponse.json();

                if (statusData.code === 0 && statusData.data.extract_result) {
                    const results = statusData.data.extract_result;
                    if (results.length > 0 && results[0].state === 'done') {
                        zipUrl = results[0].full_zip_url;
                        break;
                    } else if (results.length > 0 && results[0].state === 'failed') {
                        throw new Error(results[0].err_msg || 'v4 解析失败');
                    }
                }
            }

            if (!zipUrl) throw new Error('v4 解析超时');

            // 下载 zip 并解压提取 markdown 和图片
            const zipResponse = await fetch(zipUrl);
            const zipBuffer = await zipResponse.buffer();

            const AdmZip = require('adm-zip');
            const zip = new AdmZip(zipBuffer);
            const zipEntries = zip.getEntries();

            let markdown = '';
            const images = [];

            for (const entry of zipEntries) {
                if (entry.entryName.endsWith('full.md') && !entry.isDirectory) {
                    markdown = entry.getData().toString('utf-8');
                }
                const imgExts = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'];
                if (imgExts.some(ext => entry.entryName.toLowerCase().endsWith(ext)) && !entry.isDirectory) {
                    const imgName = path.basename(entry.entryName);
                    const imgDir = path.join(uploadDir, 'images');
                    if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir, { recursive: true });
                    const imgPath = path.join(imgDir, imgName);
                    fs.writeFileSync(imgPath, entry.getData());
                    images.push({ name: imgName, path: `/uploads/images/${imgName}` });
                }
            }

            if (!markdown) throw new Error('zip 中未找到 full.md');

            // 替换 markdown 中的图片路径为服务器路径
            images.forEach(img => {
                const escaped = img.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                markdown = markdown.replace(new RegExp(escaped, 'g'), img.path);
            });

            res.json({ success: true, markdown, images, mode: 'v4' });
            return;
        }

        // v1 纯文本模式
        if (!taskId) {
            console.log('❌ 缺少taskId，且useV4为false');
            return res.status(400).json({ error: '缺少taskId' });
        }

        console.log('[v1] 使用纯文本模式，taskId:', taskId);
        logger.info('[v1] 开始轮询任务结果:', taskId);

        let timeout = 120;
        const interval = 3;
        let elapsed = 0;

        while (elapsed < timeout) {
            try {
                logger.info(`查询任务状态 ${elapsed}s...`);
                const statusResponse = await fetch(`${MINERU_API}/parse/${taskId}`);
                const statusData = await statusResponse.json();
                const state = statusData.data.state;

                if (state === 'done') {
                    const markdownUrl = statusData.data.markdown_url;
                    console.log('  ✅ MinerU解析完成');
                    console.log('  Markdown URL:', markdownUrl);
                    const mdResponse = await fetch(markdownUrl);
                    const markdown = await mdResponse.text();
                    console.log('  Markdown长度:', markdown.length, '字符');
                    console.log('  Markdown预览:', markdown.substring(0, 200));
                    console.log('='.repeat(60));
                    res.json({ success: true, markdown, mode: 'v1' });
                    return;
                } else if (state === 'failed') {
                    console.log('  ❌ MinerU解析失败:', statusData.data.err_msg);
                    throw new Error(statusData.data.err_msg || '解析失败');
                }
            } catch (e) {
                logger.error('查询状态错误:', e);
            }

            await new Promise(resolve => setTimeout(resolve, interval * 1000));
            elapsed += interval;
        }

        throw new Error('任务处理超时');
    } catch (error) {
        logger.error('转换错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// ===== MinerU v4 批量解析接口（主接口，支持图片提取）=====

// 上传 v2 - MinerU v4 批量 API
app.post('/upload-v2', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '未选择文件' });
        }
        if (!MINERU_V4.token) {
            logger.warn('MinerU v4 Token 未配置，回退到 v1 接口');
            return res.status(200).json({ useFallback: true, error: 'MinerU Token 未配置' });
        }

        const filePath = req.file.path;
        const fileName = req.file.originalname;
        logger.info('[v4] 文件已保存:', filePath);

        // Step 1: 申请上传链接
        logger.info('[v4] 正在申请上传链接...');
        const batchUrl = `${MINERU_V4.baseUrl}/file-urls/batch`;
        const response = await fetch(batchUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${MINERU_V4.token}`
            },
            body: JSON.stringify({
                files: [{ name: fileName, data_id: 'upload_' + Date.now() }],
                model_version: 'vlm',
                enable_formula: false,
                enable_table: true
            })
        });

        const responseData = await response.json();
        if (responseData.code !== 0) {
            logger.warn('[v4] 申请上传链接失败:', responseData.msg, '，回退到 v1');
            fs.unlinkSync(filePath);
            return res.status(200).json({ useFallback: true, error: responseData.msg });
        }

        const batch_id = responseData.data.batch_id;
        const file_urls = responseData.data.file_urls;
        logger.info('[v4] batch_id:', batch_id);

        // Step 2: 上传文件到 OSS
        logger.info('[v4] 正在上传文件到 OSS...');
        const fileBuffer = fs.readFileSync(filePath);
        const uploadResponse = await fetch(file_urls[0], {
            method: 'PUT',
            body: fileBuffer
        });

        if (uploadResponse.status !== 200) {
            logger.warn('[v4] 上传失败:', uploadResponse.status, '，回退到 v1');
            fs.unlinkSync(filePath);
            return res.status(200).json({ useFallback: true, error: 'OSS上传失败' });
        }

        fs.unlinkSync(filePath);
        logger.info('[v4] 上传成功');
        res.json({ success: true, batchId: batch_id, filename: fileName, size: req.file.size });
    } catch (error) {
        logger.error('[v4] 上传错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 转换 v2 - MinerU v4 批量查询 + 下载解压 + 提取 Markdown 和图片
app.post('/convert-v2', async (req, res) => {
    try {
        const { batchId } = req.body;
        if (!batchId) {
            return res.status(400).json({ error: '缺少batchId' });
        }
        if (!MINERU_V4.token) {
            return res.status(500).json({ error: 'MinerU Token 未配置' });
        }

        logger.info('[v4] 开始轮询解析结果:', batchId);

        // 轮询解析状态
        const queryUrl = `${MINERU_V4.baseUrl}/extract-results/batch/${batchId}`;
        let zipUrl = null;
        let maxRetries = 40;

        for (let i = 0; i < maxRetries; i++) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            const statusResponse = await fetch(queryUrl, {
                headers: { 'Authorization': `Bearer ${MINERU_V4.token}` }
            });
            const statusData = await statusResponse.json();

            if (statusData.code === 0 && statusData.data && statusData.data.extract_result) {
                const results = statusData.data.extract_result;
                for (const r of results) {
                    if (r.state === 'done') {
                        zipUrl = r.full_zip_url;
                        break;
                    } else if (r.state === 'failed') {
                        throw new Error(r.err_msg || 'v4 解析失败');
                    }
                }
                if (results[0] && results[0].extract_progress) {
                    const p = results[0].extract_progress;
                    logger.info(`[v4] 解析进度: ${p.extracted_pages}/${p.total_pages} 页`);
                }
            }
            if (zipUrl) break;
        }

        if (!zipUrl) {
            throw new Error('v4 解析超时');
        }

        logger.info('[v4] 解析完成，正在下载结果:', zipUrl);

        // 下载 zip
        const zipResponse = await fetch(zipUrl);
        if (!zipResponse.ok) throw new Error('下载结果失败');
        const zipBuffer = await zipResponse.buffer();

        // 创建提取目录
        const extractId = 'v4_' + batchId;
        const targetDir = path.join(extractedDir, extractId);
        if (fs.existsSync(targetDir)) {
            fs.rmSync(targetDir, { recursive: true });
        }
        fs.mkdirSync(targetDir, { recursive: true });

        // 解压
        const zip = new AdmZip(zipBuffer);
        zip.extractAllTo(targetDir, true);
        logger.info('[v4] 解压完成:', targetDir);

        // 读取 markdown
        let markdown = '';
        const mdFile = path.join(targetDir, 'full.md');
        if (fs.existsSync(mdFile)) {
            markdown = fs.readFileSync(mdFile, 'utf-8');
        } else {
            // 尝试查找 md 文件
            const found = findFileRecursive(targetDir, '.md');
            if (found) markdown = fs.readFileSync(found, 'utf-8');
        }

        // 查找图片
        const images = [];
        const imgDir = path.join(targetDir, 'images');
        if (fs.existsSync(imgDir)) {
            const imgFiles = fs.readdirSync(imgDir);
            for (const imgFile of imgFiles) {
                const imgPath = path.join(imgDir, imgFile);
                const stat = fs.statSync(imgPath);
                if (stat.isFile()) {
                    const imgUrl = `/extracted-images/${extractId}/images/${imgFile}`;
                    images.push({ name: imgFile, url: imgUrl, size: stat.size });
                }
            }
        }
        logger.info(`[v4] 找到 ${images.length} 张图片, markdown ${markdown.length} 字符`);

        res.json({ success: true, markdown, images, batchId });
    } catch (error) {
        logger.error('[v4] 转换错误:', error);
        res.status(500).json({ error: error.message });
    }
});

function findFileRecursive(dir, ext) {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
        const fullPath = path.join(dir, item.name);
        if (item.isDirectory()) {
            const found = findFileRecursive(fullPath, ext);
            if (found) return found;
        } else if (item.name.endsWith(ext)) {
            return fullPath;
        }
    }
    return null;
}

// MinerU 配置 API
app.get('/api/mineru-config', (req, res) => {
    res.json({
        baseUrl: MINERU_V4.baseUrl,
        fullToken: MINERU_V4.token || '',
        token: MINERU_V4.token ? MINERU_V4.token.substring(0, 10) + '...' : '',
        hasToken: !!MINERU_V4.token,
        mode: MINERU_V4.mode || 'v4'
    });
});

app.post('/api/mineru-config', (req, res) => {
    try {
        const { baseUrl, token, mode } = req.body;
        const cfg = {};
        if (baseUrl) cfg.mineruBaseUrl = baseUrl;
        if (token) cfg.mineruToken = token;
        if (mode) cfg.mineruMode = mode;
        saveConfig(cfg);
        res.json({ success: true });
    } catch (error) {
        logger.error('保存MinerU配置失败:', error);
        res.status(500).json({ error: error.message });
    }
});

// ===== 旧版 MinerU v1 接口（备用）=====

// 获取简历模板
app.get('/api/template', (req, res) => {
    try {
        const template = loadResumeTemplate();
        res.json({ success: true, template });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 保存简历模板
app.post('/api/template', (req, res) => {
    try {
        const { template } = req.body;
        saveResumeTemplate(template);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 格式化简历为JSON表单（支持多段经历）
app.post('/api/format', async (req, res) => {
    try {
        const { markdown, template } = req.body;
        const resumeTemplate = template || loadResumeTemplate();

        logger.info('正在调用LLM格式化简历...');

        const systemPrompt = `你是一个专业的简历信息提取专家。请从输入的简历内容中提取信息，按照给定的JSON格式输出。

重要要求：
1. 只输出JSON，不要任何其他解释文字
2. 对于allowMultiple为true的部分（实习经历、工作经历等），如果有多段，应该返回一个数组，每一项包含该部分的所有字段
3. 对于allowMultiple为false的部分，返回单个对象
4. 如果某个字段在简历中找不到对应信息，value保持为空字符串""
5. 严格按照JSON格式输出
6. 特别注意时间字段的提取！时间通常出现在每段经历的标题附近！
7. 日期格式统一为YYYY-MM格式（例如：2024.07 → 2024-07，2024年7月 → 2024-07，2024/7 → 2024-07）
8. 对于"至今"、"现在"、"在读"、"至今"等表示当前的，结束时间可以留空
9. 仔细阅读简历的每一行，特别注意每段经历的标题，时间一定在那里！！
10. 即使只有年份也要填，比如2024 → 2024-01

JSON结构说明：
- 每个section包含：
  - data: 如果allowMultiple为true，是一个数组；否则是单个对象
  - 每个对象包含该section的所有字段`;

        // 构建JSON Schema示例
        const schemaExample = {};
        for (const section of resumeTemplate.sections) {
            if (!section.enabled) continue;

            const sectionData = {};
            for (const field of section.fields) {
                sectionData[field.id] = "";
            }

            if (section.allowMultiple) {
                schemaExample[section.id] = {
                    name: section.name,
                    allowMultiple: true,
                    data: [sectionData]
                };
            } else {
                schemaExample[section.id] = {
                    name: section.name,
                    allowMultiple: false,
                    data: sectionData
                };
            }
        }

        const schemaJson = JSON.stringify(schemaExample, null, 2);

        const userPrompt = `
## JSON格式示例
${schemaJson}

## 输入简历内容
${markdown}

请输出符合上面格式的JSON。对于有多段经历的部分，请在data数组中包含所有经历。`;

        const response = await fetch(LLM_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
            },
            body: JSON.stringify({
                model: LLM_CONFIG.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                temperature: 0.1,
                max_tokens: 8000
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API调用失败: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const llmOutput = data.choices[0].message.content;

        logger.info('LLM输出:', llmOutput);

        // 解析LLM返回的JSON
        let formData;
        try {
            const jsonMatch = llmOutput.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                formData = JSON.parse(jsonMatch[0]);
            } else {
                formData = JSON.parse(llmOutput);
            }
            logger.info('成功解析JSON:', JSON.stringify(formData, null, 2));
        } catch (e) {
            logger.error('解析JSON失败，使用空模板:', e);
            formData = schemaExample;
        }

        // 验证并标准化formData结构
        logger.info('正在验证数据结构...');
        for (const section of resumeTemplate.sections) {
            if (!section.enabled) continue;

            const sectionData = formData[section.id];
            if (!sectionData) {
                logger.warn(`警告: 缺少section ${section.id}，使用默认值`);
                if (section.allowMultiple) {
                    formData[section.id] = { name: section.name, allowMultiple: true, data: [] };
                } else {
                    const emptyData = {};
                    for (const field of section.fields) {
                        emptyData[field.id] = "";
                    }
                    formData[section.id] = { name: section.name, allowMultiple: false, data: emptyData };
                }
                continue;
            }

            // 确保data字段存在
            if (section.allowMultiple) {
                if (!Array.isArray(sectionData.data)) {
                    logger.warn(`警告: ${section.id}.data 不是数组，重置为空数组`);
                    sectionData.data = [];
                }
                // 确保数组中的每个对象都有所有字段
                for (let i = 0; i < sectionData.data.length; i++) {
                    const exp = sectionData.data[i];
                    for (const field of section.fields) {
                        if (exp[field.id] === undefined) {
                            exp[field.id] = "";
                        }
                    }
                }
            } else {
                if (!sectionData.data || typeof sectionData.data !== 'object') {
                    logger.warn(`警告: ${section.id}.data 不是对象，重置为空对象`);
                    const emptyData = {};
                    for (const field of section.fields) {
                        emptyData[field.id] = "";
                    }
                    sectionData.data = emptyData;
                } else {
                    // 确保每个字段都存在
                    for (const field of section.fields) {
                        if (sectionData.data[field.id] === undefined) {
                            sectionData.data[field.id] = "";
                        }
                    }
                }
            }
        }

        // 验证并标准化formData中的所有日期格式
        logger.info('正在标准化日期格式...');
        for (const section of resumeTemplate.sections) {
            if (!section.enabled) continue;
            const sectionData = formData[section.id];
            if (!sectionData) continue;

            // 找到这个section中的日期字段
            for (const field of section.fields) {
                if (field.type === 'date' || field.id.toLowerCase().includes('date')) {
                    if (section.allowMultiple && Array.isArray(sectionData.data)) {
                        for (let i = 0; i < sectionData.data.length; i++) {
                            if (sectionData.data[i][field.id]) {
                                sectionData.data[i][field.id] = convertDateFormat(sectionData.data[i][field.id]);
                            }
                        }
                    } else if (!section.allowMultiple && sectionData.data) {
                        if (sectionData.data[field.id]) {
                            sectionData.data[field.id] = convertDateFormat(sectionData.data[field.id]);
                        }
                    }
                }
            }
        }

        // 专门解析时间字段
        logger.info('正在专门解析时间字段...');
        formData = await parseTimeFields(markdown, formData, resumeTemplate);

        logger.info('最终formData:', JSON.stringify(formData, null, 2));
        res.json({ success: true, formData, rawOutput: llmOutput });
    } catch (error) {
        logger.error('格式化错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 转换时间格式为YYYY-MM-DD格式（HTML date输入需要完整日期）
function convertDateFormat(dateStr) {
    if (!dateStr || !dateStr.trim()) return '';
    dateStr = dateStr.trim();
    // 如果已经是完整格式，直接返回
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    // 如果是YYYY-MM格式，补充为YYYY-MM-01
    if (/^\d{4}-\d{2}$/.test(dateStr)) return dateStr + '-01';
    // 如果是YYYY.MM格式，转换为YYYY-MM-01
    if (/^\d{4}\.\d{2}$/.test(dateStr)) return dateStr.replace('.', '-') + '-01';
    // 如果是YYYY/MM格式，转换为YYYY-MM-01
    if (/^\d{4}\/\d{2}$/.test(dateStr)) return dateStr.replace('/', '-') + '-01';
    // 如果是YYYY年MM月格式，转换为YYYY-MM-01
    const chineseDateMatch = dateStr.match(/(\d{4})年(\d{1,2})月/);
    if (chineseDateMatch) {
        const year = chineseDateMatch[1];
        const month = chineseDateMatch[2].padStart(2, '0');
        return `${year}-${month}-01`;
    }
    // 如果只有年份，补充为YYYY-01-01
    if (/^\d{4}$/.test(dateStr)) return dateStr + '-01-01';
    return dateStr;
}

// 专门解析时间字段的函数（带超时和容错）
async function parseTimeFields(markdown, formData, resumeTemplate, timeout = 30000) {
    // 使用Promise.race添加超时机制
    const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('时间解析超时')), timeout);
    });

    const parsePromise = (async () => {
        try {
            // 收集所有需要解析时间的字段
            const timeFields = [];
            const fieldContexts = [];

            for (const section of resumeTemplate.sections) {
                if (!section.enabled) continue;

                const sectionData = formData[section.id];
                if (!sectionData) continue;

                // 找到这个section中类型为date或名称包含"日期"、"时间"、"开始"、"结束"的字段
                for (const field of section.fields) {
                    const isTimeField = field.type === 'date' ||
                                        field.id.toLowerCase().includes('date') ||
                                        field.id.toLowerCase().includes('time') ||
                                        (field.id.toLowerCase().includes('start') && field.id.toLowerCase().includes('date')) ||
                                        (field.id.toLowerCase().includes('end') && field.id.toLowerCase().includes('date')) ||
                                        field.label.includes('日期') ||
                                        field.label.includes('时间') ||
                                        (field.label.includes('开始') && field.label.includes('日期')) ||
                                        (field.label.includes('结束') && field.label.includes('日期'));

                    if (isTimeField) {
                        if (section.allowMultiple && Array.isArray(sectionData.data)) {
                            for (let i = 0; i < sectionData.data.length; i++) {
                                const currentValue = sectionData.data[i][field.id] || '';
                                timeFields.push({
                                    sectionId: section.id,
                                    fieldId: field.id,
                                    expIndex: i,
                                    fieldLabel: field.label,
                                    currentValue: currentValue,
                                    sectionName: section.name
                                });
                                fieldContexts.push({
                                    sectionName: section.name,
                                    fieldName: field.label,
                                    expIndex: i,
                                    currentValue: currentValue
                                });
                            }
                        } else if (!section.allowMultiple && sectionData.data) {
                            const currentValue = sectionData.data[field.id] || '';
                            timeFields.push({
                                sectionId: section.id,
                                fieldId: field.id,
                                expIndex: -1,
                                fieldLabel: field.label,
                                currentValue: currentValue,
                                sectionName: section.name
                            });
                            fieldContexts.push({
                                sectionName: section.name,
                                fieldName: field.label,
                                expIndex: -1,
                                currentValue: currentValue
                            });
                        }
                    }
                }
            }

            if (timeFields.length === 0) {
                logger.info('没有需要解析的时间字段');
                return formData;
            }

            logger.info('需要解析的时间字段:', timeFields.length, '个');

            const systemPrompt = `你是一个专业的简历时间信息提取专家。你的任务是从简历内容中精确提取出每个经历的时间信息。

重要要求：
1. 只输出JSON，不要任何其他解释文字
2. 从简历中仔细查找每个经历的开始和结束时间，注意时间通常出现在经历标题旁边或下方
3. 日期格式统一为YYYY-MM，如果只有年份则填YYYY-01（例如：2023年 → 2023-01）
4. 如果确实找不到时间信息，保持为空字符串""
5. 仔细阅读简历的每一行，特别注意每段经历的标题行，时间通常在那里
6. 常见时间格式示例及转换：
   - "2024.07" → "2024-07"
   - "2024年7月" → "2024-07"
   - "2024/7" → "2024-07"
   - "2024/07" → "2024-07"
   - "2024-至今" → "2024-01"（开始时间）或""（结束时间）
   - "2024.07-2025.06" → 开始时间"2024-07"，结束时间"2025-06"
   - "2024年7月-2025年6月" → 开始时间"2024-07"，结束时间"2025-06"
   - "2024.7-至今" → 开始时间"2024-07"，结束时间""
   - "2024" → "2024-01"
7. 对于"至今"、"现在"、"目前"、"在读"、"至今"等，表示当前正在进行，结束时间填空字符串""
8. 先找到对应的经历（公司/学校/项目名称），再在该经历附近找时间信息
9. 不要编造时间信息，如果找不到就返回空字符串`;

            // 构建查询信息，包含更多上下文
            const queryInfo = fieldContexts.map((ctx, i) => {
                let context = `${i + 1}. ${ctx.sectionName}${ctx.expIndex >= 0 ? ` #${ctx.expIndex + 1}` : ''} - ${ctx.fieldName}`;
                // 尝试获取该经历的公司/学校/项目名称作为上下文
                if (ctx.expIndex >= 0) {
                    const sectionData = formData[ctx.sectionId];
                    if (sectionData && sectionData.data && sectionData.data[ctx.expIndex]) {
                        const exp = sectionData.data[ctx.expIndex];
                        let contextValue = '';
                        if (ctx.sectionName.includes('实习') || ctx.sectionName.includes('工作')) {
                            contextValue = exp.field_company || exp.field_position;
                        } else if (ctx.sectionName.includes('教育')) {
                            contextValue = exp.field_school || exp.field_major;
                        } else if (ctx.sectionName.includes('项目')) {
                            contextValue = exp.field_project_name;
                        }
                        if (contextValue) {
                            context += ` (相关: ${contextValue})`;
                        }
                    }
                }
                context += (ctx.currentValue ? ` (已有值: ${ctx.currentValue})` : '');
                return context;
            }).join('\n');

            const userPrompt = `## 简历内容
${markdown}

## 需要提取时间信息的字段
${queryInfo}

## 提取步骤
1. 首先在简历中找到每个经历的标题位置（公司/学校/项目名称）
2. 然后在该标题附近（同一行或紧邻行）查找开始和结束时间
3. 注意时间格式可能是"2024.07-2025.06"、"2024年7月至今"、"2024/07"等
4. 将找到的时间转换为YYYY-MM格式

请输出JSON格式，每个键对应上面的序号(从0开始)，值为提取到的时间(YYYY-MM格式)。例如：
{
  "0": "2024-07",
  "1": "2025-06",
  "2": ""
}

注意：
- 如果找不到时间，返回空字符串""
- 对于"至今"、"现在"等表示当前的，开始时间填实际时间，结束时间填""
- 只输出JSON，不要任何其他文字！`;

            const response = await fetch(LLM_CONFIG.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
                },
                body: JSON.stringify({
                    model: LLM_CONFIG.model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: 0.1,
                    max_tokens: 4000
                })
            });

            if (!response.ok) {
                logger.error('时间解析API调用失败:', response.status);
                return formData;
            }

            const data = await response.json();
            const llmOutput = data.choices[0].message.content;
            logger.info('时间解析LLM输出:', llmOutput);

            // 解析返回的JSON
            let timeResults;
            try {
                const jsonMatch = llmOutput.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    timeResults = JSON.parse(jsonMatch[0]);
                } else {
                    timeResults = JSON.parse(llmOutput);
                }
            } catch (e) {
                logger.error('解析时间结果失败:', e);
                return formData;
            }

            // 更新formData中的时间字段
            for (let i = 0; i < timeFields.length; i++) {
                const field = timeFields[i];
                let newValue = timeResults[i] || timeResults[i.toString()] || '';

                logger.debug(`处理时间字段 ${i}: ${field.sectionName} #${field.expIndex + 1} - ${field.fieldLabel} => 找到值: ${newValue}`);

                // 转换时间格式为HTML日期输入可接受的格式
                newValue = convertDateFormat(newValue);

                if (newValue && newValue.trim()) {
                    if (field.expIndex >= 0) {
                        if (formData[field.sectionId] && formData[field.sectionId].data && formData[field.sectionId].data[field.expIndex]) {
                            formData[field.sectionId].data[field.expIndex][field.fieldId] = newValue;
                            logger.debug(`更新时间: ${field.sectionName} #${field.expIndex + 1} - ${field.fieldLabel}: "${newValue}"`);
                        } else {
                            logger.error(`字段不存在: ${field.sectionId} -> #${field.expIndex} -> ${field.fieldId}`);
                        }
                    } else {
                        if (formData[field.sectionId] && formData[field.sectionId].data) {
                            formData[field.sectionId].data[field.fieldId] = newValue;
                            logger.debug(`更新时间: ${field.sectionName} - ${field.fieldLabel}: "${newValue}"`);
                        }
                    }
                }
            }

            return formData;
        } catch (error) {
            logger.error('时间解析过程中出错:', error);
            return formData;
        }
    })();

    try {
        return await Promise.race([parsePromise, timeoutPromise]);
    } catch (error) {
        logger.error('时间解析错误(超时或失败):', error);
        return formData; // 容错：返回原始数据
    }
}

// 专门解析时间字段的API
app.post('/api/parse-time', async (req, res) => {
    try {
        const { markdown, formData, template } = req.body;
        const resumeTemplate = template || loadResumeTemplate();

        if (!markdown || !formData) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        logger.info('正在专门解析时间字段...');
        const updatedFormData = await parseTimeFields(markdown, formData, resumeTemplate);

        res.json({ success: true, formData: updatedFormData });
    } catch (error) {
        logger.error('时间解析错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 润色文本API
app.post('/api/polish', async (req, res) => {
    try {
        const { text, fieldType = 'description' } = req.body;

        if (!text || text.trim() === '') {
            return res.json({ success: true, polishedText: text || '' });
        }

        logger.info('正在调用LLM润色文本...', { textLength: text.length, fieldType });

        const startTime = Date.now();

        let systemPrompt = `你是一个专业的文本润色专家。请根据字段类型对输入文本进行润色。

重要要求：
1. 保持原意不变
2. 优化表达，使内容更专业、清晰、简洁
3. 增强语言的说服力和表现力
4. 对于技术类描述，突出技术难点、解决方案和成果
5. 对于项目经验，强调个人贡献和价值
6. 对于实习/工作经历，突出职责、成果和技能应用
7. 只返回润色后的文本，不要任何其他解释文字
8. 使用现代汉语，符合简历规范`;

        let userPrompt = `请润色以下${fieldType}文本：\n\n${text}`;

        // 添加超时控制
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒超时

        const response = await fetch(LLM_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
            },
            body: JSON.stringify({
                model: LLM_CONFIG.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                temperature: 0.3,
                max_tokens: 4000
            }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API调用失败: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        
        // 检查返回数据是否有效
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('API返回数据格式异常');
        }
        
        let polishedText = data.choices[0].message.content.trim();
        
        // 如果润色结果为空或与原文相同，尝试使用原文
        if (!polishedText) {
            logger.warn('润色结果为空，使用原文');
            polishedText = text.trim();
        }

        const duration = Date.now() - startTime;
        logger.info('润色完成', { duration: duration + 'ms', originalLength: text.length, polishedLength: polishedText.length });
        res.json({ success: true, polishedText });
    } catch (error) {
        logger.error('润色错误:', error);
        // 如果超时或其他错误，返回原文
        if (error.name === 'AbortError') {
            logger.warn('润色超时，返回原文');
            return res.json({ success: true, polishedText: req.body.text || '', error: '润色超时' });
        }
        res.status(500).json({ error: error.message });
    }
});

// ===== AI 对话生成简历 =====
const aiSessions = new Map();

function buildAiSystemPrompt(template, formData) {
    const enabledSections = template.sections.filter(s => s.enabled);

    // 构建当前表单已有内容的详细摘要
    let existingInfo = '';
    enabledSections.forEach(s => {
        const sd = formData[s.id];
        if (!sd) return;
        if (s.allowMultiple && Array.isArray(sd.data)) {
            if (sd.data.length === 0) {
                existingInfo += `\n- ${s.name}(id:${s.id}): （暂无记录）`;
            } else {
                existingInfo += `\n- ${s.name}(id:${s.id}): 共${sd.data.length}条记录`;
                sd.data.forEach((d, i) => {
                    const info = s.fields.map(f => `${f.label}:${d[f.id] || '(空)'}`).join(', ');
                    existingInfo += `\n  #${i+1}: ${info}`;
                });
            }
        } else if (sd.data) {
            const info = s.fields.map(f => `${f.label}:${sd.data[f.id] || '(空)'}`).join(', ');
            existingInfo += `\n- ${s.name}(id:${s.id}): ${info}`;
        }
    });

    const sectionList = enabledSections.map((s, i) => {
        const fieldList = s.fields.map(f => {
            let desc = f.label;
            if (f.required) desc += '(必填)';
            if (f.options && f.options.length) desc += `，可选: ${f.options.join('/')}`;
            if (f.type === 'date') desc += '(日期格式YYYY-MM或YYYY-MM-DD)';
            desc += `[id:${f.id}]`;
            return desc;
        }).join('、');
        return `${i + 1}. ${s.name}(id:${s.id})${s.allowMultiple ? '(可多条)' : ''}: ${fieldList}`;
    }).join('\n');

    return `你是一个专业的简历生成助手。通过对话引导用户逐步完善简历。

## 当前已收集信息
${existingInfo || '（暂无）'}

## 简历结构（按顺序收集）
${sectionList}

## 工作流程
1. 检查已收集信息，找到下一个未完成的部分
2. 自然友好地引导用户填写该部分
3. 如果部分允许多条，先问有几条经历，再逐条收集
4. 用户可能分多次回答才填完一条经历，你必须将新信息合并到该条已有数据中
5. 对用户回答的内容适当润色

## 输出要求
严格输出如下JSON，不要任何其他文字：
{
  "reply": "对用户说的话",
  "targetSectionId": "当前正在填写的section id",
  "targetSectionName": "当前正在填写的section名称",
  "completed": false,
  "extractedData": {
    "section_id": {
      "name": "部分名称",
      "allowMultiple": true/false,
      "action": "add/replace/merge_last",
      "data": { ... } 或 "data": [{ ... }]
    }
  }
}

extractedData 说明：
- key 必须是真实的 section id（如 sec_personal、sec_education、sec_internship、sec_work、sec_project、sec_campus、sec_skills、sec_other、sec_job_intention）
- data: 对象的 key 优先使用字段 id（如 field_name、field_phone），也可使用字段 label（如 姓名、电话）

action 说明（非常重要！）：
- 单段section：始终用 "replace"
- 多段section：
  - "add" = 用户新增一条经历（data是包含该条所有字段的对象）
  - "replace" = 替换整个section的所有数据（data是完整数组，包含所有已有条目+修改）
  - "merge_last" = 用户在补充当前正在填写的最后一条经历的信息，data是该条经历的完整对象（你负责把新旧信息合并）

当用户分多次回答来填写同一条经历时（如先说学校，再说专业和日期），你必须用 "merge_last" 将新信息合并到最后一条记录中。

## 日期处理（重要！）
- 如果用户提供的时间是一个范围（如 "2022.09到2026.06"、"2022-09~2026-06"、"2022年9月-2026年6月" 等），你必须分别提取起始和结束部分，并填入对应的字段：
  * 起始 → field_start_date （格式 YYYY-MM）
  * 结束 → field_end_date （格式 YYYY-MM）
- 不要将整个范围字符串放入单个日期字段，否则会导致解析错误！
- 示例：
  * "2022.09到2026.06" → field_start_date: "2022-09", field_end_date: "2026-06"
  * "2022年9月-至今" → field_start_date: "2022-09", field_end_date: ""
  * "2022-09~2025-12" → field_start_date: "2022-09", field_end_date: "2025-12"
- 如果只有开始时间或只有结束时间，只填对应字段，另一个留空。
- 如果只有年份（如"2022"），转为 2022-01

## 重要规则
1. 只输出JSON，不要任何其他文字
2. 如果用户说不填某部分，直接跳到下一个
3. 对用户内容适当润色，使其更专业
4. 对话语气友好自然
5. 每次都检查【当前已收集信息】，确保不丢失之前的数据`;
}

function buildEmptyFormData(template) {
    const formData = {};
    template.sections.forEach(section => {
        if (!section.enabled) return;
        if (section.allowMultiple) {
            formData[section.id] = { name: section.name, allowMultiple: true, data: [] };
        } else {
            const data = {};
            section.fields.forEach(f => { data[f.id] = ''; });
            formData[section.id] = { name: section.name, allowMultiple: false, data };
        }
    });
    return formData;
}

function normalizeDateValue(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '';
    dateStr = dateStr.trim();

    // 至今/现在/目前/在读 -> 空字符串
    if (/^(至今|现在|目前|在读)$/.test(dateStr)) return '';

    // 去掉可能的范围后半部分，只取开始日期（如 "2022.09-2026.06" -> "2022-09"）
    // 这是因为AI可能把范围放在一个字段里
    const rangeParts = dateStr.split(/[-—~到至]/);
    if (rangeParts.length >= 2) {
        dateStr = rangeParts[0].trim();
    }

    // YYYY年MM月 -> YYYY-MM
    let m = dateStr.match(/^(\d{4})年(\d{1,2})月?$/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-01`;

    // YYYY.MM / YYYY/MM -> YYYY-MM-DD
    m = dateStr.match(/^(\d{4})[.\/](\d{1,2})$/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-01`;

    // YYYY-MM -> YYYY-MM-DD
    if (/^\d{4}-\d{2}$/.test(dateStr)) return dateStr + '-01';

    // YYYY-MM-DD already
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;

    // YYYY only -> YYYY-01-01
    if (/^\d{4}$/.test(dateStr)) return `${dateStr}-01-01`;

    return dateStr;
}

function mergeExtractedData(formData, extractedData, template) {
    if (!extractedData) return formData;

    for (const [sectionId, extracted] of Object.entries(extractedData)) {
        // 尝试精确匹配 section id
        let templateSection = template.sections.find(s => s.id === sectionId);

        // 精确匹配失败时，通过名称模糊匹配
        if (!templateSection && extracted.name) {
            templateSection = template.sections.find(s =>
                s.name === extracted.name ||
                s.id.toLowerCase().includes(extracted.name.toLowerCase().replace(/\s/g, '')) ||
                extracted.name.includes(s.name)
            );
        }

        // 通过 name 字段中的关键词匹配（如 "个人信息" -> sec_personal）
        if (!templateSection && extracted.name) {
            const nameMap = {
                '个人信息': 'sec_personal', '基本': 'sec_personal',
                '求职意向': 'sec_job_intention', '求职': 'sec_job_intention',
                '教育': 'sec_education', '学历': 'sec_education', '学校': 'sec_education',
                '实习': 'sec_internship',
                '工作': 'sec_work', '全职': 'sec_work',
                '项目': 'sec_project',
                '校园': 'sec_campus', '社团': 'sec_campus', '学生': 'sec_campus',
                '技能': 'sec_skills', '特长': 'sec_skills', '证书': 'sec_skills',
                '其他': 'sec_other'
            };
            for (const [keyword, sid] of Object.entries(nameMap)) {
                if (extracted.name.includes(keyword)) {
                    templateSection = template.sections.find(s => s.id === sid);
                    if (templateSection) break;
                }
            }
        }

        if (!templateSection) {
            logger.warn('无法匹配section', { sectionId, extractedName: extracted.name });
            continue;
        }

        const matchedId = templateSection.id;

        // 标准化数据字段：将 AI 返回的字段映射到模板的 field id
        function normalizeFieldData(rawData) {
            const normalized = {};
            if (!rawData || typeof rawData !== 'object') return normalized;

            // 先建立 label -> fieldId 的映射
            const labelToId = {};
            templateSection.fields.forEach(f => {
                labelToId[f.label] = f.id;
                // 也支持去掉特殊字符后的匹配
                labelToId[f.label.replace(/[\s\/]/g, '')] = f.id;
            });

            for (const [key, value] of Object.entries(rawData)) {
                let fieldId = null;

                // 1. 精确匹配 field id
                if (templateSection.fields.find(f => f.id === key)) {
                    fieldId = key;
                }

                // 2. 通过 label 匹配
                if (!fieldId && labelToId[key]) {
                    fieldId = labelToId[key];
                }

                // 3. 通过 key 包含 label 或 label 包含 key 来匹配
                if (!fieldId) {
                    for (const f of templateSection.fields) {
                        const k = key.replace(/\s/g, '').toLowerCase();
                        const l = f.label.replace(/\s/g, '').toLowerCase();
                        if (k === l || k.includes(l) || l.includes(k)) {
                            fieldId = f.id;
                            break;
                        }
                    }
                }

                if (fieldId) {
                    let finalValue = typeof value === 'string' ? value : String(value);

                    // 对日期字段自动格式化
                    if (templateSection.fields.find(f => f.id === fieldId && (f.type === 'date' || f.id.includes('date')))) {
                        finalValue = normalizeDateValue(finalValue);
                    }

                    normalized[fieldId] = finalValue;
                } else {
                    logger.debug('字段未匹配', { section: matchedId, key, availableFields: templateSection.fields.map(f => f.label).join(', ') });
                }
            }
            return normalized;
        }

        if (templateSection.allowMultiple) {
            if (!formData[matchedId]) {
                formData[matchedId] = { name: templateSection.name, allowMultiple: true, data: [] };
            }

            if (extracted.action === 'merge_last') {
                // 用户在补充当前最后一条经历的信息
                const normalizedItem = normalizeFieldData(extracted.data || {});
                const arr = formData[matchedId].data;
                if (arr.length > 0) {
                    // 将新字段合并到最后一条，已有字段不覆盖
                    for (const [k, v] of Object.entries(normalizedItem)) {
                        if (v && v.trim()) {
                            arr[arr.length - 1][k] = v;
                        }
                    }
                    logger.info('merge_last 合并到最后一条', { matchedId, totalEntries: arr.length });
                } else {
                    arr.push(normalizedItem);
                }
            } else if (extracted.action === 'replace' && Array.isArray(extracted.data)) {
                // 替换整个数组（AI已管理完整数据）
                formData[matchedId].data = extracted.data.map(rawItem => normalizeFieldData(rawItem));
            } else if (extracted.data) {
                // add 或默认行为：追加新条目
                const items = Array.isArray(extracted.data) ? extracted.data : [extracted.data];
                items.forEach(rawItem => {
                    formData[matchedId].data.push(normalizeFieldData(rawItem));
                });
            }
        } else {
            const normalizedData = normalizeFieldData(extracted.data || {});
            // 确保所有模板字段都存在
            templateSection.fields.forEach(f => {
                if (!(f.id in normalizedData)) normalizedData[f.id] = '';
            });
            formData[matchedId] = {
                name: templateSection.name,
                allowMultiple: false,
                data: normalizedData
            };
        }

        logger.info('合并section数据', { matchedId, action: extracted.action, fieldsCount: Object.keys(extracted.data || {}).length });
    }

    return formData;
}

function getFirstQuestion(template) {
    const enabledSections = template.sections.filter(s => s.enabled);
    if (enabledSections.length === 0) return '当前没有可用的简历模板部分。';
    const first = enabledSections[0];
    const fieldList = first.fields.map(f => f.label).join('、');
    return `好的，让我们开始！首先来填写【${first.name}】。请告诉我你的${fieldList}（可以一次性都告诉我）`;
}

app.post('/api/ai-chat', async (req, res) => {
    try {
        const { action, sessionId, message, template } = req.body;
        const resumeTemplate = template || loadResumeTemplate();

        if (action === 'start') {
            const id = 'ai_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            const enabledSections = resumeTemplate.sections.filter(s => s.enabled);
            const formData = buildEmptyFormData(resumeTemplate);
            const currentSectionName = enabledSections.length > 0 ? enabledSections[0].name : '';

            logger.info('AI会话启动', { sessionId: id });

            const systemPrompt = buildAiSystemPrompt(resumeTemplate, formData);

            const response = await fetch(LLM_CONFIG.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
                },
                body: JSON.stringify({
                    model: LLM_CONFIG.model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'assistant', content: getFirstQuestion(resumeTemplate) }
                    ],
                    temperature: 0.3,
                    max_tokens: 4000
                })
            });

            if (!response.ok) throw new Error(`LLM API调用失败: ${response.status}`);

            const data = await response.json();
            const aiOutput = data.choices[0].message.content.trim();
            logger.info('AI启动响应', { sessionId, output: aiOutput.substring(0, 300) });

            let parsed;
            try {
                const jsonMatch = aiOutput.match(/\{[\s\S]*\}/);
                parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
            } catch (e) {
                logger.warn('AI启动响应解析失败，使用默认', e.message);
                parsed = null;
            }

            const reply = parsed ? parsed.reply : getFirstQuestion(resumeTemplate);
            const targetSectionName = parsed ? (parsed.targetSectionName || '') : currentSectionName;

            let mergedFormData = formData;
            if (parsed && parsed.extractedData && Object.keys(parsed.extractedData).length > 0) {
                mergedFormData = mergeExtractedData(formData, parsed.extractedData, resumeTemplate);
            }

            const sessionMessages = [
                { role: 'assistant', content: reply }
            ];

            aiSessions.set(id, { messages: sessionMessages, formData: mergedFormData });

            res.json({
                success: true,
                sessionId: id,
                messages: sessionMessages,
                updatedFormData: mergedFormData,
                currentSectionName: targetSectionName,
                reply
            });
            return;
        }

        if (action === 'chat') {
            if (!sessionId) return res.status(400).json({ error: '缺少sessionId' });
            const session = aiSessions.get(sessionId);
            if (!session) return res.status(400).json({ error: '会话不存在或已过期' });

            logger.info('AI对话消息', { sessionId, messageLength: message.length });

            const systemPrompt = buildAiSystemPrompt(resumeTemplate, session.formData);

            const response = await fetch(LLM_CONFIG.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
                },
                body: JSON.stringify({
                    model: LLM_CONFIG.model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        ...session.messages,
                        { role: 'user', content: message }
                    ],
                    temperature: 0.3,
                    max_tokens: 8000
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`LLM API调用失败: ${response.status} - ${errText}`);
            }

            const data = await response.json();
            const aiOutput = data.choices[0].message.content.trim();
            logger.info('AI对话响应', { sessionId, outputLength: aiOutput.length, outputPreview: aiOutput.substring(0, 300) });

            let parsed;
            try {
                const jsonMatch = aiOutput.match(/\{[\s\S]*\}/);
                parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
            } catch (e) {
                logger.warn('AI响应JSON解析失败', { sessionId, error: e.message });
                parsed = null;
            }

            let reply, updatedFormData = session.formData, completed = false, currentSectionName = '';

            if (parsed) {
                reply = parsed.reply || aiOutput;
                completed = parsed.completed || false;
                currentSectionName = parsed.targetSectionName || parsed.currentSectionName || '';

                if (parsed.extractedData && Object.keys(parsed.extractedData).length > 0) {
                    updatedFormData = mergeExtractedData(session.formData, parsed.extractedData, resumeTemplate);
                }
            } else {
                reply = aiOutput;
            }

            session.messages.push(
                { role: 'user', content: message },
                { role: 'assistant', content: reply }
            );
            session.formData = updatedFormData;

            res.json({
                success: true,
                messages: session.messages,
                updatedFormData,
                reply,
                completed,
                currentSectionName
            });
            return;
        }

        res.status(400).json({ error: '未知操作' });
    } catch (error) {
        logger.error('AI对话错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 配置读写 API
app.get('/api/config/default', (req, res) => {
    res.json(DEFAULT_CONFIG);
});

app.get('/api/config', (req, res) => {
    res.json({ endpoint: LLM_CONFIG.endpoint, model: LLM_CONFIG.model, apiKey: LLM_CONFIG.apiKey ? '***' : '' });
});

app.post('/api/config', (req, res) => {
    try {
        const { endpoint, apiKey, model } = req.body;
        if (!endpoint || !model) return res.status(400).json({ error: 'endpoint 和 model 不能为空' });
        saveConfig({ endpoint, apiKey, model });
        res.json({ success: true });
    } catch (error) {
        logger.error('保存配置失败:', error);
        res.status(500).json({ error: '保存失败' });
    }
});

// ===== 简历筛选 API =====

// 对单个候选人打分
app.post('/api/screen/score-one', async (req, res) => {
    const startTime = Date.now();
    try {
        const { jobRequirements, candidateResume, candidateFormData, index } = req.body;
        
        console.log('\n' + '='.repeat(60));
        console.log(`🎯 [评分API] 开始评分候选人 #${index + 1}`);
        console.log(`📄 简历长度: ${candidateResume ? candidateResume.length : 0} 字符`);
        console.log(`⏰ 开始时间: ${new Date().toLocaleTimeString('zh-CN')}`);
        console.log('='.repeat(60));
        
        if (!jobRequirements || !candidateResume) {
            console.log('❌ 缺少岗位要求或简历');
            return res.status(400).json({ error: '缺少岗位要求或简历' });
        }

        // 提取候选人姓名
        let candidateName = '候选人 ' + (index + 1);
        try {
            if (candidateFormData) {
                const fd = typeof candidateFormData === 'string' ? JSON.parse(candidateFormData) : candidateFormData;
                for (const secId in fd) {
                    const sec = fd[secId];
                    if (!sec || !sec.data) continue;
                    const d = Array.isArray(sec.data) ? sec.data[0] : sec.data;
                    if (d) {
                        for (const k in d) {
                            if (k.toLowerCase().includes('name') && d[k] && d[k].length > 0 && d[k].length < 20) {
                                candidateName = d[k];
                                console.log(`👤 提取到姓名: ${candidateName}`);
                                break;
                            }
                        }
                    }
                    if (candidateName !== '候选人 ' + (index + 1)) break;
                }
            }
        } catch (e) { /* ignore */ }

        console.log(`🤖 正在调用LLM API...`);
        const llmStartTime = Date.now();

        const systemPrompt = `你是一个资深的HR招聘专家和人才评估顾问。请根据岗位要求，对候选人的简历进行专业、客观的评估。

评估维度：
1. 匹配度 (0-100): 候选人的技能、经验、学历与岗位要求的匹配程度
2. 综合评分 (0-100): 综合考虑匹配度、经验深度、发展潜力、稳定性等因素
3. 优点: 列出候选人3-5个突出优势
4. 缺点: 列出候选人2-3个不足或风险
5. 推荐理由: 50字以内的简短推荐说明

严格输出如下JSON格式，不要任何其他文字：
{
  "name": "候选人姓名",
  "match_score": 85,
  "overall_score": 82,
  "strengths": ["优点1", "优点2", "优点3"],
  "weaknesses": ["不足1", "不足2"],
  "reason": "推荐理由"
}`;

        const userPrompt = `## 岗位要求
${jobRequirements}

## 候选人简历
${candidateResume.substring(0, 6000)}

请严格按照JSON格式输出评估结果。`;

        // 添加超时控制 - 45秒超时
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 45000);

        const response = await fetch(LLM_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
            },
            body: JSON.stringify({
                model: LLM_CONFIG.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                temperature: 0.2,
                max_tokens: 2000
            }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        const llmDuration = Date.now() - llmStartTime;
        console.log(`✅ LLM API响应成功 (耗时: ${(llmDuration/1000).toFixed(2)}秒)`);

        if (!response.ok) {
            const errorText = await response.text();
            console.log(`❌ LLM API返回错误: ${response.status}`);
            throw new Error(`LLM调用失败: ${response.status}`);
        }

        const data = await response.json();
        
        // 检查返回数据是否有效
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            console.log(`❌ API返回数据格式异常`);
            throw new Error('API返回数据格式异常');
        }
        
        const llmOutput = data.choices[0].message.content.trim();
        console.log(`📝 LLM返回内容长度: ${llmOutput.length} 字符`);
        console.log(`📋 内容预览: ${llmOutput.substring(0, 200)}...`);

        let score;
        try {
            const jsonMatch = llmOutput.match(/\{[\s\S]*\}/);
            score = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(llmOutput);
        } catch (e) {
            logger.error(`候选人 #${index} 评分JSON解析失败`, e.message);
            score = { name: candidateName, match_score: 0, overall_score: 0, strengths: [], weaknesses: [], reason: '评分失败' };
        }

        score.name = score.name || candidateName;
        score.fileName = (candidateFormData && candidateFormData._fileName) || '';

        const totalDuration = Date.now() - startTime;
        console.log('\n' + '-'.repeat(60));
        console.log(`✅ [评分完成] 候选人 #${index + 1}`);
        console.log(`👤 姓名: ${score.name}`);
        console.log(`📊 匹配度: ${score.match_score}分`);
        console.log(`🏆 综合评分: ${score.overall_score}分`);
        console.log(`⏱️  总耗时: ${(totalDuration/1000).toFixed(2)}秒`);
        console.log('='.repeat(60) + '\n');

        res.json({ success: true, score });
    } catch (error) {
        const totalDuration = Date.now() - startTime;
        console.log('\n' + '-'.repeat(60));
        console.log(`❌ [评分错误] 候选人 #${req.body.index + 1}`);
        console.log(`❌ 错误: ${error.message}`);
        console.log(`❌ 类型: ${error.name}`);
        console.log(`⏱️  耗时: ${(totalDuration/1000).toFixed(2)}秒`);
        console.log('='.repeat(60) + '\n');
        
        // 如果是超时错误
        if (error.name === 'AbortError') {
            console.log(`⏰ 候选人 #${req.body.index + 1} 评分超时`);
            return res.status(500).json({ error: '评分超时，请稍后重试' });
        }
        res.status(500).json({ error: error.message });
    }
});

// 汇总排名
app.post('/api/screen/rank-all', async (req, res) => {
    try {
        const { jobRequirements, candidates } = req.body;
        if (!candidates || candidates.length < 2) {
            return res.json({ success: true, ranking: candidates });
        }

        logger.info('汇总排名', { candidateCount: candidates.length });

        const candidatesSummary = candidates.map((c, i) =>
            `${i + 1}. ${c.name || '候选人' + (i + 1)} - 匹配度:${c.match_score} 综合分:${c.overall_score} 优点:${(c.strengths || []).join('、')} 缺点:${(c.weaknesses || []).join('、')} 推荐理由:${c.reason || ''}`
        ).join('\n');

        const systemPrompt = `你是一个资深的HR招聘总监。根据所有候选人的评估结果，进行最终排名和综合比较。

要求：
1. 按推荐优先级从高到低排序
2. 为每位候选人撰写最终评语（30-50字，包含与其他候选人的对比）
3. 严格输出JSON，不要任何其他文字

输出格式：
{
  "ranking": [
    {
      "name": "姓名",
      "fileName": "文件名",
      "match_score": 85,
      "overall_score": 82,
      "strengths": ["优点1", "优点2"],
      "weaknesses": ["不足1"],
      "reason": "推荐理由",
      "final_comment": "最终综合评语"
    }
  ]
}`;

        const userPrompt = `## 岗位要求
${jobRequirements}

## 候选人评估汇总
${candidatesSummary}

请输出最终排名JSON。`;

        // 添加超时控制 - 60秒超时
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);

        const response = await fetch(LLM_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
            },
            body: JSON.stringify({
                model: LLM_CONFIG.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                temperature: 0.2,
                max_tokens: 4000
            }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) throw new Error(`LLM调用失败: ${response.status}`);

        const data = await response.json();
        
        // 检查返回数据是否有效
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('API返回数据格式异常');
        }
        
        const llmOutput = data.choices[0].message.content.trim();
        logger.info('排名结果', { output: llmOutput.substring(0, 300) });

        let result;
        try {
            const jsonMatch = llmOutput.match(/\{[\s\S]*\}/);
            result = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(llmOutput);
        } catch (e) {
            logger.error('排名JSON解析失败', e.message);
            return res.json({ success: true, ranking: candidates });
        }

        res.json({ success: true, ranking: result.ranking || candidates });
    } catch (error) {
        logger.error('排名错误:', error);
        // 如果是超时错误
        if (error.name === 'AbortError') {
            logger.error('排名超时');
            return res.status(500).json({ error: '排名超时，请稍后重试' });
        }
        res.status(500).json({ error: error.message });
    }
});

// 启动服务器
app.listen(PORT, () => {
    logger.info(`服务器运行在 http://localhost:${PORT}`);
    logger.info('访问 http://localhost:3000 查看应用');
    logger.info('使用LLM:', LLM_CONFIG.endpoint);
});
