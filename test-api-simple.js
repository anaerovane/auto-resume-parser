const fs = require('fs');
const path = require('path');

async function testApiWithFetch() {
    // 引入node-fetch
    const fetch = require('node-fetch');

    // API配置
    const BASE_API_URL = 'https://mineru.net/api/v1/agent';

    // 使用找到的PDF文件
    const testFile = '202602-personal-career-mc.pdf';
    const testFilePath = path.join(__dirname, testFile);

    if (!fs.existsSync(testFilePath)) {
        console.log(`❌ 未找到测试文件: ${testFile}`);
        return;
    }

    console.log('✅ 测试文件信息');
    const fileStats = fs.statSync(testFilePath);
    console.log(`   文件: ${testFile}`);
    console.log(`   大小: ${(fileStats.size / 1024).toFixed(1)} KB`);

    try {
        console.log('\n1️⃣ 第一步：获取签名上传URL');
        const parseFileUrl = `${BASE_API_URL}/parse/file';
        const response = await fetch(parseFileUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                file_name: testFile,
                language: 'ch'
            })
        });

        const responseData = await response.json();
        console.log('✅ 成功获取上传链接');
        console.log(`   返回码: ${response.status}`);
        console.log(`   响应内容: ${JSON.stringify(responseData, null, 2)}`);

        if (responseData.code !== 0) {
            console.log('❌ API返回错误');
            return;
        }

        const taskId = responseData.data.task_id;
        const ossUploadUrl = responseData.data.file_url;
        console.log(`   任务ID: ${taskId}`);
        console.log(`   OSS上传URL: ${ossUploadUrl}`);

        console.log('\n2️⃣ 第二步：上传文件到OSS');
        const fileBuffer = fs.readFileSync(testFilePath);
        const uploadResponse = await fetch(ossUploadUrl, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/pdf'
            },
            body: fileBuffer
        });

        console.log(`✅ 上传响应码: ${uploadResponse.status}`);
        console.log('✅ 文件上传成功');

        console.log('\n3️⃣ 第三步：等待解析完成（预计需要30-120秒）');
        const stateLabels = {
            'uploading': '文件下载中',
            'pending': '排队中',
            'running': '解析中',
            'waiting-file': '等待文件上传',
        };

        let timeout = 120;
        const interval = 3;
        let elapsed = 0;

        while (elapsed < timeout) {
            try {
                const statusResponse = await fetch(`${BASE_API_URL}/parse/${taskId}`);
                const statusData = await statusResponse.json();
                const state = statusData.data.state;

                if (state === 'done') {
                    console.log(`✅ 解析完成`);
                    const markdownUrl = statusData.data.markdown_url;
                    console.log(`   Markdown URL: ${markdownUrl}`);

                    const mdResponse = await fetch(markdownUrl);
                    const mdContent = await mdResponse.text();

                    console.log('\n✅ Markdown内容预览');
                    console.log('--------------------------------------------------');
                    console.log(mdContent.substring(0, 400) + '...');
                    console.log('--------------------------------------------------');

                    const outputFile = `api-test-result-${taskId}.md`;
                    fs.writeFileSync(outputFile, mdContent);
                    console.log(`\n✅ 结果已保存到: ${outputFile}`);

                    return;
                } else if (state === 'failed') {
                    console.log('❌ 解析失败');
                    console.log(`   错误信息: ${statusData.data.err_msg}`);
                    return;
                } else {
                    console.log(`[${elapsed}s] ${stateLabels[state] || state}...`);
                }
            } catch (e) {
                console.log(`[${elapsed}s] 查询状态失败: ${e.message}`);
            }

            await new Promise(resolve => setTimeout(resolve, interval * 1000));
            elapsed += interval;
        }

    } catch (error) {
        console.log('❌ 错误:', error.message);
    }
}

console.log('=== 开始API测试 ===');
console.log('需要安装 node-fetch...');

const { exec } = require('child_process');
exec('npm install node-fetch@2', (err, stdout, stderr) => {
    if (err) {
        console.error('安装依赖失败:', err);
        return;
    }

    console.log(stdout);
    console.log('依赖安装成功，开始测试...');
    testApiWithFetch();
});