/**
 * 应用配置文件
 * API Key不会存储在这里，由用户在页面输入
 */

const APP_CONFIG = {
    // 大模型API配置
    llm: {
        endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
        model: 'doubao-seed-2-0-lite-260215'
    },

    // MinerU API配置（PDF转Markdown）
    minerU: {
        apiUrl: 'https://mineru.net/api/v1/agent'
    },

    // 简历模板
    template: {
        sections: [
            {
                id: 'sec_personal',
                name: '个人信息',
                description: '',
                enabled: true,
                allowMultiple: false,
                fields: [
                    { id: 'field_name', label: '姓名', type: 'text', required: true, format: '' },
                    { id: 'field_phone', label: '电话', type: 'text', required: false, format: '' },
                    { id: 'field_email', label: '邮箱', type: 'text', required: false, format: '' },
                    { id: 'field_age', label: '年龄', type: 'number', required: false, format: '' },
                    { id: 'field_location', label: '所在地', type: 'text', required: false, format: '' },
                    { id: 'field_gender', label: '性别', type: 'select', required: false, options: ['男', '女', '其他'] }
                ]
            },
            {
                id: 'sec_job_intention',
                name: '求职意向',
                description: '',
                enabled: true,
                allowMultiple: false,
                fields: [
                    { id: 'field_position', label: '意向岗位', type: 'text', required: false, format: '' },
                    { id: 'field_salary', label: '期望薪资', type: 'text', required: false, format: '' },
                    { id: 'field_work_location', label: '期望工作地点', type: 'text', required: false, format: '' },
                    { id: 'field_employment_type', label: '工作类型', type: 'select', required: false, options: ['全职', '兼职', '实习', '远程'] }
                ]
            },
            {
                id: 'sec_education',
                name: '教育背景',
                description: '',
                enabled: true,
                allowMultiple: true,
                fields: [
                    { id: 'field_school', label: '学校', type: 'text', required: true, format: '' },
                    { id: 'field_major', label: '专业', type: 'text', required: true, format: '' },
                    { id: 'field_degree', label: '学位', type: 'select', required: false, options: ['高中', '专科', '本科', '硕士', '博士'] },
                    { id: 'field_start_date', label: '开始时间', type: 'date', required: false, format: '' },
                    { id: 'field_end_date', label: '结束时间', type: 'date', required: false, format: '' },
                    { id: 'field_gpa', label: 'GPA', type: 'text', required: false, format: '' }
                ]
            },
            {
                id: 'sec_internship',
                name: '实习经历',
                description: '',
                enabled: true,
                allowMultiple: true,
                fields: [
                    { id: 'field_company', label: '公司', type: 'text', required: true, format: '' },
                    { id: 'field_position', label: '职位', type: 'text', required: true, format: '' },
                    { id: 'field_start_date', label: '开始时间', type: 'date', required: false, format: '' },
                    { id: 'field_end_date', label: '结束时间', type: 'date', required: false, format: '' },
                    { id: 'field_description', label: '工作描述', type: 'textarea', required: false, format: '' }
                ]
            },
            {
                id: 'sec_work',
                name: '工作经历',
                description: '',
                enabled: true,
                allowMultiple: true,
                fields: [
                    { id: 'field_company', label: '公司', type: 'text', required: true, format: '' },
                    { id: 'field_position', label: '职位', type: 'text', required: true, format: '' },
                    { id: 'field_start_date', label: '开始时间', type: 'date', required: false, format: '' },
                    { id: 'field_end_date', label: '结束时间', type: 'date', required: false, format: '' },
                    { id: 'field_description', label: '工作描述', type: 'textarea', required: false, format: '' }
                ]
            },
            {
                id: 'sec_project',
                name: '项目经历',
                description: '',
                enabled: true,
                allowMultiple: true,
                fields: [
                    { id: 'field_project_name', label: '项目名称', type: 'text', required: true, format: '' },
                    { id: 'field_role', label: '角色', type: 'text', required: false, format: '' },
                    { id: 'field_start_date', label: '开始时间', type: 'date', required: false, format: '' },
                    { id: 'field_end_date', label: '结束时间', type: 'date', required: false, format: '' },
                    { id: 'field_description', label: '项目描述', type: 'textarea', required: false, format: '' }
                ]
            },
            {
                id: 'sec_campus',
                name: '校园活动',
                description: '',
                enabled: true,
                allowMultiple: true,
                fields: [
                    { id: 'field_organization', label: '组织', type: 'text', required: false, format: '' },
                    { id: 'field_position', label: '职位', type: 'text', required: false, format: '' },
                    { id: 'field_description', label: '描述', type: 'textarea', required: false, format: '' }
                ]
            },
            {
                id: 'sec_skills',
                name: '技能特长',
                description: '',
                enabled: true,
                allowMultiple: false,
                fields: [
                    { id: 'field_languages', label: '语言能力', type: 'text', required: false, format: '' },
                    { id: 'field_technical_skills', label: '技术技能', type: 'textarea', required: false, format: '' },
                    { id: 'field_certificates', label: '证书', type: 'text', required: false, format: '' }
                ]
            },
            {
                id: 'sec_other',
                name: '其他信息',
                description: '',
                enabled: true,
                allowMultiple: false,
                fields: [
                    { id: 'field_remarks', label: '备注', type: 'textarea', required: false, format: '' }
                ]
            }
        ]
    }
};
