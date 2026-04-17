import React, { useState } from 'react'
import { Bot } from 'lucide-react'
import Header from '../../components/layout/Header'
import SidebarProgress from '../../components/layout/SidebarProgress'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import AnimatedContainer from '../../components/ui/AnimatedContainer'
import resumeTemplate from '../../assets/prompts/resume_template.json'
import toast from 'react-hot-toast'
import { apiClient } from '../../services/apiClient'


const ResumeAIPage: React.FC = () => {
  // 状态管理 - 与原版AI逻辑一致
  const [isChatStarted, setIsChatStarted] = useState(false)
  const [aiFormData, setAiFormData] = useState<any>(null)
  const [aiMessages, setAiMessages] = useState<Array<{id: number, role: 'assistant' | 'user', content: string, timestamp: Date}>>([])
  const [inputMessage, setInputMessage] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0)
  const [isCompleted, setIsCompleted] = useState(false)

  // AI会话状态
  const [aiSessionId, setAiSessionId] = useState<string | null>(null)

  // 润色功能状态
  const [polishingField, setPolishingField] = useState<{
    sectionId: string;
    fieldId: string;
    index?: number;
  } | null>(null)
  const [polishResult, setPolishResult] = useState<{
    sectionId: string;
    fieldId: string;
    index?: number;
    result: string;
    type: 'success' | 'error' | 'info';
  } | null>(null)

  // 步骤定义
  const steps = resumeTemplate.sections
    .filter(s => s.enabled)
    .map(section => ({
      id: section.id,
      title: section.name,
      description: section.description
    }))

  // 开始AI对话 - 使用真实的API
  const handleStartChat = async () => {
    try {
      setIsChatStarted(true)
      setIsSending(true)

      // 调用API启动AI会话
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'start',
          template: resumeTemplate
        })
      })

      if (!response.ok) {
        throw new Error(`启动AI会话失败: ${response.status}`)
      }

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || '启动AI会话失败')
      }

      // 设置会话ID和初始数据
      setAiSessionId(data.sessionId)
      setAiFormData(data.updatedFormData || {})

      // 设置AI消息
      const firstMessage = {
        id: 1,
        role: 'assistant' as const,
        content: data.reply || '你好！我是 AI 简历助手，接下来我会通过对话帮你生成一份专业的简历。',
        timestamp: new Date()
      }

      setAiMessages([firstMessage])
      setIsSending(false)

      // 更新当前章节名称
      if (data.currentSectionName) {
        // 找到章节索引
        const enabledSections = resumeTemplate.sections.filter(s => s.enabled)
        const sectionIndex = enabledSections.findIndex(s => s.name === data.currentSectionName)
        if (sectionIndex >= 0) {
          setCurrentSectionIndex(sectionIndex)
        }
      }

    } catch (error) {
      console.error('启动AI对话失败:', error)
      toast.error(`启动AI对话失败: ${error instanceof Error ? error.message : '未知错误'}`)
      setIsChatStarted(false)
      setIsSending(false)
    }
  }

  // 发送消息 - 使用真实的AI API
  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isSending || isCompleted || !aiSessionId) return

    // 添加用户消息到UI
    const newUserMessage = {
      id: aiMessages.length + 1,
      role: 'user' as const,
      content: inputMessage,
      timestamp: new Date(),
    }

    setAiMessages(prev => [...prev, newUserMessage])
    setInputMessage('')
    setIsSending(true)

    try {
      // 调用AI聊天API
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'chat',
          sessionId: aiSessionId,
          message: inputMessage,
          template: resumeTemplate
        })
      })

      if (!response.ok) {
        throw new Error(`AI对话失败: ${response.status}`)
      }

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'AI对话失败')
      }

      // 更新表单数据
      if (data.updatedFormData) {
        setAiFormData(data.updatedFormData)
      }

      // 添加AI回复到消息列表
      const aiMessage = {
        id: aiMessages.length + 2,
        role: 'assistant' as const,
        content: data.reply || '我没有收到回复。',
        timestamp: new Date()
      }

      setAiMessages(prev => [...prev, aiMessage])

      // 检查是否完成
      if (data.completed) {
        setIsCompleted(true)
      }

      // 更新当前章节
      if (data.currentSectionName) {
        const enabledSections = resumeTemplate.sections.filter(s => s.enabled)
        const sectionIndex = enabledSections.findIndex(s => s.name === data.currentSectionName)
        if (sectionIndex >= 0) {
          setCurrentSectionIndex(sectionIndex)
        }
      }

      setIsSending(false)

    } catch (error) {
      console.error('发送消息失败:', error)
      toast.error(`发送消息失败: ${error instanceof Error ? error.message : '未知错误'}`)

      // 添加错误消息
      const errorMessage = {
        id: aiMessages.length + 2,
        role: 'assistant' as const,
        content: '抱歉，AI服务暂时不可用。请稍后重试。',
        timestamp: new Date()
      }
      setAiMessages(prev => [...prev, errorMessage])
      setIsSending(false)
    }
  }

  // 处理表单字段变更
  const handleFieldChange = (sectionId: string, fieldId: string, value: any, index?: number) => {
    if (!aiFormData) return

    const newFormData = { ...aiFormData }
    const sectionData = newFormData[sectionId]

    if (!sectionData) return

    if (sectionData.allowMultiple && index !== undefined) {
      // 多项目部分
      if (Array.isArray(sectionData.data) && sectionData.data[index]) {
        const updatedData = [...sectionData.data]
        updatedData[index] = { ...updatedData[index], [fieldId]: value }
        newFormData[sectionId] = { ...sectionData, data: updatedData }
      }
    } else {
      // 单项目部分
      if (sectionData.data && typeof sectionData.data === 'object') {
        const updatedData = { ...sectionData.data, [fieldId]: value }
        newFormData[sectionId] = { ...sectionData, data: updatedData }
      }
    }

    setAiFormData(newFormData)
    // 清除润色结果
    if (polishResult?.sectionId === sectionId &&
        polishResult?.fieldId === fieldId &&
        polishResult?.index === index) {
      setPolishResult(null)
    }
  }

  // 处理文本润色
  const handlePolishText = async (sectionId: string, fieldId: string, index?: number) => {
    console.log('开始润色:', { sectionId, fieldId, index, aiFormData })

    if (!aiFormData) {
      console.error('aiFormData为空')
      toast.error('表单数据未初始化')
      return
    }

    const sectionData = aiFormData[sectionId]
    if (!sectionData) {
      console.error(`Section ${sectionId} not found in form data`, aiFormData)
      toast.error(`找不到部分: ${sectionId}`)
      return
    }

    console.log('Section数据:', sectionData)

    let text = ''
    try {
      if (sectionData.allowMultiple && index !== undefined) {
        // 多项目部分
        if (Array.isArray(sectionData.data)) {
          if (sectionData.data[index]) {
            text = sectionData.data[index][fieldId] || ''
            console.log('多项目文本:', { index, fieldId, text })
          } else {
            console.error(`多项目索引 ${index} 不存在`, sectionData.data)
          }
        } else {
          console.error('多项目部分的data不是数组:', sectionData.data)
        }
      } else {
        // 单项目部分
        if (sectionData.data && typeof sectionData.data === 'object') {
          text = sectionData.data[fieldId] || ''
          console.log('单项目文本:', { fieldId, text })
        } else {
          console.error('单项目部分的data不是对象:', sectionData.data)
        }
      }
    } catch (error) {
      console.error('提取文本失败:', error)
      toast.error('提取文本内容失败')
      return
    }

    if (!text.trim()) {
      toast.error('请先填写内容再润色')
      return
    }

    try {
      setPolishingField({ sectionId, fieldId, index })
      setPolishResult(null)

      console.log('开始调用API润色文本，长度:', text ? text.length : 0)

      // 确保text是字符串
      if (typeof text !== 'string') {
        console.error('文本不是字符串:', text)
        throw new Error('文本格式错误')
      }

      // 调用API润色文本
      const polishedText = await apiClient.polishText(text, 'resume')

      if (!polishedText) {
        throw new Error('API返回空响应')
      }

      console.log('润色完成，新文本长度:', polishedText.length)

      // 更新表单数据 - 确保深层拷贝
      const newFormData = { ...aiFormData }
      console.log('原始formData:', aiFormData)

      // 处理多项目部分
      if (sectionData.allowMultiple && index !== undefined) {
        // 确保data是数组
        if (!Array.isArray(sectionData.data)) {
          console.error('多项目部分的data不是数组:', sectionData.data)
          throw new Error('数据格式错误: 多项目部分的data应为数组')
        }

        // 创建深拷贝
        const updatedData = [...sectionData.data]
        if (updatedData[index]) {
          updatedData[index] = { ...updatedData[index], [fieldId]: polishedText }
          newFormData[sectionId] = {
            ...sectionData,
            data: updatedData
          }
          console.log('更新多项目数据:', { index, fieldId, newValue: polishedText ? polishedText.substring(0, 50) : '(empty)' })
        } else {
          console.error(`索引 ${index} 超出范围，数组长度: ${updatedData.length}`)
          throw new Error(`索引 ${index} 超出范围`)
        }
      } else {
        // 单项目部分
        if (sectionData.data && typeof sectionData.data === 'object') {
          newFormData[sectionId] = {
            ...sectionData,
            data: {
              ...sectionData.data,
              [fieldId]: polishedText
            }
          }
          console.log('更新单项目数据:', { fieldId, newValue: polishedText ? polishedText.substring(0, 50) : '(empty)' })
        }
      }

      console.log('更新后的表单数据:', newFormData)
      setAiFormData(newFormData)

      setPolishResult({
        sectionId,
        fieldId,
        index,
        result: '✅ 润色完成',
        type: 'success'
      })

      toast.success('文本润色完成')
    } catch (error) {
      console.error('润色失败:', error)
      setPolishResult({
        sectionId,
        fieldId,
        index,
        result: '❌ 润色失败',
        type: 'error'
      })
      toast.error(`润色失败: ${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setPolishingField(null)
    }
  }

  // 渲染字段输入控件
  const renderFieldInput = (
    field: any,
    value: any,
    onChange: (value: any) => void,
    sectionId?: string,
    index?: number
  ) => {
    try {
      const fieldId = field.id
      const fieldType = field.type || 'text'
      const placeholder = field.placeholder || field.format || ''
      const isDescription = fieldType === 'textarea' || fieldId.toLowerCase().includes('description')

      switch (fieldType) {
      case 'textarea':
        return (
          <div className="w-full">
            <textarea
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary500 text-sm resize-none"
              rows={3}
            />
            {isDescription && (
              <div className="mt-2 flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    if (sectionId) {
                      handlePolishText(sectionId, fieldId, index)
                    }
                  }}
                  disabled={!value || value.trim() === ''}
                  className="px-3 py-1 text-xs font-medium rounded-md bg-warning-100 text-warning-800 hover:bg-warning-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {polishingField?.fieldId === fieldId &&
                   polishingField?.sectionId === sectionId &&
                   polishingField?.index === index ? (
                    <span className="flex items-center">
                      <span className="animate-spin h-3 w-3 mr-1 border-2 border-warning-800 border-t-transparent rounded-full"></span>
                      润色中
                    </span>
                  ) : '✨ 润色'}
                </button>
                {polishResult?.sectionId === sectionId &&
                 polishResult?.fieldId === fieldId &&
                 polishResult?.index === index && (
                  <span className={`text-xs italic ${
                    polishResult.type === 'success' ? 'text-green-600' :
                    polishResult.type === 'error' ? 'text-red-600' :
                    'text-gray-600'
                  }`}>
                    {polishResult.result}
                  </span>
                )}
                <span className="text-gray-600 text-xs italic">
                  点击润色按钮让AI优化描述
                </span>
              </div>
            )}
          </div>
        )

      case 'date':
        // 处理日期格式：YYYY-MM 转换为 YYYY-MM-DD
        let dateValue = value || ''
        if (dateValue && dateValue.length === 7 && /^\d{4}-\d{2}$/.test(dateValue)) {
          dateValue += '-01'
        }
        return (
          <input
            type="date"
            value={dateValue}
            onChange={(e) => {
              const newValue = e.target.value
              // 转换回 YYYY-MM 格式
              const formattedValue = newValue ? newValue.substring(0, 7) : ''
              onChange(formattedValue)
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          />
        )

      case 'number':
        return (
          <input
            type="number"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          />
        )

      case 'select':
        return (
          <select
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          >
            <option value="">请选择</option>
            {(field.options || []).map((option: string, i: number) => (
              <option key={i} value={option}>
                {option}
              </option>
            ))}
          </select>
        )

      case 'radio':
        return (
          <div className="space-y-1">
            {(field.options || []).map((option: string, i: number) => (
              <label key={i} className="flex items-center space-x-2">
                <input
                  type="radio"
                  name={fieldId}
                  value={option}
                  checked={value === option}
                  onChange={(e) => onChange(e.target.value)}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">{option}</span>
              </label>
            ))}
          </div>
        )

      case 'checkbox':
        const selectedValues = (value || '').split(',').map((v: string) => v.trim()).filter((v: string) => v)
        return (
          <div className="space-y-1">
            {(field.options || []).map((option: string, i: number) => (
              <label key={i} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  value={option}
                  checked={selectedValues.includes(option)}
                  onChange={(e) => {
                    const newSelected = e.target.checked
                      ? [...selectedValues, option]
                      : selectedValues.filter((v: string) => v !== option)
                    onChange(newSelected.join(', '))
                  }}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">{option}</span>
              </label>
            ))}
          </div>
        )

      default:
        return (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
          />
        )
    }
    } catch (error) {
      console.error('渲染字段输入控件失败:', error)
      return (
        <div className="p-2 border border-red-300 bg-red-50 rounded text-red-700 text-sm">
          渲染字段时出错: {error instanceof Error ? error.message : '未知错误'}
        </div>
      )
    }
  }

  // 渲染调查表表单
  const renderSurveyForm = () => {
    if (!aiFormData) {
      return (
        <div className="text-center py-10">
          <div className="text-4xl mb-4">📋</div>
          <p className="text-gray-600">请先开始AI对话以生成简历信息</p>
        </div>
      )
    }

    return (
      <div className="space-y-8">
        {resumeTemplate.sections
          .filter(section => section.enabled)
          .map(section => {
            const sectionData = aiFormData[section.id]
            if (!sectionData) return null

            return (
              <div key={section.id} className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                  <h3 className="font-semibold text-gray-900 text-lg flex items-center">
                    <span className="mr-2">📋</span>
                    {section.name}
                  </h3>
                  {section.description && (
                    <p className="text-gray-600 text-sm mt-1">{section.description}</p>
                  )}
                </div>

                <div className="p-6">
                  {section.allowMultiple ? (
                    // 多项目部分（如教育背景、工作经历）
                    <div className="space-y-6">
                      {Array.isArray(sectionData.data) && sectionData.data.length > 0 ? (
                        sectionData.data.map((item: any, index: number) => (
                          <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                            <div className="flex items-center justify-between mb-4">
                              <h4 className="font-medium text-gray-900">
                                {section.name} #{index + 1}
                              </h4>
                              <button
                                onClick={() => {
                                  // 删除该项目
                                  const newFormData = { ...aiFormData }
                                  const sectionData = newFormData[section.id]
                                  if (sectionData && Array.isArray(sectionData.data)) {
                                    const updatedData = [...sectionData.data]
                                    updatedData.splice(index, 1)
                                    newFormData[section.id] = { ...sectionData, data: updatedData }
                                    setAiFormData(newFormData)
                                  }
                                }}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                删除
                              </button>
                            </div>

                            <div className="space-y-4">
                              {section.fields.map(field => {
                                const isDescription = field.type === 'textarea' || field.id.toLowerCase().includes('description')
                                return (
                                  <div key={field.id} className={`${isDescription ? 'col-span-full' : ''}`}>
                                    <div className="space-y-2">
                                      <label className="block text-sm font-medium text-gray-700">
                                        {field.label}
                                        {field.required && <span className="text-red-500 ml-1">*</span>}
                                      </label>
                                      {renderFieldInput(
                                        field,
                                        item[field.id] || '',
                                        (value) => handleFieldChange(section.id, field.id, value, index),
                                        section.id,
                                        index
                                      )}
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-gray-500">
                          <p>暂无{section.name}信息</p>
                          <button
                            onClick={() => {
                              // 添加新项目
                              const newFormData = { ...aiFormData }
                              const sectionData = newFormData[section.id]
                              if (sectionData) {
                                const newItem: any = {}
                                section.fields.forEach(field => {
                                  newItem[field.id] = ''
                                })
                                const updatedData = [...(sectionData.data || []), newItem]
                                newFormData[section.id] = { ...sectionData, data: updatedData }
                                setAiFormData(newFormData)
                              }
                            }}
                            className="mt-2 text-primary-600 hover:text-primary-800 text-sm"
                          >
                            + 添加{section.name}
                          </button>
                        </div>
                      )}

                      <button
                        onClick={() => {
                          // 添加新项目
                          const newFormData = { ...aiFormData }
                          const sectionData = newFormData[section.id]
                          if (sectionData) {
                            const newItem: any = {}
                            section.fields.forEach(field => {
                              newItem[field.id] = ''
                            })
                            const updatedData = [...(sectionData.data || []), newItem]
                            newFormData[section.id] = { ...sectionData, data: updatedData }
                            setAiFormData(newFormData)
                          }
                        }}
                        className="w-full py-2 border border-dashed border-gray-300 rounded-lg text-gray-600 hover:text-gray-800 hover:border-gray-400 flex items-center justify-center"
                      >
                        <span>+ 添加{section.name}</span>
                      </button>
                    </div>
                  ) : (
                    // 单项目部分（如个人信息）
                    <div className="space-y-6">
                      {section.fields.map(field => {
                        const isDescription = field.type === 'textarea' || field.id.toLowerCase().includes('description')
                        return (
                          <div key={field.id} className={`${isDescription ? 'col-span-full' : ''}`}>
                            <div className="space-y-2">
                              <label className="block text-sm font-medium text-gray-700">
                                {field.label}
                                {field.required && <span className="text-red-500 ml-1">*</span>}
                              </label>
                              {renderFieldInput(
                                field,
                                sectionData.data && sectionData.data[field.id] ? sectionData.data[field.id] : '',
                                (value) => handleFieldChange(section.id, field.id, value),
                                section.id
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
      </div>
    )
  }

  // 渲染简历表单 - 像原版HTML应用一样的调查表
  const renderResumeForm = () => {
    return (
      <Card className="h-full">
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-gray-900">📋 简历表单</h3>
            {isCompleted && (
              <Button variant="primary" size="sm">
                导出简历
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {aiFormData ? (
              // 直接显示调查表表单，没有预览/编辑切换
              <div className="space-y-4">
                {renderSurveyForm()}
              </div>
            ) : (
              <div className="text-center py-10">
                <div className="text-4xl mb-4">📋</div>
                <p className="text-gray-600">请先开始AI对话，AI将通过对话引导您完善简历信息</p>
              </div>
            )}
          </div>

          {isCompleted && (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-700 text-sm">✅ 简历信息已收集完整，可以导出使用了。</p>
            </div>
          )}
        </div>
      </Card>
    )
  }

  // 渲染对话界面
  const renderChatInterface = () => (
    <Card className="h-full">
      <div className="p-4 h-full flex flex-col">
        {!isChatStarted ? (
          <AnimatedContainer animation="fade" duration={500}>
            <div className="flex flex-col items-center justify-center h-full">
              <AnimatedContainer animation="scale" duration={600}>
                <div className="mb-4">
                  <Bot className="w-12 h-12 text-gray-600" />
                </div>
              </AnimatedContainer>
              <AnimatedContainer animation="slide-up" delay={100} duration={500}>
                <div className="text-center mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">AI 简历助手</h3>
                  <p className="text-gray-600 text-sm">
                    点击开始，AI将通过对话引导您完善简历
                  </p>
                </div>
              </AnimatedContainer>
              <AnimatedContainer animation="slide-up" delay={200} duration={500}>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleStartChat}
                  className="w-full"
                >
                  开始生成简历
                </Button>
              </AnimatedContainer>
            </div>
          </AnimatedContainer>
        ) : (
          <>
            <div className="mb-4">
              <div className="flex items-center space-x-2">
                <Bot className="w-5 h-5 text-primary-600" />
                <span className="font-medium text-gray-900">AI简历助手</span>
                {isCompleted && (
                  <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">已完成</span>
                )}
              </div>
            </div>

            {/* 消息列表 */}
            <div className="flex-1 overflow-y-auto space-y-3 mb-4">
              {aiMessages.map((message, index) => (
                <AnimatedContainer
                  key={message.id}
                  animation={message.role === 'user' ? 'slide-left' : 'slide-right'}
                  duration={300}
                  delay={index === aiMessages.length - 1 ? 0 : undefined}
                >
                  <div
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg p-3 ${
                        message.role === 'user'
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <div className="text-xs opacity-70 mb-1">
                        {message.role === 'assistant' ? 'AI助手' : '您'}
                      </div>
                      <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                    </div>
                  </div>
                </AnimatedContainer>
              ))}
            </div>

            {/* 输入区域 */}
            <AnimatedContainer animation="slide-up" duration={400}>
              <div className="border-t border-gray-200 pt-3">
                <div className="flex space-x-2">
                  <Input
                    value={inputMessage}
                    onChange={setInputMessage}
                    placeholder={isCompleted ? "对话已完成" : "输入回答..."}
                    onEnter={() => handleSendMessage()}
                    className="flex-1"
                    disabled={isSending || isCompleted}
                  />
                  <Button
                    variant="primary"
                    onClick={handleSendMessage}
                    disabled={!inputMessage.trim() || isSending || isCompleted}
                    loading={isSending}
                  >
                    发送
                  </Button>
                </div>
              </div>
            </AnimatedContainer>
          </>
        )}
      </div>
    </Card>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* 左侧：侧边进度栏 */}
          <div className="lg:col-span-1">
            <AnimatedContainer animation="slide-right" duration={500}>
              <SidebarProgress
                steps={steps.map((step, index) => ({
                  id: step.id,
                  title: step.title,
                  description: step.description,
                  status: index < currentSectionIndex ? 'completed' :
                         index === currentSectionIndex ? 'active' : 'pending'
                }))}
                currentStepIndex={currentSectionIndex}
                title="AI简历生成进度"
              />
            </AnimatedContainer>

            {/* 进度统计 */}
            <AnimatedContainer animation="fade" delay={200} duration={500} className="mt-6">
              <Card className="bg-white">
                <div className="p-4">
                  <h4 className="font-medium text-gray-900 mb-3">填写进度</h4>
                  <div className="space-y-2">
                    {steps.map((step, index) => {
                      const isCurrent = index === currentSectionIndex
                      const isCompleted = index < currentSectionIndex
                      return (
                        <div key={step.id} className="flex items-center justify-between">
                          <span className={`text-sm ${isCurrent ? 'font-medium text-primary-600' : isCompleted ? 'text-gray-600' : 'text-gray-400'}`}>
                            {step.title}
                          </span>
                          <span className={`text-xs ${isCompleted ? 'text-green-600' : isCurrent ? 'text-primary-600' : 'text-gray-400'}`}>
                            {isCompleted ? '✓ 已完成' : isCurrent ? '● 进行中' : '○ 待开始'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </Card>
            </AnimatedContainer>
          </div>

          {/* 右侧：主要内容区 */}
          <div className="lg:col-span-3">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">AI生成简历</h1>
              <p className="text-gray-600">对话式引导，逐步完善专业简历</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <AnimatedContainer animation="slide-right" duration={500}>
                {renderChatInterface()}
              </AnimatedContainer>

              <AnimatedContainer animation="slide-left" delay={100} duration={500}>
                {renderResumeForm()}
              </AnimatedContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResumeAIPage