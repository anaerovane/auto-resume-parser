const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';

async function testFormApi() {
    try {
        console.log('=== 测试简历表单生成 ===');
        console.log('');

        // 1. 检查服务器状态
        console.log('1. 检查服务器状态');
        const healthResponse = await axios.get(BASE_URL);
        console.log('✅ 服务器正常运行');

        // 2. 检查是否有测试文件
        const testFiles = ['202603-career.pdf', '202602-personal-career-mc.pdf'];
        let testFile = null;

        for (const fileName of testFiles) {
            const filePath = path.join(__dirname, fileName);
            if (fs.existsSync(filePath)) {
                testFile = fileName;
                console.log(`✅ 找到测试文件: ${fileName}`);
                break;
            }
        }

        if (!testFile) {
            console.log('❌ 未找到测试文件');
            console.log(`请确认 ${testFiles.join(' 或 ')} 是否在当前目录`);
            return;
        }

        console.log('');
        console.log('2. 测试文件上传');
        const testFilePath = path.join(__dirname, testFile);
        const formData = new FormData();
        const fileData = fs.readFileSync(testFilePath);
        formData.append('pdf', new Blob([fileData]), testFile);

        const uploadResponse = await axios.post(`${BASE_URL}/upload`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (uploadResponse.data.success) {
            console.log('✅ 上传成功');
            console.log('   任务ID:', uploadResponse.data.taskId);
            console.log('');
        } else {
            throw new Error(uploadResponse.data.error);
        }

        console.log('3. 测试PDF转换为Markdown');
        const convertResponse = await axios.post(`${BASE_URL}/convert`, {
            taskId: uploadResponse.data.taskId
        }, { headers: { 'Content-Type': 'application/json' } });

        if (convertResponse.data.success) {
            console.log('✅ 转换成功');
            console.log(`   转换内容长度: ${convertResponse.data.markdown.length} 字符`);
            console.log('');
        } else {
            throw new Error(convertResponse.data.error);
        }

        console.log('4. 测试表单生成');
        const formatResponse = await axios.post(`${BASE_URL}/api/format`, {
            markdown: convertResponse.data.markdown
        }, { headers: { 'Content-Type': 'application/json' } });

        if (formatResponse.data.success) {
            console.log('✅ 表单生成成功');
            console.log(`   响应类型: ${typeof formatResponse.data.formData}`);
            console.log('');

            const formData = formatResponse.data.formData;
            const sectionsCount = Object.keys(formData).length;
            let fieldsCount = 0;
            let emptyFields = 0;
            let requiredCount = 0;

            for (const [sectionId, section] of Object.entries(formData)) {
                console.log(`   部分: ${section.name}`);
                if (section.description) {
                    console.log(`   描述: ${section.description}`);
                }

                for (const [fieldId, field] of Object.entries(section.fields)) {
                    fieldsCount++;
                    if (field.required) requiredCount++;
                    if (!field.value || field.value.trim() === '') {
                        emptyFields++;
                        console.log(`      - ${field.label} [${field.required ? '必填' : ''}]: (空)`);
                    } else {
                        console.log(`      - ${field.label} [${field.required ? '必填' : ''}]: ${field.value}`);
                    }
                }
                console.log('');
            }

            console.log('✅ 表单统计');
            console.log(`   部分数: ${sectionsCount}`);
            console.log(`   字段数: ${fieldsCount}`);
            console.log(`   必填字段: ${requiredCount}`);
            console.log(`   空字段: ${emptyFields}`);

            // 保存结果
            const outputFile = `form-result-${Date.now()}.json`;
            fs.writeFileSync(outputFile, JSON.stringify(formData, null, 2));
            console.log(`   结果已保存到: ${outputFile}`);
            console.log('');
        } else {
            throw new Error(formatResponse.data.error);
        }

        console.log('5. 测试获取简历模板');
        const templateResponse = await axios.get(`${BASE_URL}/api/template`);

        if (templateResponse.data.success) {
            console.log('✅ 获取模板成功');
            console.log(`   模板包含 ${templateResponse.data.template.sections.length} 个部分`);
            console.log('');
        } else {
            throw new Error(templateResponse.data.error);
        }

        console.log('=== 所有测试通过 ===');
        console.log('🎉 表单生成系统已完全正常工作！');

    } catch (error) {
        console.log('❌ 测试失败');
        console.log('');

        if (error.response) {
            console.log(`请求失败: ${error.response.status}`);
            if (error.response.data) {
                console.log(`响应内容: ${JSON.stringify(error.response.data, null, 2)}`);
            }
        } else {
            console.log(`错误信息: ${error.message}`);
        }

        console.log('');
        console.log('💡 故障排除建议：');
        console.log('   1. 确认文件是否小于10MB且页数不超过20页');
        console.log('   2. 检查网络连接');
        console.log('   3. 确认防火墙/安全软件没有阻止连接');
        console.log('   4. 查看服务器控制台错误');
    }
}

testFormApi();