const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';

async function testCompleteFlow() {
    try {
        console.log('=== 测试简历解析系统 ===');
        console.log('');

        // 检查服务器状态
        console.log('1. 检查服务器状态');
        const healthResponse = await axios.get(BASE_URL);
        console.log('✅ 服务器正常运行');

        // 检查是否有测试文件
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

        // 保存转换后的Markdown到文件
        const outputFile = `converted_${Date.now()}.md`;
        fs.writeFileSync(outputFile, convertResponse.data.markdown);
        console.log(`✅ 转换结果已保存到: ${outputFile}`);
        console.log('');

        console.log('4. 测试大模型API格式化');
        const formatResponse = await axios.post(`${BASE_URL}/api/format`, {
            markdown: convertResponse.data.markdown
        }, { headers: { 'Content-Type': 'application/json' } });

        if (formatResponse.data.success) {
            console.log('✅ 格式化成功');
            console.log(`   格式化内容长度: ${formatResponse.data.formattedResume.length} 字符`);
            console.log('');

            const formattedFile = `formatted_${Date.now()}.md`;
            fs.writeFileSync(formattedFile, formatResponse.data.formattedResume);
            console.log(`✅ 格式化结果已保存到: ${formattedFile}`);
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

        console.log('=== 测试完成 ===');
        console.log('');
        console.log('🎉 所有功能均正常工作！');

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
        console.log('   2. 检查是否有网络连接问题');
        console.log('   3. 确认是否有其他程序占用3000端口');
        console.log('   4. 查看服务器日志获取详细信息');
    }
}

testCompleteFlow();