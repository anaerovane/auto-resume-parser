/**
 * 纯前端简历解析应用
 * API Key由用户输入，直接在浏览器中调用API
 */

let currentFile = null;
let currentFileUrl = null;
let resumeTemplate = APP_CONFIG.template;
let currentFormData = null;
let currentMarkdown = '';
let currentEditType = null;
let currentEditIndex = null;
let currentEditFieldIndex = null;

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const statusArea = document.getElementById('statusArea');
const apiKeyInput = document.getElementById('apiKeyInput');
const extractBtn = document.getElementById('extractBtn');
const formatBtn = document.getElementById('formatBtn');
const clearBtn = document.getElementById('clearBtn');
const exportBtn = document.getElementById('exportBtn');
const pdfContainer = document.getElementById('pdfContainer');
const markdownContainer = document.getElementById('markdownContainer');
const formContainer = document.getElementById('formContainer');
const templateContainer = document.getElementById('templateContainer');

// 初始化
function init() {
    const savedApiKey = localStorage.getItem('llm_api_key');
    if (savedApiKey) {
        apiKeyInput.value = savedApiKey;
    }

    apiKeyInput.addEventListener('input', saveApiKey);
    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handleFile(e.target.files[0]);
    });

    extractBtn.addEventListener('click', () => extractContent());
    formatBtn.addEventListener('click', () => formatResume());
    clearBtn.addEventListener('click', clearAll);
    exportBtn.addEventListener('click', exportResume);

    document.getElementById('addSectionBtn').addEventListener('click', () => {
        currentEditType = 'addSection';
        currentEditIndex = null;
        showEditModal('添加部分', `
            <div class="form-group">
                <label>部分名称</label>
                <input type="text" id="editName" placeholder="例如：教育背景">
            </div>
            <div class="form-group">
                <label>描述（可选）</label>
                <textarea id="editDesc" placeholder="简单描述这个部分"></textarea>
            </div>
            <div class="form-group">
                <label>
                    <input type="checkbox" id="editAllowMultiple"> 允许多段经历
                </label>
            </div>
        `, () => {
            resumeTemplate.sections.push({
                id: 'sec_' + Date.now(),
                name: document.getElementById('editName').value,
                description: document.getElementById('editDesc').value,
                enabled: true,
                allowMultiple: document.getElementById('editAllowMultiple').checked,
                fields: []
            });
            saveTemplate();
            renderTemplate();
        });
    });

    renderTemplate();
}

function saveApiKey() {
    const apiKey = apiKeyInput.value.trim();
    if (apiKey.length > 10) {
        localStorage.setItem('llm_api_key', apiKey);
        statusArea.textContent = 'API Key已保存';
        statusArea.className = 'status status-success';
        setTimeout(() => {
            statusArea.textContent = '';
            statusArea.className = '';
        }, 3000);
    }
}

async function handleFile(file) {
    currentFile = file;
    showFileInfo(file);

    if (file.name.toLowerCase().endsWith('.pdf')) {
        currentFileUrl = URL.createObjectURL(file);
        pdfContainer.innerHTML = `<iframe src="${currentFileUrl}"></iframe>`;
        statusArea.textContent = 'PDF文件已准备好，点击解析按钮';
        statusArea.className = 'status status-info';
    } else if (file.name.toLowerCase().endsWith('.md') || file.name.toLowerCase().endsWith('.txt')) {
        const content = await readFileAsText(file);
        displayMarkdown(content);
        statusArea.textContent = 'Markdown文件已读取';
        statusArea.className = 'status status-success';
    }

    extractBtn.disabled = false;
    clearBtn.disabled = false;
    formatBtn.disabled = file.name.toLowerCase().endsWith('.md') || file.name.toLowerCase().endsWith('.txt') ? false : true;
}

function showFileInfo(file) {
    fileInfo.style.display = 'block';
    fileInfo.className = 'file-info';
    fileInfo.innerHTML = `
        <strong>📄 文件名：</strong>${file.name}<br>
        <strong>📏 大小：</strong>${formatFileSize(file.size)}
    `;
}

async function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsText(file);
    });
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

async function extractContent() {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
        showStatus('❌ 请先输入API Key', 'error');
        return;
    }

    if (!currentFile) {
        const markdown = prompt('请粘贴Markdown内容：');
        if (markdown) {
            displayMarkdown(markdown);
            formatBtn.disabled = false;
        }
        return;
    }

    try {
        extractBtn.disabled = true;
        extractBtn.innerHTML = '<span class="loading"></span>解析中...';
        showStatus('📄 正在解析内容...', 'info');

        const markdown = prompt('PDF解析需要跨域代理，暂时不支持。请直接粘贴Markdown内容：');
        if (!markdown) {
            showStatus('解析取消', 'info');
            extractBtn.disabled = false;
            extractBtn.textContent = '🔄 解析PDF (或粘贴Markdown)';
            return;
        }

        displayMarkdown(markdown);
        showStatus('✅ 内容解析完成', 'success');
        formatBtn.disabled = false;
    } catch (error) {
        showStatus(`❌ 解析失败: ${error.message}`, 'error');
        console.error(error);
    } finally {
        extractBtn.disabled = false;
        extractBtn.textContent = '🔄 解析PDF (或粘贴Markdown)';
    }
}

function displayMarkdown(content) {
    currentMarkdown = content;
    markdownContainer.innerHTML = '';
    const textarea = document.createElement('textarea');
    textarea.className = 'markdown-output';
    textarea.value = content;
    textarea.readOnly = false;
    markdownContainer.appendChild(textarea);

    formatBtn.disabled = false;
}

async function formatResume() {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
        showStatus('❌ 请先输入API Key', 'error');
        return;
    }

    if (!currentMarkdown.trim()) {
        showStatus('❌ 没有内容可以格式化', 'error');
        return;
    }

    try {
        formatBtn.disabled = true;
        formatBtn.innerHTML = '<span class="loading"></span>格式化中...';
        showStatus('💡 正在调用大模型格式化简历...', 'info');

        const formData = await formatResumeData(currentMarkdown, apiKey);
        currentFormData = formData;
        displayForm(formData);
        exportBtn.disabled = false;
        showStatus('✅ 简历表单生成完成', 'success');
    } catch (error) {
        showStatus(`❌ 格式化失败: ${error.message}`, 'error');
        console.error(error);
    } finally {
        formatBtn.disabled = false;
        formatBtn.textContent = '📋 生成简历表单';
    }
}

async function formatResumeData(markdown, apiKey) {
    const systemPrompt = `你是一个专业的简历信息提取专家。请从简历内容中提取信息，按照给定的JSON格式输出。

重要要求：
1. 只输出JSON，不要任何其他解释文字
2. 对于allowMultiple为true的部分（实习经历、工作经历等），如果有多段，应该返回一个数组
3. 对于allowMultiple为false的部分，返回单个对象
4. 如果某个字段在简历中找不到对应信息，value保持为空字符串""
5. 严格按照JSON格式输出
6. 日期格式保持原文格式或统一为YYYY-MM
7. 仔细阅读简历的每一行，不要遗漏信息`;

    const schemaExample = {};
    for (const section of resumeTemplate.sections) {
        if (!section.enabled) continue;

        const sectionData = {};
        for (const field of section.fields) {
            sectionData[field.id] = "";
        }

        if (section.allowMultiple) {
            schemaExample[section.id] = {
                name: section.name,
                allowMultiple: true,
                data: [sectionData]
            };
        } else {
            schemaExample[section.id] = {
                name: section.name,
                allowMultiple: false,
                data: sectionData
            };
        }
    }

    const userPrompt = `## JSON格式示例
${JSON.stringify(schemaExample, null, 2)}

## 输入简历内容
${markdown}

请输出符合上面格式的JSON。对于有多段经历的部分，请在data数组中包含所有经历。`;

    const response = await callLLM(systemPrompt, userPrompt, apiKey);
    const llmOutput = response.choices[0].message.content;

    let formData;
    try {
        const jsonMatch = llmOutput.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            formData = JSON.parse(jsonMatch[0]);
        } else {
            formData = JSON.parse(llmOutput);
        }
    } catch (e) {
        console.error('解析JSON失败，使用空模板:', e);
        formData = schemaExample;
    }

    return formData;
}

async function polishText(text, apiKey, fieldType = 'description') {
    const systemPrompt = `你是一个专业的文本润色专家。请根据字段类型对输入文本进行润色。

重要要求：
1. 保持原意不变
2. 优化表达，使内容更专业、清晰、简洁
3. 增强语言的说服力和表现力
4. 对于技术类描述，突出技术难点、解决方案和成果
5. 对于项目经验，强调个人贡献和价值
6. 对于实习/工作经历，突出职责、成果和技能应用
7. 只返回润色后的文本，不要任何其他解释文字`;

    const userPrompt = `请润色以下${fieldType}文本：\n\n${text}`;

    const response = await callLLM(systemPrompt, userPrompt, apiKey);
    return response.choices[0].message.content.trim();
}

async function callLLM(systemPrompt, userPrompt, apiKey) {
    const requestBody = {
        model: APP_CONFIG.llm.model,
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ],
        temperature: 0.1,
        max_tokens: 4000
    };

    const response = await fetch(APP_CONFIG.llm.endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API调用失败: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error);
    }

    return data;
}

function displayForm(formData) {
    formContainer.innerHTML = '';

    for (const [sectionId, section] of Object.entries(formData)) {
        const templateSection = resumeTemplate.sections.find(s => s.id === sectionId);
        if (!templateSection || !templateSection.enabled) continue;

        const sectionEl = document.createElement('div');
        sectionEl.className = 'form-section';
        sectionEl.dataset.sectionId = sectionId;

        if (templateSection.allowMultiple) {
            const experiences = section.data || [];

            let experiencesHtml = experiences.map((exp, expIndex) => {
                let fieldsHtml = renderFields(templateSection.fields, exp);
                fieldsHtml = fieldsHtml.replace(/data-section-id=""/g, `data-section-id="${sectionId}"`);
                fieldsHtml = fieldsHtml.replace(/data-exp-index=""/g, `data-exp-index="${expIndex}"`);
                return `
                    <div class="experience-card" data-exp-index="${expIndex}">
                        <div class="experience-card-header">
                            <span class="experience-card-title">📝 ${templateSection.name} #${expIndex + 1}</span>
                            <button class="btn btn-danger btn-small" onclick="removeExperience('${sectionId}', ${expIndex})" style="margin:0;padding:4px 10px;">删除</button>
                        </div>
                        ${fieldsHtml}
                    </div>
                `;
            }).join('');

            experiencesHtml += `
                <button class="add-experience-btn" onclick="addExperience('${sectionId}')">
                    + 添加${templateSection.name}
                </button>
            `;

            sectionEl.innerHTML = `
                <div class="form-section-header">
                    📋 ${templateSection.name}
                    ${templateSection.description ? `<div class="form-section-desc">${templateSection.description}</div>` : ''}
                </div>
                <div class="form-section-body">
                    ${experiencesHtml}
                </div>
            `;
        } else {
            let fieldsHtml = renderFields(templateSection.fields, section.data || {});
            fieldsHtml = fieldsHtml.replace(/data-section-id=""/g, `data-section-id="${sectionId}"`);
            fieldsHtml = fieldsHtml.replace(/data-exp-index=""/g, 'data-exp-index="-1"');
            sectionEl.innerHTML = `
                <div class="form-section-header">
                    📋 ${templateSection.name}
                    ${templateSection.description ? `<div class="form-section-desc">${templateSection.description}</div>` : ''}
                </div>
                <div class="form-section-body">
                    ${fieldsHtml}
                </div>
            `;
        }

        formContainer.appendChild(sectionEl);
    }

    bindFormEvents();
}

function renderFields(fields, data) {
    let html = '';
    for (const field of fields) {
        const value = data[field.id] || '';
        const isEmpty = !value || value.trim() === '';
        const fieldClass = isEmpty && field.required ? 'form-field empty' : 'form-field';
        const isDescription = field.type === 'textarea' || field.id.toLowerCase().includes('description');

        html += `<div class="${fieldClass}" data-field-id="${field.id}">
            <label>
                ${field.label}
                ${field.required ? '<span class="required">*</span>' : ''}
            </label>`;

        switch (field.type) {
            case 'textarea':
                html += `<textarea data-field-id="${field.id}" placeholder="${field.format || ''}">${value}</textarea>`;
                break;
            case 'date':
                html += `<input type="date" data-field-id="${field.id}" value="${value}">`;
                break;
            case 'number':
                html += `<input type="number" data-field-id="${field.id}" value="${value}" placeholder="${field.format || ''}">`;
                break;
            case 'select':
                html += `<select data-field-id="${field.id}">
                    <option value="">请选择</option>
                    ${(field.options || []).map(opt => `<option value="${opt}" ${value === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>`;
                break;
            case 'radio':
                html += `<div class="radio-group">
                    ${(field.options || []).map((opt, i) => `
                        <label class="radio-option ${value === opt ? 'selected' : ''}">
                            <input type="radio" name="radio_${field.id}" value="${opt}" ${value === opt ? 'checked' : ''}>
                            ${opt}
                        </label>
                    `).join('')}
                </div>`;
                break;
            case 'checkbox':
                const selectedValues = (value || '').split(',').map(v => v.trim()).filter(v => v);
                html += `<div class="checkbox-group">
                    ${(field.options || []).map((opt, i) => `
                        <label class="checkbox-option ${selectedValues.includes(opt) ? 'selected' : ''}">
                            <input type="checkbox" value="${opt}" ${selectedValues.includes(opt) ? 'checked' : ''}>
                            ${opt}
                        </label>
                    `).join('')}
                </div>`;
                break;
            default:
                html += `<input type="text" data-field-id="${field.id}" value="${value}" placeholder="${field.format || ''}">`;
        }

        if (isDescription && value.trim()) {
            html += `
                <div style="margin-top:8px;">
                    <button class="btn btn-small btn-warning polish-btn"
                        data-field-id="${field.id}"
                        data-section-id=""
                        data-exp-index=""
                        title="润色文本">
                        ✨ 润色
                    </button>
                </div>
            `;
        }

        if (isEmpty && field.required) {
            html += `<div class="field-hint warning">⚠️ 此项需要补充</div>`;
        }

        html += `</div>`;
    }
    return html;
}

function bindFormEvents() {
    formContainer.querySelectorAll('input, textarea, select').forEach(input => {
        input.addEventListener('input', (e) => {
            const fieldId = e.target.dataset.fieldId;
            if (!fieldId) return;
            updateFormValue(fieldId, e.target.value, e.target);
        });
    });

    formContainer.querySelectorAll('.radio-option input').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const container = e.target.closest('.radio-group');
            container.querySelectorAll('.radio-option').forEach(opt => opt.classList.remove('selected'));
            e.target.closest('.radio-option').classList.add('selected');
        });
    });

    formContainer.querySelectorAll('.checkbox-option input').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const optionEl = e.target.closest('.checkbox-option');
            if (e.target.checked) {
                optionEl.classList.add('selected');
            } else {
                optionEl.classList.remove('selected');
            }
        });
    });

    formContainer.querySelectorAll('.polish-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const button = e.target.closest('.polish-btn');
            const fieldId = button.dataset.fieldId;
            const sectionId = button.dataset.sectionId;
            const expIndex = parseInt(button.dataset.expIndex);
            await polishField(fieldId, sectionId, expIndex, button);
        });
    });
}

async function polishField(fieldId, sectionId, expIndex, button) {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
        showStatus('❌ 请先输入API Key', 'error');
        return;
    }

    let value = '';
    let inputElement = null;

    if (expIndex >= 0) {
        if (currentFormData && currentFormData[sectionId] && currentFormData[sectionId].data && currentFormData[sectionId].data[expIndex]) {
            value = currentFormData[sectionId].data[expIndex][fieldId] || '';
        }
        inputElement = formContainer.querySelector(`.experience-card[data-exp-index="${expIndex}"] [data-field-id="${fieldId}"]`);
    } else {
        if (currentFormData && currentFormData[sectionId] && currentFormData[sectionId].data) {
            value = currentFormData[sectionId].data[fieldId] || '';
        }
        inputElement = formContainer.querySelector(`[data-field-id="${fieldId}"]`);
    }

    if (!value.trim()) {
        showStatus('❌ 文本为空，无法润色', 'error');
        return;
    }

    const originalText = button.textContent;
    button.disabled = true;
    button.innerHTML = '<span class="loading"></span>润色中...';

    try {
        const polished = await polishText(value, apiKey, 'description');
        updateFormValue(fieldId, polished, inputElement);
        showStatus('✅ 文本润色完成', 'success');
    } catch (error) {
        showStatus(`❌ 润色失败: ${error.message}`, 'error');
        console.error(error);
    } finally {
        button.disabled = false;
        button.textContent = originalText;
    }
}

function updateFormValue(fieldId, value, element) {
    const fieldEl = element.closest('.form-field');
    if (!fieldEl) return;

    const sectionEl = fieldEl.closest('.form-section') || fieldEl.closest('.experience-card');
    if (!sectionEl) return;

    const sectionId = sectionEl.closest('.form-section')?.dataset.sectionId;
    if (!sectionId || !currentFormData || !currentFormData[sectionId]) return;

    if (sectionEl.dataset.expIndex !== undefined) {
        const expIndex = parseInt(sectionEl.dataset.expIndex);
        if (currentFormData[sectionId].data && currentFormData[sectionId].data[expIndex]) {
            currentFormData[sectionId].data[expIndex][fieldId] = value;
        }
    } else {
        if (currentFormData[sectionId].data) {
            currentFormData[sectionId].data[fieldId] = value;
        }
    }

    if (fieldEl) {
        if (!value || value.trim() === '') {
            fieldEl.classList.add('empty');
        } else {
            fieldEl.classList.remove('empty');
        }
    }
}

window.addExperience = function(sectionId) {
    if (!currentFormData || !currentFormData[sectionId]) return;

    const templateSection = resumeTemplate.sections.find(s => s.id === sectionId);
    if (!templateSection) return;

    const newExp = {};
    for (const field of templateSection.fields) {
        newExp[field.id] = '';
    }

    if (!currentFormData[sectionId].data) {
        currentFormData[sectionId].data = [];
    }
    currentFormData[sectionId].data.push(newExp);

    displayForm(currentFormData);
};

window.removeExperience = function(sectionId, expIndex) {
    if (!currentFormData || !currentFormData[sectionId] || !currentFormData[sectionId].data) return;

    currentFormData[sectionId].data.splice(expIndex, 1);
    displayForm(currentFormData);
};

function clearAll() {
    if (confirm('确定要清空所有内容吗？')) {
        if (currentFileUrl) URL.revokeObjectURL(currentFileUrl);

        currentFile = null;
        currentFileUrl = null;
        currentMarkdown = '';
        currentFormData = null;

        fileInput.value = '';
        fileInfo.style.display = 'none';
        statusArea.textContent = '';
        statusArea.className = '';

        pdfContainer.innerHTML = `
            <div class="pdf-placeholder">
                <div>📑</div>
                <div>请先上传文件或粘贴Markdown</div>
            </div>
        `;

        markdownContainer.innerHTML = `
            <div class="markdown-placeholder">
                解析后的内容将显示在这里
            </div>
        `;

        formContainer.innerHTML = `
            <div class="markdown-placeholder">
                生成后的简历表单将显示在这里
            </div>
        `;

        extractBtn.disabled = true;
        formatBtn.disabled = true;
        clearBtn.disabled = true;
        exportBtn.disabled = true;
    }
}

function exportResume() {
    if (!currentFormData) return;

    let markdown = '# 简历信息\n\n';

    for (const [sectionId, section] of Object.entries(currentFormData)) {
        const templateSection = resumeTemplate.sections.find(s => s.id === sectionId);
        if (!templateSection || !templateSection.enabled) continue;

        markdown += `## ${templateSection.name}\n\n`;

        if (templateSection.allowMultiple) {
            const experiences = section.data || [];
            experiences.forEach((exp, expIndex) => {
                markdown += `### ${templateSection.name} #${expIndex + 1}\n\n`;
                for (const field of templateSection.fields) {
                    const value = exp[field.id] || '[需补充]';
                    markdown += `- **${field.label}**: ${value}\n`;
                }
                markdown += '\n';
            });
        } else {
            const data = section.data || {};
            for (const field of templateSection.fields) {
                const value = data[field.id] || '[需补充]';
                markdown += `- **${field.label}**: ${value}\n`;
            }
            markdown += '\n';
        }
    }

    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '简历信息.md';
    a.click();
    URL.revokeObjectURL(url);
}

function showStatus(message, type = 'info') {
    statusArea.textContent = message;
    statusArea.className = `status status-${type}`;
}

function saveTemplate() {
    localStorage.setItem('resume_template', JSON.stringify(resumeTemplate));
}

function loadTemplate() {
    const saved = localStorage.getItem('resume_template');
    if (saved) {
        try {
            resumeTemplate = JSON.parse(saved);
        } catch (e) {
            console.error('加载模板失败:', e);
        }
    }
}

function renderTemplate() {
    templateContainer.innerHTML = '';

    resumeTemplate.sections.forEach((section, index) => {
        const sectionEl = document.createElement('div');
        sectionEl.className = 'template-item';

        sectionEl.innerHTML = `
            <div class="template-item-header">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <label class="toggle-switch">
                        <input type="checkbox" ${section.enabled ? 'checked' : ''}
                            onchange="toggleSection(${index})">
                        <span class="toggle-slider"></span>
                    </label>
                    <span class="template-item-name">
                        ${section.name}
                        ${section.allowMultiple ? '<span style="font-size:10px;color:#999;">(多段)</span>' : ''}
                    </span>
                </div>
                <div class="template-item-controls">
                    <button class="btn-warning" onclick="editSection(${index})">编辑</button>
                    <button class="btn-primary" onclick="addField(${index})">+字段</button>
                    <button class="btn-danger" onclick="deleteSection(${index})">删除</button>
                </div>
            </div>
            ${section.fields.map((field, fieldIndex) => `
                <div class="field-item">
                    <span class="field-label">${field.label}</span>
                    <span class="field-type">${field.type || 'text'}</span>
                    <div class="field-controls">
                        <button class="btn-warning" onclick="editField(${index}, ${fieldIndex})">编辑</button>
                        <button class="btn-danger" onclick="deleteField(${index}, ${fieldIndex})">删除</button>
                    </div>
                </div>
            `).join('')}
        `;

        templateContainer.appendChild(sectionEl);
    });
}

window.toggleSection = function(index) {
    resumeTemplate.sections[index].enabled = !resumeTemplate.sections[index].enabled;
    saveTemplate();
    renderTemplate();
};

window.editSection = function(index) {
    currentEditType = 'editSection';
    currentEditIndex = index;
    const section = resumeTemplate.sections[index];
    showEditModal('编辑部分', `
        <div class="form-group">
            <label>部分名称</label>
            <input type="text" id="editName" value="${section.name}">
        </div>
        <div class="form-group">
            <label>描述（可选）</label>
            <textarea id="editDesc">${section.description || ''}</textarea>
        </div>
        <div class="form-group">
            <label>
                <input type="checkbox" id="editAllowMultiple" ${section.allowMultiple ? 'checked' : ''}> 允许多段经历
            </label>
        </div>
    `, () => {
        resumeTemplate.sections[index].name = document.getElementById('editName').value;
        resumeTemplate.sections[index].description = document.getElementById('editDesc').value;
        resumeTemplate.sections[index].allowMultiple = document.getElementById('editAllowMultiple').checked;
        saveTemplate();
        renderTemplate();
    });
};

window.deleteSection = function(index) {
    if (confirm('确定要删除这个部分吗？')) {
        resumeTemplate.sections.splice(index, 1);
        saveTemplate();
        renderTemplate();
    }
};

window.addField = function(sectionIndex) {
    currentEditType = 'addField';
    currentEditIndex = sectionIndex;
    showEditModal('添加字段', `
        <div class="form-group">
            <label>字段名称</label>
            <input type="text" id="editName" placeholder="例如：姓名">
        </div>
        <div class="form-group">
            <label>字段类型</label>
            <select id="editType">
                <option value="text">文本</option>
                <option value="textarea">多行文本</option>
                <option value="number">数字</option>
                <option value="date">日期</option>
                <option value="select">下拉选择</option>
                <option value="radio">单选</option>
                <option value="checkbox">多选</option>
            </select>
        </div>
        <div class="form-group" id="optionsGroup" style="display:none;">
            <label>选项（每行一个）</label>
            <textarea id="editOptions" placeholder="选项1&#10;选项2&#10;选项3"></textarea>
        </div>
        <div class="form-group">
            <label>提示/格式（可选）</label>
            <input type="text" id="editFormat" placeholder="例如：YYYY-MM">
        </div>
        <div class="form-group">
            <label>
                <input type="checkbox" id="editRequired"> 必填项
            </label>
        </div>
    `, () => {
        const type = document.getElementById('editType').value;
        const optionsText = document.getElementById('editOptions').value;
        const options = type === 'select' || type === 'radio' || type === 'checkbox'
            ? optionsText.split('\n').map(o => o.trim()).filter(o => o)
            : [];

        resumeTemplate.sections[sectionIndex].fields.push({
            id: 'field_' + Date.now(),
            label: document.getElementById('editName').value,
            type: type,
            format: document.getElementById('editFormat').value || '',
            required: document.getElementById('editRequired').checked,
            options: options
        });
        saveTemplate();
        renderTemplate();
    });

    setTimeout(() => {
        const typeSelect = document.getElementById('editType');
        const optionsGroup = document.getElementById('optionsGroup');
        typeSelect.addEventListener('change', () => {
            const type = typeSelect.value;
            if (type === 'select' || type === 'radio' || type === 'checkbox') {
                optionsGroup.style.display = 'block';
            } else {
                optionsGroup.style.display = 'none';
            }
        });
    }, 100);
};

window.editField = function(sectionIndex, fieldIndex) {
    currentEditType = 'editField';
    currentEditIndex = sectionIndex;
    currentEditFieldIndex = fieldIndex;
    const field = resumeTemplate.sections[sectionIndex].fields[fieldIndex];
    showEditModal('编辑字段', `
        <div class="form-group">
            <label>字段名称</label>
            <input type="text" id="editName" value="${field.label}">
        </div>
        <div class="form-group">
            <label>字段类型</label>
            <select id="editType">
                <option value="text" ${field.type === 'text' ? 'selected' : ''}>文本</option>
                <option value="textarea" ${field.type === 'textarea' ? 'selected' : ''}>多行文本</option>
                <option value="number" ${field.type === 'number' ? 'selected' : ''}>数字</option>
                <option value="date" ${field.type === 'date' ? 'selected' : ''}>日期</option>
                <option value="select" ${field.type === 'select' ? 'selected' : ''}>下拉选择</option>
                <option value="radio" ${field.type === 'radio' ? 'selected' : ''}>单选</option>
                <option value="checkbox" ${field.type === 'checkbox' ? 'selected' : ''}>多选</option>
            </select>
        </div>
        <div class="form-group" id="optionsGroup" style="${(field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') ? 'display:block' : 'display:none'};">
            <label>选项（每行一个）</label>
            <textarea id="editOptions">${(field.options || []).join('\\n')}</textarea>
        </div>
        <div class="form-group">
            <label>提示/格式（可选）</label>
            <input type="text" id="editFormat" value="${field.format || ''}">
        </div>
        <div class="form-group">
            <label>
                <input type="checkbox" id="editRequired" ${field.required ? 'checked' : ''}> 必填项
            </label>
        </div>
    `, () => {
        const type = document.getElementById('editType').value;
        const optionsText = document.getElementById('editOptions').value;
        const options = type === 'select' || type === 'radio' || type === 'checkbox'
            ? optionsText.split('\n').map(o => o.trim()).filter(o => o)
            : [];

        resumeTemplate.sections[sectionIndex].fields[fieldIndex].label = document.getElementById('editName').value;
        resumeTemplate.sections[sectionIndex].fields[fieldIndex].type = type;
        resumeTemplate.sections[sectionIndex].fields[fieldIndex].format = document.getElementById('editFormat').value || '';
        resumeTemplate.sections[sectionIndex].fields[fieldIndex].required = document.getElementById('editRequired').checked;
        resumeTemplate.sections[sectionIndex].fields[fieldIndex].options = options;
        saveTemplate();
        renderTemplate();
    });

    setTimeout(() => {
        const typeSelect = document.getElementById('editType');
        const optionsGroup = document.getElementById('optionsGroup');
        typeSelect.addEventListener('change', () => {
            const type = typeSelect.value;
            if (type === 'select' || type === 'radio' || type === 'checkbox') {
                optionsGroup.style.display = 'block';
            } else {
                optionsGroup.style.display = 'none';
            }
        });
    }, 100);
};

window.deleteField = function(sectionIndex, fieldIndex) {
    if (confirm('确定要删除这个字段吗？')) {
        resumeTemplate.sections[sectionIndex].fields.splice(fieldIndex, 1);
        saveTemplate();
        renderTemplate();
    }
};

function showEditModal(title, bodyHTML, onSave) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHTML;
    document.getElementById('editModal').classList.add('active');

    document.getElementById('saveModalBtn').onclick = () => {
        onSave();
        hideEditModal();
    };
    document.getElementById('cancelModalBtn').onclick = hideEditModal;
}

function hideEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

document.addEventListener('DOMContentLoaded', () => {
    loadTemplate();
    init();
});
