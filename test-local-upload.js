const fs = require('fs');
const path = require('path');

// 测试用的FormData类
class FormData {
    constructor() {
        this.boundary = `----WebKitFormBoundary${Math.random().toString(36).substring(2, 15)}`;
        this.parts = [];
    }

    append(name, fileStream, filename) {
        const header = `--${this.boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${filename}"\r\nContent-Type: application/pdf\r\n\r\n`;
        const body = fs.readFileSync(fileStream);
        this.parts.push(header);
        this.parts.push(body);
        this.parts.push('\r\n');
    }

    toString() {
        return Buffer.concat(this.parts.map(part => Buffer.from(part))) + Buffer.from(`--${this.boundary}--\r\n`);
    }

    getHeaders() {
        return {
            'Content-Type': `multipart/form-data; boundary=${this.boundary}`
        };
    }
}

async function testLocalUpload() {
    const fetch = require('node-fetch');
    const BASE_URL = 'http://localhost:3000';

    const testFile = '202602-personal-career-mc.pdf';
    const testFilePath = path.join(__dirname, testFile);

    if (!fs.existsSync(testFilePath)) {
        console.log(`❌ 未找到测试文件: ${testFile}`);
        return;
    }

    console.log('=== 开始本地文件上传测试 ===');
    console.log('测试文件:', testFile);
    const fileStats = fs.statSync(testFilePath);
    console.log('文件大小:', (fileStats.size / 1024).toFixed(1) + ' KB');

    try {
        const formData = new FormData();
        formData.append('pdf', testFilePath, testFile);

        const uploadResponse = await fetch(`${BASE_URL}/upload`, {
            method: 'POST',
            headers: {
                ...formData.getHeaders()
            },
            body: formData.toString()
        });

        const uploadResult = await uploadResponse.json();

        console.log('\n✅ 上传结果');
        console.log(`响应码: ${uploadResponse.status}`);
        console.log(`响应内容: ${JSON.stringify(uploadResult, null, 2)}`);

        if (!uploadResult.success) {
            console.log('❌ 上传失败');
            return;
        }

        const taskId = uploadResult.taskId;
        console.log('\n✅ 上传成功');
        console.log(`任务ID: ${taskId}`);

        console.log('\n🔄 开始转换');
        const convertResponse = await fetch(`${BASE_URL}/convert`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ taskId: taskId })
        });

        const convertResult = await convertResponse.json();

        console.log('\n✅ 转换结果');
        console.log(`响应码: ${convertResponse.status}`);
        console.log(`响应内容: ${JSON.stringify(convertResult, null, 2)}`);

        if (convertResult.success) {
            console.log('\n📝 转换成功！Markdown内容预览');
            console.log('--------------------------------------------------');
            console.log(convertResult.markdown.substring(0, 300) + '...');
            console.log('--------------------------------------------------');

            const outputFile = `local-test-result-${Date.now()}.md`;
            fs.writeFileSync(outputFile, convertResult.markdown);
            console.log(`\n💾 结果已保存到: ${outputFile}`);
        }

    } catch (error) {
        console.log('\n❌ 错误');
        console.log(error);
    }
}

console.log('需要安装 node-fetch...');
const { exec } = require('child_process');

exec('npm install node-fetch@2', (err, stdout, stderr) => {
    if (err) {
        console.error('安装依赖失败:', err);
        return;
    }

    console.log(stdout);
    console.log('依赖安装成功');
    testLocalUpload();
});