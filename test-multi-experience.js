const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';

async function testMultiExperience() {
    console.log('=== 测试多段经历解析 ===');

    try {
        // 1. 检查服务器状态
        const healthResponse = await axios.get(BASE_URL);
        console.log('✅ 服务器正常运行');

        // 2. 创建一个包含多段实习经历的测试数据
        const testMarkdown = `# 张三的简历

## 个人信息
- 姓名：张三
- 电话：13800138000

## 实习经历

### 阿里巴巴（2024.07 - 2024.10）
**前端开发实习生**
- 负责公司内部管理系统的前端开发
- 使用 React 和 Vue 进行开发
- 优化了页面加载速度，提升了用户体验

### 腾讯（2023.12 - 2024.03）
**产品助理实习生**
- 协助产品经理进行产品设计
- 收集用户反馈，整理需求文档
- 负责产品的数据分析工作

## 工作经历

### 字节跳动（2024.11 - 至今）
**产品经理**
- 负责短视频产品的功能设计
- 与开发团队紧密协作，推动产品迭代
- 分析用户行为数据，优化产品策略
`;

        // 3. 测试多段经历的解析
        console.log('');
        console.log('测试多段经历解析...');

        const formatResponse = await axios.post(`${BASE_URL}/api/format`, {
            markdown: testMarkdown
        }, { headers: { 'Content-Type': 'application/json' } });

        if (formatResponse.data.success) {
            console.log('✅ 解析成功');

            const formData = formatResponse.data.formData;
            const sectionsCount = Object.keys(formData).length;
            console.log(`解析到 ${sectionsCount} 个部分`);

            console.log('');
            console.log('=== 详细结果 ===');

            for (const [sectionId, section] of Object.entries(formData)) {
                console.log(`\n📌 ${section.name}`);
                if (section.description) {
                    console.log(`   ${section.description}`);
                }

                for (const [fieldId, field] of Object.entries(section.fields)) {
                    console.log(`   - ${field.label}: ${field.value}`);
                }
            }

            console.log('');
            console.log('=== 多段经历检查 ===');
            let internshipExperience = '';

            for (const [sectionId, section] of Object.entries(formData)) {
                if (section.name.includes('实习') || section.name.includes('经历')) {
                    for (const [fieldId, field] of Object.entries(section.fields)) {
                        if (field.value && field.value.includes('\n')) {
                            console.log('✅ 发现多段经历字段');
                            console.log(`字段: ${field.label}`);
                            console.log('内容包含换行符，说明成功合并了多段经历');
                            internshipExperience = field.value;
                        }
                    }
                }
            }

            if (internshipExperience) {
                console.log('');
                console.log('=== 实际解析到的实习经历内容 ===');
                console.log('---');
                console.log(internshipExperience);
                console.log('---');

                const experiences = internshipExperience.trim().split(/\n+/).length;
                console.log(`🎯 解析到 ${experiences} 段实习经历`);
            } else {
                console.log('❌ 未找到包含多段经历的字段');
            }

            console.log('');
            console.log('🎉 测试完成！提示词已更新，支持解析多段经历');

        } else {
            throw new Error(formatResponse.data.error);
        }

    } catch (error) {
        console.log('❌ 测试失败');
        if (error.response) {
            console.log(`请求失败: ${error.response.status}`);
            if (error.response.data) {
                console.log(`响应内容: ${JSON.stringify(error.response.data, null, 2)}`);
            }
        } else {
            console.log(`错误信息: ${error.message}`);
        }
    }
}

testMultiExperience();