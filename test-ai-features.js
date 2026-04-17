/**
 * 测试AI润色和AI筛选功能
 */
const fetch = require('node-fetch');
const { LLM_CONFIG } = require('./secret');

const BASE_URL = 'http://localhost:3000';

// 测试润色功能
async function testPolish() {
    console.log('\n========== 测试AI润色功能 ==========');
    
    const testText = '我负责公司的网站开发，用了React和Node.js，做了一些功能。';
    
    console.log('原始文本:', testText);
    console.log('正在调用 /api/polish ...');
    
    try {
        const response = await fetch(`${BASE_URL}/api/polish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                text: testText, 
                fieldType: 'project_description' 
            })
        });
        
        console.log('响应状态:', response.status);
        
        const result = await response.json();
        console.log('响应结果:', JSON.stringify(result, null, 2));
        
        if (result.success) {
            console.log('\n✅ 润色成功!');
            console.log('润色后文本:', result.polishedText);
        } else {
            console.log('\n❌ 润色失败:', result.error);
        }
    } catch (error) {
        console.error('\n❌ 请求错误:', error.message);
    }
}

// 测试筛选评分功能
async function testScreen() {
    console.log('\n========== 测试AI筛选功能 ==========');
    
    const jobRequirements = `【前端开发工程师】
岗位职责：
1. 负责公司Web产品的前端开发
2. 使用React/Vue框架开发用户界面
3. 优化前端性能和用户体验

任职要求：
- 本科及以上学历，计算机相关专业
- 2年以上前端开发经验
- 熟练掌握React或Vue
- 了解Node.js优先`;
    
    const candidateResume = `# 张三的简历

## 基本信息
姓名：张三
学历：本科
专业：计算机科学与技术

## 工作经历
2020-2024 某某科技有限公司 前端开发工程师

工作职责：
- 负责公司电商平台的前端开发，使用React框架
- 开发了多个核心页面，包括商品列表、购物车、支付流程
- 使用Redux进行状态管理，优化了页面加载速度30%
- 与后端团队协作，完成API接口对接

## 项目经验
个人博客系统开发：
- 使用Next.js开发了完整的博客系统
- 实现了SSR渲染，SEO优化
- 使用TypeScript提高代码质量

## 技能
- 精通：HTML, CSS, JavaScript, React
- 熟悉：Vue, Node.js, TypeScript
- 了解：Webpack, Git, Docker`;
    
    console.log('岗位要求:', jobRequirements);
    console.log('\n候选人简历（前200字）:', candidateResume.substring(0, 200) + '...');
    console.log('\n正在调用 /api/screen/score-one ...');
    
    try {
        const response = await fetch(`${BASE_URL}/api/screen/score-one`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jobRequirements: jobRequirements,
                candidateResume: candidateResume,
                candidateFormData: {
                    basic_info: {
                        data: {
                            name: '张三',
                            education: '本科',
                            major: '计算机科学与技术'
                        }
                    }
                },
                index: 0,
                fileName: 'test_resume.pdf'
            }),
            timeout: 60000  // 60秒超时
        });
        
        console.log('响应状态:', response.status);
        
        const result = await response.json();
        console.log('响应结果:', JSON.stringify(result, null, 2));
        
        if (result.success) {
            console.log('\n✅ 评分成功!');
            console.log('评分详情:', result.score);
        } else {
            console.log('\n❌ 评分失败:', result.error);
        }
    } catch (error) {
        console.error('\n❌ 请求错误:', error.message);
    }
}

// 测试LLM API直接调用
async function testLLMAPI() {
    console.log('\n========== 测试LLM API直接调用 ==========');
    console.log('端点:', LLM_CONFIG.endpoint);
    console.log('模型:', LLM_CONFIG.model);
    
    try {
        const startTime = Date.now();
        const response = await fetch(LLM_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${LLM_CONFIG.apiKey}`
            },
            body: JSON.stringify({
                model: LLM_CONFIG.model,
                messages: [
                    { role: 'user', content: '你好，请回复"测试成功"。' }
                ],
                temperature: 0.1,
                max_tokens: 100
            }),
            timeout: 30000
        });
        
        const duration = Date.now() - startTime;
        console.log('响应时间:', duration, 'ms');
        console.log('响应状态:', response.status);
        
        const data = await response.json();
        console.log('完整响应:', JSON.stringify(data, null, 2));
        
        if (data.choices && data.choices[0]) {
            console.log('\n✅ LLM API调用成功!');
            console.log('回复内容:', data.choices[0].message.content);
        } else {
            console.log('\n❌ LLM API返回格式异常');
        }
    } catch (error) {
        console.error('\n❌ LLM API调用错误:', error.message);
    }
}

// 主函数
async function main() {
    console.log('开始测试AI功能...');
    console.log('请确保服务器已启动: node server.js');
    
    // 先测试LLM API
    await testLLMAPI();
    
    // 测试润色
    await testPolish();
    
    // 测试筛选
    await testScreen();
    
    console.log('\n========== 测试完成 ==========');
}

main().catch(console.error);
