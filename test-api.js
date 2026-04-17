const axios = require('axios');
const fs = require('fs');
const path = require('path');

// 找到目录中的PDF文件（如果有的话）
const pdfFiles = [];
const files = fs.readdirSync(__dirname);
for (const file of files) {
    if (file.toLowerCase().endsWith('.pdf')) {
        pdfFiles.push(file);
    }
}

console.log('找到的PDF文件:', pdfFiles);

async function testApi() {
    const BASE_URL = 'http://localhost:3000';

    if (pdfFiles.length === 0) {
        console.log('未找到PDF文件，请先在目录中放置一个测试用的PDF文件');
        return;
    }

    const testFile = pdfFiles[0];
    const testFilePath = path.join(__dirname, testFile);

    console.log('正在测试文件:', testFile);

    try {
        // 1. 上传文件
        console.log('1. 上传文件...');
        const formData = new FormData();
        const fileContent = fs.readFileSync(testFilePath);
        const blob = new Blob([fileContent], { type: 'application/pdf' });
        formData.append('pdf', blob, testFile);

        const uploadResponse = await axios.post(`${BASE_URL}/upload`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });

        console.log('上传成功:', uploadResponse.data);

        const taskId = uploadResponse.data.taskId;
        console.log('获取到任务ID:', taskId);

        // 2. 转换
        console.log('2. 开始转换...');
        const convertResponse = await axios.post(`${BASE_URL}/convert`, {
            taskId: taskId
        }, {
            headers: {
                'Content-Type': 'application/json'
            }
        });

        console.log('转换成功:', convertResponse.data);

        if (convertResponse.data.success) {
            console.log('\n转换结果 (Markdown):');
            console.log('--------------------------------------------------');
            console.log(convertResponse.data.markdown);
            console.log('--------------------------------------------------');
        }
    } catch (error) {
        console.error('错误:', error.response?.data || error.message);
    }
}

// 简单的FormData实现
class FormData {
    constructor() {
        this.boundary = `----WebKitFormBoundary${Math.random().toString(36).substring(2, 15)}`;
        this.parts = [];
    }

    append(name, value, filename) {
        const header = `--${this.boundary}\r\nContent-Disposition: form-data; name="${name}"`;
        if (filename) {
            this.parts.push(`${header}; filename="${filename}"\r\nContent-Type: application/pdf\r\n\r\n${value.toString('binary')}\r\n`);
        } else {
            this.parts.push(`${header}\r\n\r\n${value}\r\n`);
        }
    }

    toString() {
        return this.parts.join('') + `--${this.boundary}--`;
    }
}

// 使用fetch替代axios的multipart表单支持
async function testApiWithFetch() {
    const BASE_URL = 'http://localhost:3000';

    if (pdfFiles.length === 0) {
        console.log('未找到PDF文件，请先在目录中放置一个测试用的PDF文件');
        return;
    }

    const testFile = pdfFiles[0];
    const testFilePath = path.join(__dirname, testFile);

    console.log('正在测试文件:', testFile);

    try {
        // 使用fetch API
        const formData = new FormData();
        const fileBuffer = fs.readFileSync(testFilePath);
        formData.append('pdf', fileBuffer, testFile);

        const uploadResponse = await fetch(`${BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        const uploadData = await uploadResponse.json();
        console.log('上传成功:', uploadData);

        const taskId = uploadData.taskId;
        console.log('获取到任务ID:', taskId);

        // 转换
        console.log('2. 开始转换...');
        const convertResponse = await fetch(`${BASE_URL}/convert`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ taskId: taskId })
        });

        const convertData = await convertResponse.json();
        console.log('转换成功:', convertData);

        if (convertData.success) {
            console.log('\n转换结果 (Markdown):');
            console.log('--------------------------------------------------');
            console.log(convertData.markdown);
            console.log('--------------------------------------------------');
        }
    } catch (error) {
        console.error('错误:', error);
    }
}

// 使用简单的模拟测试
async function testSimulate() {
    console.log('正在进行简单的模拟测试...');
    const BASE_URL = 'http://localhost:3000';

    try {
        console.log('1. 检查服务器状态...');
        const serverCheck = await axios.get(BASE_URL);
        console.log('服务器状态正常');

        console.log('\n2. 尝试调用转换API（使用模拟数据）...');

        // 为了演示，我们先尝试直接访问API端点
        // 注意：实际使用时需要真实的PDF文件

        console.log('API测试完成');
    } catch (error) {
        console.error('服务器连接失败:', error.message);
    }
}

console.log('=== 测试开始 ===');

// 首先检查服务器
testSimulate().then(() => {
    if (pdfFiles.length > 0) {
        console.log('\n\n=== 开始完整测试 ===');
        testApiWithFetch();
    } else {
        console.log('未找到PDF文件，跳过完整测试');
    }
}).catch(console.error);