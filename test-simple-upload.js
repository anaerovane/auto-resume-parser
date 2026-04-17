const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function testSimpleUpload() {
    const BASE_URL = 'http://localhost:3000';
    const testFile = '202602-personal-career-mc.pdf';
    const testFilePath = path.join(__dirname, testFile);

    console.log('=== 简单本地文件上传测试 ===');
    console.log('测试文件:', testFile);

    try {
        const formData = new FormData();
        formData.append('pdf', fs.createReadStream(testFilePath));

        console.log('\n1️⃣ 上传文件到本地服务器...');
        const uploadResponse = await fetch(`${BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        const uploadResult = await uploadResponse.json();

        console.log('✅ 上传完成');
        console.log(`   响应码: ${uploadResponse.status}`);
        console.log(`   响应: ${JSON.stringify(uploadResult, null, 2)}`);

        if (!uploadResult.success) {
            console.log('❌ 上传失败');
            return;
        }

        const taskId = uploadResult.taskId;
        console.log('\n2️⃣ 开始转换 (taskId:', taskId, ')');

        const convertResponse = await fetch(`${BASE_URL}/convert`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ taskId: taskId })
        });

        const convertResult = await convertResponse.json();

        console.log('✅ 转换完成');
        console.log(`   响应码: ${convertResponse.status}`);

        if (convertResult.success) {
            console.log('\n📝 Markdown结果预览:');
            console.log('--------------------------------------------------');
            console.log(convertResult.markdown.substring(0, 400) + '...');
            console.log('--------------------------------------------------');

            const outputFile = `simple-test-result-${Date.now()}.md`;
            fs.writeFileSync(outputFile, convertResult.markdown);
            console.log(`\n💾 保存到: ${outputFile}`);
        } else {
            console.log('❌ 转换失败');
            console.log(convertResult.error);
        }

    } catch (error) {
        console.log('\n❌ 错误');
        console.error(error);
    }
}

testSimpleUpload();