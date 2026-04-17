const axios = require('axios');
const fs = require('fs');
const path = require('path');

async function testApi() {
    const BASE_URL = 'http://localhost:3000';

    // 使用找到的PDF文件
    const testFile = '202602-personal-career-mc.pdf';
    const testFilePath = path.join(__dirname, testFile);

    if (!fs.existsSync(testFilePath)) {
        console.log(`未找到测试文件: ${testFile}`);
        return;
    }

    console.log('正在测试文件:', testFile);
    const fileStats = fs.statSync(testFilePath);
    console.log('文件大小:', (fileStats.size / 1024 / 1024).toFixed(2) + ' MB');

    try {
        // 创建FormData
        const FormData = require('form-data');
        const formData = new FormData();
        formData.append('pdf', fs.createReadStream(testFilePath));

        console.log('1. 正在上传文件...');
        const uploadResponse = await axios.post(`${BASE_URL}/upload`, formData, {
            headers: {
                ...formData.getHeaders()
            }
        });

        console.log('上传成功:', uploadResponse.data);
        const taskId = uploadResponse.data.taskId;
        console.log('任务ID:', taskId);

        console.log('2. 正在转换...');
        const convertResponse = await axios.post(`${BASE_URL}/convert`, {
            taskId: taskId
        }, {
            headers: {
                'Content-Type': 'application/json'
            }
        });

        console.log('转换成功:', convertResponse.data);

        if (convertResponse.data.success) {
            console.log('\n转换结果 (Markdown 前 200 字符):');
            console.log('--------------------------------------------------');
            console.log(convertResponse.data.markdown.substring(0, 200) + '...');
            console.log('--------------------------------------------------');

            // 保存结果到文件
            const outputFile = `converted-${Date.now()}.md`;
            fs.writeFileSync(outputFile, convertResponse.data.markdown);
            console.log(`结果已保存到: ${outputFile}`);
        }
    } catch (error) {
        console.error('错误:', error.response?.data || error.message);
    }
}

// 安装依赖并运行
console.log('=== 开始 API 测试 ===');
console.log('需要安装 form-data 依赖...');

const { exec } = require('child_process');
exec('npm install form-data', (err, stdout, stderr) => {
    if (err) {
        console.error('安装依赖失败:', err);
        return;
    }

    console.log(stdout);
    console.log('依赖安装成功，开始测试...');

    // 延迟开始测试
    setTimeout(() => {
        testApi();
    }, 1000);
});