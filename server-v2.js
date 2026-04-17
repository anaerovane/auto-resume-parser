const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const fetch = require('node-fetch');
const { LLM_CONFIG } = require('./secret');

const app = express();
const PORT = 3000;

// 确保目录存在
const uploadDir = path.join(__dirname, 'uploads');
const promptsDir = path.join(__dirname, 'prompts');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(promptsDir)) fs.mkdirSync(promptsDir, { recursive: true });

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

        console.log('文件已保存:', filePath);

        console.log('正在获取签名上传URL...');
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
        console.log('获取到任务ID:', taskId);

        console.log('正在上传文件到OSS...');
        const fileBuffer = fs.readFileSync(filePath);
        const uploadResponse = await fetch(ossUploadUrl, {
            method: 'PUT',
            body: fileBuffer
        });

        if (uploadResponse.status !== 200 && uploadResponse.status !== 201) {
            throw new Error('文件上传到OSS失败');
        }

        fs.unlinkSync(filePath);
        res.json({ success: true, taskId, filename: fileName, size: req.file.size });
    } catch (error) {
        console.error('上传错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 转换PDF为Markdown
app.post('/convert', async (req, res) => {
    try {
        const { taskId } = req.body;
        if (!taskId) {
            return res.status(400).json({ error: '缺少taskId' });
        }

        console.log('开始轮询任务结果:', taskId);

        let timeout = 120;
        const interval = 3;
        let elapsed = 0;

        while (elapsed < timeout) {
            try {
                console.log(`查询任务状态 ${elapsed}s...`);
                const statusResponse = await fetch(`${MINERU_API}/parse/${taskId}`);
                const statusData = await statusResponse.json();
                const state = statusData.data.state;

                if (state === 'done') {
                    const markdownUrl = statusData.data.markdown_url;
                    const mdResponse = await fetch(markdownUrl);
                    const markdown = await mdResponse.text();
                    res.json({ success: true, markdown, markdownUrl });
                    return;
                } else if (state === 'failed') {
                    throw new Error(statusData.data.err_msg || '解析失败');
                }
            } catch (e) {
                console.error('查询状态错误:', e);
            }

            await new Promise(resolve => setTimeout(resolve, interval * 1000));
            elapsed += interval;
        }

        throw new Error('任务处理超时');
    } catch (error) {
        console.error('转换错误:', error);
        res.status(500).json({ error: error.message });
    }
});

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

        console.log('正在调用LLM格式化简历...');

        const systemPrompt = `你是一个简历信息提取专家。请从输入的简历内容中提取信息，按照给定的JSON格式输出。

重要要求：
1. 只输出JSON，不要任何其他解释文字
2. 对于allowMultiple为true的部分（实习经历、工作经历等），如果有多段，应该返回一个数组，每一项包含该部分的所有字段
3. 对于allowMultiple为false的部分，返回单个对象
4. 如果某个字段在简历中找不到对应信息，value保持为空字符串""
5. 严格按照JSON格式输出
6. 日期格式保持原文格式或统一为YYYY-MM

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

        console.log('LLM输出:', llmOutput.substring(0, 500));

        // 解析LLM返回的JSON
        let formData;
        try {
            const jsonMatch = llmOutput.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                formData = JSON.parse(jsonMatch[0]);
            } else {
                formData = JSON.parse(llmOutput);
            }
        } catch (e) {
            console.error('解析JSON失败，使用空模板:', e);
            formData = schemaExample;
        }

        res.json({ success: true, formData, rawOutput: llmOutput });
    } catch (error) {
        console.error('格式化错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
    console.log('访问 http://localhost:3000 查看应用');
    console.log('使用LLM:', LLM_CONFIG.endpoint);
});
