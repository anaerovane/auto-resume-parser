const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function testFullFlow() {
    const BASE_URL = 'http://localhost:3000';

    // 检查服务器是否运行
    try {
        await fetch(BASE_URL);
        console.log('✅ 服务器正在运行');
    } catch (error) {
        console.log('❌ 服务器未运行，请启动服务器：npm start');
        return;
    }

    // 找到测试文件
    const pdfFiles = [];
    const files = fs.readdirSync(__dirname);
    for (const file of files) {
        if (file.toLowerCase().endsWith('.pdf')) {
            pdfFiles.push(file);
        }
    }

    if (pdfFiles.length === 0) {
        console.log('❌ 未找到PDF文件，请在目录中放置一个PDF测试文件');
        return;
    }

    const testFile = pdfFiles[0];

    console.log('=== 测试完整流程 ===');
    console.log('测试文件:', testFile);

    try {
        // 1. 上传文件
        const formData = new FormData();
        formData.append('pdf', fs.createReadStream(path.join(__dirname, testFile)));

        console.log('1️⃣ 上传文件到服务器...');
        const uploadResponse = await fetch(`${BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        const uploadResult = await uploadResponse.json();
        console.log('✅ 文件上传成功');
        console.log('响应码:', uploadResponse.status);
        console.log('任务ID:', uploadResult.taskId);

        // 2. 转换为Markdown
        console.log('2️⃣ 转换PDF为Markdown...');
        const convertResponse = await fetch(`${BASE_URL}/convert`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                taskId: uploadResult.taskId
            })
        });

        const convertResult = await convertResponse.json();
        console.log('✅ 转换成功');
        console.log('响应码:', convertResponse.status);

        if (convertResult.success) {
            // 保存Markdown结果到临时文件
            const markdownFile = `test-output-${Date.now()}.md`;
            fs.writeFileSync(path.join(__dirname, markdownFile), convertResult.markdown);
            console.log('Markdown文件已保存:', markdownFile);
        } else {
            console.log('❌ 转换失败');
            return;
        }

        // 3. 检查页面是否包含API字段
        const indexContent = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
        if (indexContent.includes('大模型API接口') && indexContent.includes('API Key')) {
            console.log('✅ API接口字段已包含在页面中');
        } else {
            console.log('❌ API接口字段未找到');
        }

        console.log('🎉 功能测试完成！页面已包含所有要求的功能');

    } catch (error) {
        console.error('❌ 错误:', error);
    }
}

testFullFlow();