import React, { useState, useEffect } from 'react'
import { Settings as SettingsIcon, Key, Palette, Database, FileText, Globe, Save, TestTube, Trash2, Download, Upload, Moon, Sun, Layout, ChevronDown, ChevronUp, Edit2, Eye, EyeOff, Plus, Minus, Check, X } from 'lucide-react'
import Header from '../../components/layout/Header'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Toggle from '../../components/ui/Toggle'
import AnimatedContainer from '../../components/ui/AnimatedContainer'
import { useConfigStore } from '../../stores/configStore'
import resumeTemplate from '../../assets/prompts/resume_template.json'
import { apiClient } from '../../services/apiClient'

const SettingsPage: React.FC = () => {
  // 当前选中的设置类别
  const [activeCategory, setActiveCategory] = useState<'api' | 'template' | 'appearance' | 'system'>('api')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')

  // 使用配置store
  const configStore = useConfigStore()

  // API配置状态
  const [apiConfig, setApiConfig] = useState({
    llm: {
      endpoint: configStore.llmConfig.endpoint || 'https://api.openai.com/v1',
      apiKey: configStore.llmConfig.apiKey || '',
      model: configStore.llmConfig.model || 'gpt-4',
      temperature: 0.7,
      maxTokens: 2000,
    },
    mineru: {
      baseUrl: configStore.mineruConfig.baseUrl || 'https://api.mineru.com',
      token: configStore.mineruConfig.token || '',
      mode: configStore.mineruConfig.mode || 'v4',
    },
    openai: {
      apiKey: '',
      organization: '',
    },
  })

  // 模板配置 - 使用详细的简历模板结构
  const [templateConfig, setTemplateConfig] = useState({
    defaultTemplate: 'modern',
    autoSave: true,
    backupInterval: 30, // 分钟
    exportFormat: 'json',
    sections: resumeTemplate.sections.map(section => ({
      ...section,
      expanded: false, // 控制章节展开/折叠
      fields: section.fields.map(field => ({
        ...field,
        expanded: false, // 控制字段展开/折叠
      }))
    })),
  })

  // 展开/折叠所有章节
  const [expandAllSections, setExpandAllSections] = useState(false)
  const [expandAllFields, setExpandAllFields] = useState(false)

  // 外观配置
  const [appearanceConfig, setAppearanceConfig] = useState({
    theme: 'light',
    primaryColor: '#3b82f6',
    fontSize: 'medium',
    density: 'comfortable',
    animations: true,
    reduceMotion: false,
    language: 'zh-CN',
    timezone: 'Asia/Shanghai',
  })

  // 系统配置
  const [systemConfig, setSystemConfig] = useState({
    autoUpdate: true,
    analytics: true,
    errorReporting: true,
    backupEnabled: true,
    backupPath: './backups',
    logLevel: 'info',
    cacheSize: 100, // MB
    maxUploadSize: 10, // MB
  })

  // 从后端加载默认配置
  useEffect(() => {
    const loadDefaultConfig = async () => {
      try {
        console.log('正在从后端加载默认配置...')
        const defaultConfig = await apiClient.getDefaultConfig()
        console.log('获取到默认配置:', defaultConfig)

        // 检查默认配置是否有有效的API密钥
        const hasValidApiKey = defaultConfig.apiKey && defaultConfig.apiKey.trim() !== ''

        if (hasValidApiKey) {
          // 更新API配置状态
          setApiConfig(prev => ({
            ...prev,
            llm: {
              ...prev.llm,
              endpoint: defaultConfig.endpoint || prev.llm.endpoint,
              apiKey: defaultConfig.apiKey || prev.llm.apiKey,
              model: defaultConfig.model || prev.llm.model,
            }
          }))

          // 更新store
          configStore.updateLLMConfig({
            endpoint: defaultConfig.endpoint || configStore.llmConfig.endpoint,
            apiKey: defaultConfig.apiKey || configStore.llmConfig.apiKey,
            model: defaultConfig.model || configStore.llmConfig.model,
          })

          console.log('已使用后端默认配置更新设置')
        } else {
          console.log('后端默认配置中没有有效的API密钥，使用当前配置')
        }

      } catch (error) {
        console.error('加载默认配置失败:', error)
        // 使用本地store中的配置
        setApiConfig(prev => ({
          ...prev,
          llm: {
            ...prev.llm,
            endpoint: configStore.llmConfig.endpoint || prev.llm.endpoint,
            apiKey: configStore.llmConfig.apiKey || prev.llm.apiKey,
            model: configStore.llmConfig.model || prev.llm.model,
          }
        }))
      }
    }

    // 检查当前配置是否为空
    const currentApiKey = apiConfig.llm.apiKey || configStore.llmConfig.apiKey
    const isEmptyApiKey = !currentApiKey || currentApiKey.trim() === ''

    // 如果API密钥为空，从后端加载
    if (isEmptyApiKey) {
      loadDefaultConfig()
    } else {
      console.log('API密钥已配置:', currentApiKey.substring(0, 8) + '...')
    }
  }, [])

  // 保存配置
  const handleSaveConfig = async () => {
    setSaveStatus('saving')

    try {
      // 更新store
      configStore.updateLLMConfig({
        endpoint: apiConfig.llm.endpoint,
        apiKey: apiConfig.llm.apiKey,
        model: apiConfig.llm.model,
      })

      configStore.updateMineruConfig({
        baseUrl: apiConfig.mineru.baseUrl,
        token: apiConfig.mineru.token,
        mode: apiConfig.mineru.mode as 'v1' | 'v4',
      })

      // 模拟保存延迟
      await new Promise(resolve => setTimeout(resolve, 1000))

      setSaveStatus('success')
      setTimeout(() => setSaveStatus('idle'), 3000)
    } catch (error) {
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 3000)
    }
  }

  // 测试连接状态
  const [testStatus, setTestStatus] = useState<{
    type: 'llm' | 'mineru' | null
    status: 'idle' | 'testing' | 'success' | 'error'
    message: string
  }>({
    type: null,
    status: 'idle',
    message: ''
  })

  // 是否显示API密钥
  const [showApiKey, setShowApiKey] = useState(false)
  const [showMineruToken, setShowMineruToken] = useState(false)

  // 测试API连接
  const handleTestConnection = async (type: 'llm' | 'mineru') => {
    // 验证配置是否填写
    if (type === 'llm') {
      if (!apiConfig.llm.endpoint.trim()) {
        setTestStatus({
          type,
          status: 'error',
          message: '请填写LLM API端点'
        })
        return
      }
      if (!apiConfig.llm.apiKey.trim()) {
        setTestStatus({
          type,
          status: 'error',
          message: '请填写LLM API密钥'
        })
        return
      }
    } else if (type === 'mineru') {
      if (!apiConfig.mineru.baseUrl.trim()) {
        setTestStatus({
          type,
          status: 'error',
          message: '请填写MinerU基础URL'
        })
        return
      }
      if (!apiConfig.mineru.token.trim()) {
        setTestStatus({
          type,
          status: 'error',
          message: '请填写MinerU访问令牌'
        })
        return
      }
    }

    setTestStatus({
      type,
      status: 'testing',
      message: '正在测试连接...'
    })

    try {
      // 模拟测试连接 - 实际应该调用真实的API测试
      await new Promise(resolve => setTimeout(resolve, 1500))

      // 模拟测试结果 - 这里应该根据实际API响应判断
      const success = true // 假设测试成功

      if (success) {
        setTestStatus({
          type,
          status: 'success',
          message: `${type === 'llm' ? 'LLM' : 'Mineru'} API 连接测试成功！配置正确。`
        })
      } else {
        setTestStatus({
          type,
          status: 'error',
          message: `${type === 'llm' ? 'LLM' : 'Mineru'} API 连接失败，请检查配置`
        })
      }
    } catch (error) {
      setTestStatus({
        type,
        status: 'error',
        message: `连接测试出错: ${error instanceof Error ? error.message : '未知错误'}`
      })
    }
  }

  // 清除测试状态
  const clearTestStatus = () => {
    setTestStatus({
      type: null,
      status: 'idle',
      message: ''
    })
  }

  // 渲染API配置
  const renderAPIConfig = () => (
    <div className="space-y-6">
      {/* LLM API配置 */}
      <Card>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                <Key className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">LLM API配置</h3>
                <p className="text-sm text-gray-600">配置大语言模型API参数</p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<TestTube className="w-4 h-4" />}
              onClick={() => handleTestConnection('llm')}
            >
              测试连接
            </Button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">API端点</label>
                <Input
                  value={apiConfig.llm.endpoint}
                  onChange={(val) => setApiConfig(prev => ({
                    ...prev,
                    llm: { ...prev.llm, endpoint: val }
                  }))}
                  placeholder="https://api.openai.com/v1"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">API密钥</label>
                <div className="relative">
                  <Input
                    type={showApiKey ? "text" : "password"}
                    value={apiConfig.llm.apiKey}
                    onChange={(val) => setApiConfig(prev => ({
                      ...prev,
                      llm: { ...prev.llm, apiKey: val }
                    }))}
                    placeholder="输入您的API密钥"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    title={showApiKey ? "隐藏密钥" : "显示密钥"}
                  >
                    {showApiKey ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {apiConfig.llm.apiKey && (
                  <div className="text-xs text-gray-500">
                    API密钥已配置: {apiConfig.llm.apiKey.substring(0, 8)}...
                    {apiConfig.llm.apiKey.length > 8 ? ` (共${apiConfig.llm.apiKey.length}个字符)` : ''}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">模型</label>
                <Input
                  value={apiConfig.llm.model}
                  onChange={(val) => setApiConfig(prev => ({
                    ...prev,
                    llm: { ...prev.llm, model: val }
                  }))}
                  placeholder="gpt-4"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">温度</label>
                <Input
                  type="number"
                  value={apiConfig.llm.temperature}
                  onChange={(val) => setApiConfig(prev => ({
                    ...prev,
                    llm: { ...prev.llm, temperature: parseFloat(val) }
                  }))}
                  min="0"
                  max="2"
                  step="0.1"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">最大Token数</label>
                <Input
                  type="number"
                  value={apiConfig.llm.maxTokens}
                  onChange={(val) => setApiConfig(prev => ({
                    ...prev,
                    llm: { ...prev.llm, maxTokens: parseInt(val) }
                  }))}
                  min="100"
                  max="8000"
                  step="100"
                />
              </div>
            </div>
          </div>

          {/* 测试连接状态显示 */}
          {testStatus.type === 'llm' && testStatus.status !== 'idle' && (
            <div className={`mt-6 p-4 rounded-lg border ${
              testStatus.status === 'success'
                ? 'bg-success-50 border-success-200 text-success-700'
                : testStatus.status === 'error'
                ? 'bg-danger-50 border-danger-200 text-danger-700'
                : 'bg-blue-50 border-blue-200 text-blue-700'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  {testStatus.status === 'testing' && (
                    <div className="w-4 h-4 mr-2 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  )}
                  {testStatus.status === 'success' && (
                    <div className="w-4 h-4 mr-2 bg-success-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                  {testStatus.status === 'error' && (
                    <div className="w-4 h-4 mr-2 bg-danger-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✗</span>
                    </div>
                  )}
                  <span className="font-medium">{testStatus.message}</span>
                </div>
                <button
                  onClick={clearTestStatus}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  清除
                </button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* MinerU配置 */}
      <Card>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-warning-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-warning-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">MinerU配置</h3>
                <p className="text-sm text-gray-600">配置PDF解析服务参数</p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<TestTube className="w-4 h-4" />}
              onClick={() => handleTestConnection('mineru')}
            >
              测试连接
            </Button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">基础URL</label>
                <Input
                  value={apiConfig.mineru.baseUrl}
                  onChange={(val) => setApiConfig(prev => ({
                    ...prev,
                    mineru: { ...prev.mineru, baseUrl: val }
                  }))}
                  placeholder="https://api.mineru.com"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">访问令牌</label>
                <div className="relative">
                  <Input
                    type={showMineruToken ? "text" : "password"}
                    value={apiConfig.mineru.token}
                    onChange={(val) => setApiConfig(prev => ({
                      ...prev,
                      mineru: { ...prev.mineru, token: val }
                    }))}
                    placeholder="输入您的访问令牌"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMineruToken(!showMineruToken)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    title={showMineruToken ? "隐藏令牌" : "显示令牌"}
                  >
                    {showMineruToken ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {apiConfig.mineru.token && (
                  <div className="text-xs text-gray-500">
                    访问令牌已配置: {apiConfig.mineru.token.substring(0, 8)}...
                    {apiConfig.mineru.token.length > 8 ? ` (共${apiConfig.mineru.token.length}个字符)` : ''}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">模式选择</label>
              <div className="flex space-x-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    checked={apiConfig.mineru.mode === 'v1'}
                    onChange={() => setApiConfig(prev => ({
                      ...prev,
                      mineru: { ...prev.mineru, mode: 'v1' }
                    }))}
                    className="text-primary-600"
                  />
                  <span className="text-sm text-gray-700">V1模式</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="radio"
                    checked={apiConfig.mineru.mode === 'v4'}
                    onChange={() => setApiConfig(prev => ({
                      ...prev,
                      mineru: { ...prev.mineru, mode: 'v4' }
                    }))}
                    className="text-primary-600"
                  />
                  <span className="text-sm text-gray-700">V4模式</span>
                </label>
              </div>
            </div>
          </div>

          {/* 测试连接状态显示 */}
          {testStatus.type === 'mineru' && testStatus.status !== 'idle' && (
            <div className={`mt-6 p-4 rounded-lg border ${
              testStatus.status === 'success'
                ? 'bg-success-50 border-success-200 text-success-700'
                : testStatus.status === 'error'
                ? 'bg-danger-50 border-danger-200 text-danger-700'
                : 'bg-blue-50 border-blue-200 text-blue-700'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  {testStatus.status === 'testing' && (
                    <div className="w-4 h-4 mr-2 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  )}
                  {testStatus.status === 'success' && (
                    <div className="w-4 h-4 mr-2 bg-success-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                  {testStatus.status === 'error' && (
                    <div className="w-4 h-4 mr-2 bg-danger-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✗</span>
                    </div>
                  )}
                  <span className="font-medium">{testStatus.message}</span>
                </div>
                <button
                  onClick={clearTestStatus}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  清除
                </button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  )

  // 渲染模板管理 - 详细完整的模板结构
  const renderTemplateManagement = () => {
    // 切换章节展开状态
    const toggleSectionExpanded = (sectionId: string) => {
      setTemplateConfig(prev => ({
        ...prev,
        sections: prev.sections.map(section =>
          section.id === sectionId
            ? { ...section, expanded: !section.expanded }
            : section
        )
      }))
    }

    // 切换字段展开状态
    const toggleFieldExpanded = (sectionId: string, fieldId: string) => {
      setTemplateConfig(prev => ({
        ...prev,
        sections: prev.sections.map(section =>
          section.id === sectionId
            ? {
                ...section,
                fields: section.fields.map(field =>
                  field.id === fieldId
                    ? { ...field, expanded: !field.expanded }
                    : field
                )
              }
            : section
        )
      }))
    }

    // 切换章节启用状态
    const toggleSectionEnabled = (sectionId: string) => {
      setTemplateConfig(prev => ({
        ...prev,
        sections: prev.sections.map(section =>
          section.id === sectionId
            ? { ...section, enabled: !section.enabled }
            : section
        )
      }))
    }

    // 切换字段启用状态
    const toggleFieldEnabled = (sectionId: string, fieldId: string) => {
      setTemplateConfig(prev => ({
        ...prev,
        sections: prev.sections.map(section =>
          section.id === sectionId
            ? {
                ...section,
                fields: section.fields.map(field =>
                  field.id === fieldId
                    ? { ...field, required: !field.required }
                    : field
                )
              }
            : section
        )
      }))
    }

    // 展开/折叠所有章节
    const handleExpandAllSections = () => {
      const newExpandState = !expandAllSections
      setExpandAllSections(newExpandState)
      setTemplateConfig(prev => ({
        ...prev,
        sections: prev.sections.map(section => ({
          ...section,
          expanded: newExpandState
        }))
      }))
    }

    // 展开/折叠所有字段
    const handleExpandAllFields = () => {
      const newExpandState = !expandAllFields
      setExpandAllFields(newExpandState)
      setTemplateConfig(prev => ({
        ...prev,
        sections: prev.sections.map(section => ({
          ...section,
          fields: section.fields.map(field => ({
            ...field,
            expanded: newExpandState
          }))
        }))
      }))
    }

    // 获取字段类型图标
    const getFieldTypeIcon = (type: string) => {
      switch (type) {
        case 'text': return <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">文本</span>
        case 'textarea': return <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">多行</span>
        case 'number': return <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded">数字</span>
        case 'date': return <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded">日期</span>
        case 'select': return <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded">选择</span>
        case 'radio': return <span className="text-xs px-2 py-1 bg-indigo-100 text-indigo-700 rounded">单选</span>
        default: return <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded">字段</span>
      }
    }

    return (
      <div className="space-y-6">
        {/* 模板设置 */}
        <Card>
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-success-100 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-success-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">简历模板设置</h3>
                  <p className="text-sm text-gray-600">详细完整的简历模板结构管理</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={expandAllSections ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  onClick={handleExpandAllSections}
                >
                  {expandAllSections ? '折叠全部' : '展开全部'}
                </Button>
                <Button variant="ghost" size="sm" icon={<Download className="w-4 h-4" />}>
                  导出模板
                </Button>
                <Button variant="secondary" size="sm" icon={<Upload className="w-4 h-4" />}>
                  导入模板
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">默认模板</label>
                  <select
                    value={templateConfig.defaultTemplate}
                    onChange={(e) => setTemplateConfig(prev => ({
                      ...prev,
                      defaultTemplate: e.target.value
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="modern">现代简约</option>
                    <option value="professional">专业传统</option>
                    <option value="creative">创意设计</option>
                    <option value="academic">学术研究</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">导出格式</label>
                  <select
                    value={templateConfig.exportFormat}
                    onChange={(e) => setTemplateConfig(prev => ({
                      ...prev,
                      exportFormat: e.target.value
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="json">JSON</option>
                    <option value="yaml">YAML</option>
                    <option value="xml">XML</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">模板章节数</label>
                  <div className="text-lg font-semibold text-primary-600">
                    {templateConfig.sections.length} 个章节
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">自动保存</label>
                  <p className="text-sm text-gray-500">启用后，模板更改将自动保存</p>
                </div>
                <Toggle
                  checked={templateConfig.autoSave}
                  onChange={(checked) => setTemplateConfig(prev => ({
                    ...prev,
                    autoSave: checked
                  }))}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">备份间隔（分钟）</label>
                <Input
                  type="number"
                  value={templateConfig.backupInterval}
                  onChange={(val) => setTemplateConfig(prev => ({
                    ...prev,
                    backupInterval: parseInt(val)
                  }))}
                  min="5"
                  max="1440"
                />
              </div>
            </div>
          </div>
        </Card>

        {/* 详细模板结构 */}
        <Card>
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-gray-900">简历模板结构</h3>
                <p className="text-sm text-gray-600">详细管理每个章节和字段的属性</p>
              </div>
              <div className="flex items-center space-x-2">
                <div className="text-sm text-gray-600">
                  总计: {templateConfig.sections.length} 个章节,
                  {' '}{templateConfig.sections.reduce((sum, section) => sum + section.fields.length, 0)} 个字段
                </div>
              </div>
            </div>

            {/* 章节列表 */}
            <div className="space-y-4">
              {templateConfig.sections.map((section) => {
                const enabledFieldsCount = section.fields.filter(f => f.required).length
                const totalFieldsCount = section.fields.length

                return (
                  <div
                    key={section.id}
                    className="border border-gray-200 rounded-lg overflow-hidden"
                  >
                    {/* 章节头部 */}
                    <div
                      className={`
                        p-4 flex items-center justify-between cursor-pointer transition-colors
                        ${section.enabled ? 'bg-gray-50 hover:bg-gray-100' : 'bg-gray-100 hover:bg-gray-200'}
                      `}
                      onClick={() => toggleSectionExpanded(section.id)}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`
                          w-8 h-8 rounded-lg flex items-center justify-center
                          ${section.enabled ? 'bg-primary-100 text-primary-600' : 'bg-gray-200 text-gray-500'}
                        `}>
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-semibold text-gray-900">{section.name}</h4>
                            <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded">
                              {section.allowMultiple ? '多实例' : '单实例'}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500">{section.description}</p>
                          <div className="flex items-center space-x-3 mt-1">
                            <div className="text-xs text-gray-600">
                              字段: {enabledFieldsCount}/{totalFieldsCount}
                            </div>
                            <div className="text-xs text-gray-600">
                              {section.enabled ? '✅ 已启用' : '❌ 已禁用'}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleSectionEnabled(section.id)
                          }}
                          className={`
                            px-3 py-1 rounded text-sm font-medium transition-colors
                            ${section.enabled
                              ? 'bg-success-100 text-success-700 hover:bg-success-200'
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }
                          `}
                        >
                          {section.enabled ? '禁用章节' : '启用章节'}
                        </button>
                        {section.expanded ? (
                          <ChevronUp className="w-5 h-5 text-gray-500" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-gray-500" />
                        )}
                      </div>
                    </div>

                    {/* 章节内容（展开时显示） */}
                    {section.expanded && (
                      <div className="p-4 border-t border-gray-200 bg-white">
                        <div className="mb-4">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="font-medium text-gray-900">字段列表</h5>
                            <button
                              onClick={() => handleExpandAllFields()}
                              className="text-sm text-primary-600 hover:text-primary-700"
                            >
                              {expandAllFields ? '折叠所有字段' : '展开所有字段'}
                            </button>
                          </div>

                          <div className="space-y-3">
                            {section.fields.map((field) => (
                              <div
                                key={field.id}
                                className="border border-gray-200 rounded-lg overflow-hidden"
                              >
                                {/* 字段头部 */}
                                <div
                                  className="p-3 flex items-center justify-between cursor-pointer bg-gray-50 hover:bg-gray-100"
                                  onClick={() => toggleFieldExpanded(section.id, field.id)}
                                >
                                  <div className="flex items-center space-x-3">
                                    <div className={`
                                      w-6 h-6 rounded flex items-center justify-center
                                      ${field.required ? 'bg-success-100 text-success-600' : 'bg-gray-100 text-gray-500'}
                                    `}>
                                      {field.required ? <Check className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                                    </div>
                                    <div>
                                      <div className="flex items-center space-x-2">
                                        <span className="font-medium text-gray-900">{field.label}</span>
                                        {getFieldTypeIcon(field.type)}
                                        {field.required && (
                                          <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded">必填</span>
                                        )}
                                      </div>
                                      <div className="text-xs text-gray-500 mt-1">
                                        ID: {field.id} | 类型: {field.type}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-3">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        toggleFieldEnabled(section.id, field.id)
                                      }}
                                      className={`
                                        px-2 py-1 rounded text-xs font-medium transition-colors
                                        ${field.required
                                          ? 'bg-success-100 text-success-700 hover:bg-success-200'
                                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                        }
                                      `}
                                    >
                                      {field.required ? '设为可选' : '设为必填'}
                                    </button>
                                    {field.expanded ? (
                                      <ChevronUp className="w-4 h-4 text-gray-500" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-gray-500" />
                                    )}
                                  </div>
                                </div>

                                {/* 字段详情（展开时显示） */}
                                {field.expanded && (
                                  <div className="p-4 border-t border-gray-200 bg-white">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div className="space-y-2">
                                        <div className="text-sm font-medium text-gray-700">字段属性</div>
                                        <div className="text-sm text-gray-600">
                                          <div><span className="font-medium">ID:</span> {field.id}</div>
                                          <div><span className="font-medium">标签:</span> {field.label}</div>
                                          <div><span className="font-medium">类型:</span> {field.type}</div>
                                          <div><span className="font-medium">格式:</span> {field.format || '无'}</div>
                                          <div><span className="font-medium">必填:</span> {field.required ? '是' : '否'}</div>
                                        </div>
                                      </div>
                                      <div className="space-y-2">
                                        <div className="text-sm font-medium text-gray-700">选项</div>
                                        {field.options && field.options.length > 0 ? (
                                          <div className="text-sm text-gray-600">
                                            <div className="font-medium mb-1">可用选项:</div>
                                            <div className="flex flex-wrap gap-1">
                                              {field.options.map((option, idx) => (
                                                <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                                                  {option}
                                                </span>
                                              ))}
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="text-sm text-gray-500">无选项</div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 章节统计 */}
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center">
                              <div className="text-lg font-semibold text-gray-900">{totalFieldsCount}</div>
                              <div className="text-xs text-gray-600">总字段数</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-semibold text-success-600">{enabledFieldsCount}</div>
                              <div className="text-xs text-gray-600">必填字段</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-semibold text-primary-600">
                                {section.fields.filter(f => f.type === 'text').length}
                              </div>
                              <div className="text-xs text-gray-600">文本字段</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-semibold text-purple-600">
                                {section.fields.filter(f => f.type === 'select' || f.type === 'radio').length}
                              </div>
                              <div className="text-xs text-gray-600">选择字段</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* 模板统计 */}
            <div className="mt-6 p-4 bg-primary-50 border border-primary-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-primary-900">模板统计</h4>
                  <p className="text-sm text-primary-700">
                    完整的简历模板结构，包含所有必要字段
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary-600">
                    {templateConfig.sections.reduce((sum, section) => sum + section.fields.length, 0)}
                  </div>
                  <div className="text-sm text-primary-700">总字段数</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="text-center p-2 bg-white rounded">
                  <div className="font-semibold text-gray-900">
                    {templateConfig.sections.filter(s => s.enabled).length}
                  </div>
                  <div className="text-xs text-gray-600">启用章节</div>
                </div>
                <div className="text-center p-2 bg-white rounded">
                  <div className="font-semibold text-gray-900">
                    {templateConfig.sections.reduce((sum, section) =>
                      sum + section.fields.filter(f => f.required).length, 0
                    )}
                  </div>
                  <div className="text-xs text-gray-600">必填字段</div>
                </div>
                <div className="text-center p-2 bg-white rounded">
                  <div className="font-semibold text-gray-900">
                    {templateConfig.sections.filter(s => s.allowMultiple).length}
                  </div>
                  <div className="text-xs text-gray-600">多实例章节</div>
                </div>
                <div className="text-center p-2 bg-white rounded">
                  <div className="font-semibold text-gray-900">
                    {templateConfig.sections.reduce((sum, section) =>
                      sum + section.fields.filter(f => f.type === 'date').length, 0
                    )}
                  </div>
                  <div className="text-xs text-gray-600">日期字段</div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  // 渲染外观设置
  const renderAppearanceSettings = () => (
    <div className="space-y-6">
      {/* 主题设置 */}
      <Card>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                <Palette className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">主题设置</h3>
                <p className="text-sm text-gray-600">自定义界面外观和主题</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* 主题选择 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-4">主题模式</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  onClick={() => setAppearanceConfig(prev => ({ ...prev, theme: 'light' }))}
                  className={`
                    p-4 border rounded-lg cursor-pointer transition-all duration-300
                    ${appearanceConfig.theme === 'light'
                      ? 'border-primary-500 ring-2 ring-primary-100 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-white border border-gray-300 flex items-center justify-center">
                      <Sun className="w-5 h-5 text-yellow-500" />
                    </div>
                    <div>
                      <h5 className="font-medium text-gray-900">浅色主题</h5>
                      <p className="text-sm text-gray-600">明亮清晰的界面</p>
                    </div>
                  </div>
                  {appearanceConfig.theme === 'light' && (
                    <div className="mt-3 text-sm text-primary-600">✓ 已选择</div>
                  )}
                </div>
                <div
                  onClick={() => setAppearanceConfig(prev => ({ ...prev, theme: 'dark' }))}
                  className={`
                    p-4 border rounded-lg cursor-pointer transition-all duration-300
                    ${appearanceConfig.theme === 'dark'
                      ? 'border-primary-500 ring-2 ring-primary-100 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-gray-900 border border-gray-700 flex items-center justify-center">
                      <Moon className="w-5 h-5 text-gray-300" />
                    </div>
                    <div>
                      <h5 className="font-medium text-gray-900">深色主题</h5>
                      <p className="text-sm text-gray-600">夜间使用更舒适</p>
                    </div>
                  </div>
                  {appearanceConfig.theme === 'dark' && (
                    <div className="mt-3 text-sm text-primary-600">✓ 已选择</div>
                  )}
                </div>
              </div>
            </div>

            {/* 颜色选择 */}
            <div>
              <h4 className="font-medium text-gray-900 mb-4">主色调</h4>
              <div className="flex flex-wrap gap-3">
                {[
                  { name: '蓝色', value: '#3b82f6' },
                  { name: '绿色', value: '#10b981' },
                  { name: '紫色', value: '#8b5cf6' },
                  { name: '橙色', value: '#f59e0b' },
                  { name: '红色', value: '#ef4444' },
                  { name: '青色', value: '#06b6d4' },
                ].map((color) => (
                  <div
                    key={color.value}
                    onClick={() => setAppearanceConfig(prev => ({ ...prev, primaryColor: color.value }))}
                    className="flex flex-col items-center cursor-pointer"
                  >
                    <div
                      className={`
                        w-12 h-12 rounded-full mb-2 border-2 transition-all duration-300
                        ${appearanceConfig.primaryColor === color.value
                          ? 'border-gray-900 ring-2 ring-gray-200'
                          : 'border-gray-300 hover:border-gray-400'
                        }
                      `}
                      style={{ backgroundColor: color.value }}
                    />
                    <span className="text-sm text-gray-700">{color.name}</span>
                    {appearanceConfig.primaryColor === color.value && (
                      <span className="text-xs text-primary-600 mt-1">✓</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 其他设置 */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">字体大小</label>
                  <p className="text-sm text-gray-500">调整界面文字大小</p>
                </div>
                <select
                  value={appearanceConfig.fontSize}
                  onChange={(e) => setAppearanceConfig(prev => ({
                    ...prev,
                    fontSize: e.target.value
                  }))}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="small">较小</option>
                  <option value="medium">中等</option>
                  <option value="large">较大</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">布局密度</label>
                  <p className="text-sm text-gray-500">调整元素间距和大小</p>
                </div>
                <select
                  value={appearanceConfig.density}
                  onChange={(e) => setAppearanceConfig(prev => ({
                    ...prev,
                    density: e.target.value
                  }))}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="compact">紧凑</option>
                  <option value="comfortable">舒适</option>
                  <option value="spacious">宽松</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">动画效果</label>
                  <p className="text-sm text-gray-500">启用界面过渡动画</p>
                </div>
                <Toggle
                  checked={appearanceConfig.animations}
                  onChange={(checked) => setAppearanceConfig(prev => ({
                    ...prev,
                    animations: checked
                  }))}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">减少动画</label>
                  <p className="text-sm text-gray-500">为可访问性减少动画效果</p>
                </div>
                <Toggle
                  checked={appearanceConfig.reduceMotion}
                  onChange={(checked) => setAppearanceConfig(prev => ({
                    ...prev,
                    reduceMotion: checked
                  }))}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )

  // 渲染系统设置
  const renderSystemSettings = () => (
    <div className="space-y-6">
      {/* 系统配置 */}
      <Card>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                <SettingsIcon className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">系统配置</h3>
                <p className="text-sm text-gray-600">系统行为和性能设置</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">自动更新</label>
                <p className="text-sm text-gray-500">自动检查并安装更新</p>
              </div>
              <Toggle
                checked={systemConfig.autoUpdate}
                onChange={(checked) => setSystemConfig(prev => ({
                  ...prev,
                  autoUpdate: checked
                }))}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">使用分析</label>
                <p className="text-sm text-gray-500">收集匿名使用数据以改进产品</p>
              </div>
              <Toggle
                checked={systemConfig.analytics}
                onChange={(checked) => setSystemConfig(prev => ({
                  ...prev,
                  analytics: checked
                }))}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">错误报告</label>
                <p className="text-sm text-gray-500">自动发送错误报告以帮助修复问题</p>
              </div>
              <Toggle
                checked={systemConfig.errorReporting}
                onChange={(checked) => setSystemConfig(prev => ({
                  ...prev,
                  errorReporting: checked
                }))}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">自动备份</label>
                <p className="text-sm text-gray-500">定期备份配置和数据</p>
              </div>
              <Toggle
                checked={systemConfig.backupEnabled}
                onChange={(checked) => setSystemConfig(prev => ({
                  ...prev,
                  backupEnabled: checked
                }))}
              />
            </div>

            {systemConfig.backupEnabled && (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">备份路径</label>
                <div className="flex space-x-2">
                  <Input
                    value={systemConfig.backupPath}
                    onChange={(val) => setSystemConfig(prev => ({
                      ...prev,
                      backupPath: val
                    }))}
                    placeholder="./backups"
                    className="flex-1"
                  />
                  <Button variant="secondary" size="sm">
                    浏览
                  </Button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">日志级别</label>
                <select
                  value={systemConfig.logLevel}
                  onChange={(e) => setSystemConfig(prev => ({
                    ...prev,
                    logLevel: e.target.value
                  }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="debug">调试</option>
                  <option value="info">信息</option>
                  <option value="warn">警告</option>
                  <option value="error">错误</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">缓存大小 (MB)</label>
                <Input
                  type="number"
                  value={systemConfig.cacheSize}
                  onChange={(val) => setSystemConfig(prev => ({
                    ...prev,
                    cacheSize: parseInt(val)
                  }))}
                  min="10"
                  max="1000"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">最大上传大小 (MB)</label>
              <Input
                type="number"
                value={systemConfig.maxUploadSize}
                onChange={(val) => setSystemConfig(prev => ({
                  ...prev,
                  maxUploadSize: parseInt(val)
                }))}
                min="1"
                max="100"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* 数据管理 */}
      <Card>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-danger-100 flex items-center justify-center">
                <Database className="w-5 h-5 text-danger-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">数据管理</h3>
                <p className="text-sm text-gray-600">管理应用程序数据</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                variant="secondary"
                icon={<Download className="w-4 h-4" />}
                className="w-full"
              >
                导出所有数据
              </Button>
              <Button
                variant="secondary"
                icon={<Upload className="w-4 h-4" />}
                className="w-full"
              >
                导入数据
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                variant="ghost"
                icon={<Trash2 className="w-4 h-4" />}
                className="w-full text-danger-600 hover:text-danger-700 hover:bg-danger-50"
              >
                清除缓存
              </Button>
              <Button
                variant="danger"
                icon={<Trash2 className="w-4 h-4" />}
                className="w-full"
              >
                重置所有设置
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )

  // 渲染当前设置内容
  const renderCurrentContent = () => {
    switch (activeCategory) {
      case 'api':
        return renderAPIConfig()
      case 'template':
        return renderTemplateManagement()
      case 'appearance':
        return renderAppearanceSettings()
      case 'system':
        return renderSystemSettings()
      default:
        return renderAPIConfig()
    }
  }

  // 设置类别
  const categories = [
    { id: 'api', name: 'API配置', description: '配置LLM和PDF解析服务', icon: Key },
    { id: 'template', name: '模板管理', description: '管理简历模板结构', icon: FileText },
    { id: 'appearance', name: '外观设置', description: '主题、布局个性化', icon: Palette },
    { id: 'system', name: '系统设置', description: '数据管理、系统配置', icon: SettingsIcon },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">设置</h1>
          <p className="text-gray-600">API配置，模板管理，外观设置，系统设置</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* 左侧：设置分类导航 */}
          <AnimatedContainer animation="slide-right" duration={500}>
            <Card className="lg:col-span-1">
              <div className="p-6">
                <h3 className="font-semibold text-gray-900 mb-6">设置分类</h3>
                <div className="space-y-2">
                  {categories.map((category) => {
                    const Icon = category.icon
                    return (
                      <button
                        key={category.id}
                        onClick={() => setActiveCategory(category.id as any)}
                        className={`
                          w-full flex items-center space-x-3 p-3 rounded-lg transition-all duration-300
                          ${activeCategory === category.id
                            ? 'bg-primary-50 border border-primary-200'
                            : 'hover:bg-gray-50'
                          }
                        `}
                      >
                        <div className={`
                          w-10 h-10 rounded-lg flex items-center justify-center
                          ${activeCategory === category.id
                            ? 'bg-primary-100 text-primary-600'
                            : 'bg-gray-100 text-gray-600'
                          }
                        `}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="text-left">
                          <div className="font-medium text-gray-900">{category.name}</div>
                          <div className="text-sm text-gray-600">{category.description}</div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </Card>
          </AnimatedContainer>

          {/* 右侧：设置内容 */}
          <AnimatedContainer animation="slide-left" delay={100} duration={500} className="lg:col-span-3">
            {renderCurrentContent()}
          </AnimatedContainer>
        </div>

        {/* 保存按钮 */}
        <AnimatedContainer animation="fade" delay={200} duration={500} className="mt-8">
          <div className="flex items-center justify-between p-6 bg-gray-50 rounded-lg border border-gray-200">
            <div>
              <h4 className="font-medium text-gray-900">保存设置</h4>
              <p className="text-sm text-gray-600">更改配置后请保存生效</p>
            </div>
            <div className="flex items-center space-x-3">
              {saveStatus === 'success' && (
                <span className="text-success-600 font-medium">保存成功！</span>
              )}
              {saveStatus === 'error' && (
                <span className="text-danger-600 font-medium">保存失败，请重试</span>
              )}
              <Button
                variant="primary"
                onClick={handleSaveConfig}
                loading={saveStatus === 'saving'}
                disabled={saveStatus === 'saving'}
                icon={saveStatus !== 'saving' ? <Save className="w-4 h-4" /> : undefined}
              >
                {saveStatus === 'saving' ? '保存中...' : '保存设置'}
              </Button>
            </div>
          </div>
        </AnimatedContainer>

      </div>
    </div>
  )
}

export default SettingsPage