const axios = require('axios');
const fs = require('fs');
const path = require('path');

async function testUrlApi() {
    // API配置
    const BASE_API_URL = 'https://mineru.net/api/v1/agent';

    // 使用他们提供的示例URL
    const testUrl = 'https://cdn-mineru.openxlab.org.cn/demo/example.pdf';

    console.log('=== 使用URL方式测试API ===');
    console.log('测试URL:', testUrl);

    try {
        console.log('\n1️⃣ 第一步：提交URL解析任务');
        const parseUrl = `${BASE_API_URL}/parse/url`;
        const response = await axios.post(parseUrl, {
            url: testUrl,
            language: 'ch'
        }, {
            headers: {
                'Content-Type': 'application/json'
            }
        });

        console.log('✅ 提交成功');
        console.log(`   响应: ${JSON.stringify(response.data, null, 2)}`);

        const taskId = response.data.data.task_id;
        console.log(`   任务ID: ${taskId}`);

        console.log('\n2️⃣ 第二步：等待解析完成');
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
                const statusResponse = await axios.get(`${BASE_API_URL}/parse/${taskId}`);
                const state = statusResponse.data.data.state;

                if (state === 'done') {
                    console.log(`✅ 解析完成`);
                    const markdownUrl = statusResponse.data.data.markdown_url;
                    console.log(`   Markdown URL: ${markdownUrl}`);

                    const mdResponse = await axios.get(markdownUrl);
                    console.log('\n✅ Markdown内容预览');
                    console.log('--------------------------------------------------');
                    console.log(mdResponse.data.substring(0, 500) + '...');
                    console.log('--------------------------------------------------');

                    const outputFile = `url-api-test-result-${taskId}.md`;
                    fs.writeFileSync(outputFile, mdResponse.data);
                    console.log(`\n✅ 结果已保存到: ${outputFile}`);

                    return;
                } else if (state === 'failed') {
                    console.log('❌ 解析失败');
                    console.log(`   错误信息: ${statusResponse.data.data.err_msg}`);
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

        console.log('❌ 超时');

    } catch (error) {
        console.log('❌ API请求失败');
        console.log(`   状态码: ${error.response?.status}`);
        console.log(`   错误信息: ${error.response?.data?.msg || error.message}`);
        if (error.response?.data) {
            console.log(`   详细信息: ${JSON.stringify(error.response.data, null, 2)}`);
        }
    }
}

// 直接运行测试
testUrlApi();