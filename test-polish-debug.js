/**
 * 测试润色功能 - 模拟前端调用
 */
const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:3000';

async function testPolishLikeFrontend() {
    console.log('\n========== 模拟前端润色调用 ==========\n');
    
    // 模拟前端的请求参数
    const requestBody = {
        text: '我负责公司的网站开发，用了React和Node.js，做了一些功能',
        fieldType: 'field_work_description'  // 前端会传fieldId作为fieldType
    };
    
    console.log('请求体:', JSON.stringify(requestBody, null, 2));
    
    try {
        const response = await fetch(`${BASE_URL}/api/polish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        
        console.log('\n响应状态码:', response.status);
        console.log('响应头:', response.headers);
        
        const result = await response.json();
        console.log('\n响应结果:', JSON.stringify(result, null, 2));
        
        // 模拟前端的判断逻辑
        if (result.success) {
            const polishedText = result.polishedText;
            console.log('\n✅ 润色成功!');
            console.log('润色后文本:', polishedText);
            console.log('文本长度:', polishedText.length);
            console.log('是否为空:', !polishedText || polishedText.trim() === '');
            
            if (result.error) {
                console.log('⚠️  但有错误提示:', result.error);
            }
        } else {
            console.log('\n❌ 润色失败:', result.error);
        }
        
    } catch (error) {
        console.error('\n❌ 请求错误:', error.message);
        console.error('错误类型:', error.name);
        if (error.type) {
            console.error('错误类型(fetch):', error.type);
        }
    }
}

// 测试空文本情况
async function testEmptyText() {
    console.log('\n========== 测试空文本 ==========\n');
    
    const requestBody = {
        text: '',
        fieldType: 'field_work_description'
    };
    
    console.log('请求体:', JSON.stringify(requestBody, null, 2));
    
    try {
        const response = await fetch(`${BASE_URL}/api/polish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        
        console.log('响应状态码:', response.status);
        const result = await response.json();
        console.log('响应结果:', JSON.stringify(result, null, 2));
        
    } catch (error) {
        console.error('请求错误:', error.message);
    }
}

// 主函数
async function main() {
    console.log('开始测试润色功能...\n');
    console.log('请确保服务器已启动: node server.js');
    
    await testPolishLikeFrontend();
    await testEmptyText();
    
    console.log('\n========== 测试完成 ==========\n');
}

main().catch(console.error);
