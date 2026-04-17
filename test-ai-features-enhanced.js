/**
 * 增强测试 - 模拟真实场景测试
 */
const fetch = require('node-fetch');
const { LLM_CONFIG } = require('./secret');

const BASE_URL = 'http://localhost:3000';

// 测试边界情况：空文本、特殊字符等
async function testPolishEdgeCases() {
    console.log('\n========== 测试润色边界情况 ==========');
    
    const testCases = [
        { name: '正常文本', text: '我负责公司的网站开发，用了React和Node.js，做了一些功能。' },
        { name: '空白字符', text: '   \n\n  ' },
        { name: '很短的文本', text: '测试' },
        { name: '特殊字符', text: '负责开发@#$%系统和&*()功能' },
        { name: '已经很专业的文本', text: '主导企业级微服务架构设计，基于React与Node.js技术栈，实现核心业务模块开发，优化系统性能与用户体验。' },
    ];
    
    for (const testCase of testCases) {
        console.log(`\n测试: ${testCase.name}`);
        console.log('原始文本:', JSON.stringify(testCase.text));
        
        try {
            const response = await fetch(`${BASE_URL}/api/polish`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    text: testCase.text, 
                    fieldType: 'description' 
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                console.log('✅ 润色结果:', JSON.stringify(result.polishedText));
                console.log('长度:', result.polishedText.length);
                console.log('是否为空:', result.polishedText.trim() === '');
            } else {
                console.log('❌ 失败:', result.error);
            }
        } catch (error) {
            console.log('❌ 错误:', error.message);
        }
    }
}

// 测试多个候选人筛选性能
async function testMultipleScreening() {
    console.log('\n========== 测试多候选人筛选性能 ==========');
    
    const jobRequirements = `【前端开发工程师】
岗位职责：负责公司Web产品的前端开发
任职要求：本科及以上学历，2年以上前端开发经验，熟练掌握React`;
    
    const resumes = [
        { name: '张三', resume: '# 张三\n\n本科计算机专业\n3年React开发经验\n在某公司担任前端工程师' },
        { name: '李四', resume: '# 李四\n\n硕士软件工程专业\n1年Vue开发经验\n应届毕业生' },
        { name: '王五', resume: '# 王五\n\n专科毕业\n5年前端开发经验\n精通React/Vue/Angular' },
    ];
    
    console.log(`候选人数量: ${resumes.length}`);
    
    const startTime = Date.now();
    
    for (let i = 0; i < resumes.length; i++) {
        console.log(`\n--- 评分候选人 ${i + 1}/${resumes.length}: ${resumes[i].name} ---`);
        const candStartTime = Date.now();
        
        try {
            const response = await fetch(`${BASE_URL}/api/screen/score-one`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    jobRequirements: jobRequirements,
                    candidateResume: resumes[i].resume,
                    candidateFormData: {
                        basic_info: { data: { name: resumes[i].name } }
                    },
                    index: i,
                    fileName: `${resumes[i].name}.pdf`
                })
            });
            
            const result = await response.json();
            const candDuration = Date.now() - candStartTime;
            
            if (result.success) {
                console.log(`✅ 评分完成 (${candDuration}ms): ${result.score.name} - ${result.score.overall_score}分`);
            } else {
                console.log(`❌ 评分失败: ${result.error}`);
            }
        } catch (error) {
            console.log(`❌ 错误: ${error.message}`);
        }
    }
    
    const totalDuration = Date.now() - startTime;
    console.log(`\n总计耗时: ${totalDuration}ms (${(totalDuration/1000).toFixed(2)}秒)`);
}

// 主函数
async function main() {
    console.log('开始增强测试...');
    
    await testPolishEdgeCases();
    await testMultipleScreening();
    
    console.log('\n========== 测试完成 ==========');
}

main().catch(console.error);
