const axios = require('axios');
const fs = require('fs');
const path = require('path');

// API配置
const BASE_API_URL = 'https://mineru.net/api/v1/agent';

async function testDirectApi() {
    // 使用找到的PDF文件
    const testFile = '202602-personal-career-mc.pdf';
    const testFilePath = path.join(__dirname, testFile);

    if (!fs.existsSync(testFilePath)) {
        console.log(`❌ 未找到测试文件: ${testFile}`);
        console.log('请确认文件是否在当前目录');
        return;
    }

    console.log('✅ 测试文件信息');
    const fileStats = fs.statSync(testFilePath);
    console.log(`   文件: ${testFile}`);
    console.log(`   大小: ${(fileStats.size / 1024).toFixed(1)} KB`);

    try {
        console.log('\n1️⃣ 第一步：获取签名上传URL');
        const parseFileUrl = `${BASE_API_URL}/parse/file`;
        const response = await axios.post(parseFileUrl, {
            file_name: testFile,
            language: 'ch'
        }, {
            headers: {
                'Content-Type': 'application/json'
            }
        });

        console.log('✅ 成功获取上传链接');
        console.log(`   返回码: ${response.status}`);
        console.log(`   响应内容: ${JSON.stringify(response.data, null, 2)}`);

        if (response.data.code !== 0) {
            console.log('❌ API返回错误');
            console.log(`   错误码: ${response.data.code}`);
            console.log(`   错误信息: ${response.data.msg}`);
            return;
        }

        const taskId = response.data.data.task_id;
        const ossUploadUrl = response.data.data.file_url;
        console.log(`   任务ID: ${taskId}`);
        console.log(`   OSS上传URL: ${ossUploadUrl}`);

        console.log('\n2️⃣ 第二步：上传文件到OSS');
        const fileBuffer = fs.readFileSync(testFilePath);

        // 使用axios上传到OSS，需要禁用URL编码
        const uploadConfig = {
            headers: {
                'Content-Type': 'application/pdf'
            },
            maxRedirects: 0,
            transformRequest: [(data) => data]
        };

        await axios.put(ossUploadUrl, fileBuffer, uploadConfig);
        console.log('✅ 文件上传成功');

        console.log('\n3️⃣ 第三步：等待解析完成（预计需要30-120秒）');
        const stateLabels = {
            'uploading': '文件下载中',
            'pending': '排队中',
            'running': '解析中',
            'waiting-file': '等待文件上传',
        };

        let timeout = 120; // 2分钟超时
        const interval = 3; // 每3秒检查一次
        let elapsed = 0;

        while (elapsed < timeout) {
            try {
                const statusResponse = await axios.get(`${BASE_API_URL}/parse/${taskId}`);
                const state = statusResponse.data.data.state;

                if (state === 'done') {
                    console.log(`✅ 解析完成`);
                    const markdownUrl = statusResponse.data.data.markdown_url;
                    console.log(`   Markdown URL: ${markdownUrl}`);

                    // 下载Markdown
                    const mdResponse = await axios.get(markdownUrl);
                    console.log('\n✅ Markdown内容预览');
                    console.log('--------------------------------------------------');
                    console.log(mdResponse.data.substring(0, 300) + '...');
                    console.log('--------------------------------------------------');

                    // 保存结果到本地
                    const outputFile = `api-test-result-${taskId}.md`;
                    fs.writeFileSync(outputFile, mdResponse.data);
                    console.log(`\n✅ 结果已保存到: ${outputFile}`);

                    return;
                } else if (state === 'failed') {
                    console.log('❌ 解析失败');
                    console.log(`   错误信息: ${statusResponse.data.data.err_msg}`);
                    console.log(`   错误码: ${statusResponse.data.data.err_code}`);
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

        console.log('❌ 解析超时，请稍后重试');

    } catch (error) {
        console.log('❌ API请求失败');
        console.log(`   状态码: ${error.response?.status}`);
        console.log(`   错误信息: ${error.response?.data?.msg || error.message}`);
        if (error.response?.data) {
            console.log(`   详细信息: ${JSON.stringify(error.response.data, null, 2)}`);
        }
    }
}

console.log('=== 开始直接API测试 ===');
console.log(`API地址: ${BASE_API_URL}`);
console.log('这是测试脚本，不会修改任何代码');
console.log('--------------------------------------------------');

testDirectApi();