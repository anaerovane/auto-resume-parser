import React, { useState, useEffect } from 'react'
import { Brain, Eye, FileText, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'
import Button from '../../../components/ui/Button'
import Card from '../../../components/ui/Card'
import ProgressBar from '../../../components/ui/ProgressBar'
import AnimatedContainer from '../../../components/ui/AnimatedContainer'
import { apiClient } from '../../../services/apiClient'
import toast from 'react-hot-toast'

interface ParseStepProps {
  data?: any
  onComplete: (data: any) => void
  onBack: () => void
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  allData: Record<string, any>
}

const ParseStep: React.FC<ParseStepProps> = ({
  data,
  onComplete,
  onBack,
  isLoading,
  setIsLoading,
  allData,
}) => {
  const [parseProgress, setParseProgress] = useState(0)
  const [parseError, setParseError] = useState<string | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const [parseResult, setParseResult] = useState<any>(data?.result || null)
  const [activeTab, setActiveTab] = useState<'preview' | 'markdown' | 'structured'>('markdown')

  // 从 allData 或 data 获取真实的 markdown（现在从 convert 步骤获取）
  const markdownContent = data?.markdown || allData.convert?.markdown || allData.upload?.markdown || ''


  // 开始解析 - 使用真实的AI API
  const startParsing = async () => {
    setIsParsing(true)
    setIsLoading(true)
    setParseProgress(0)
    setParseError(null)

    try {
      // 检查是否有markdown内容
      if (!markdownContent || !markdownContent.trim()) {
        throw new Error('没有可解析的简历内容，请先上传并转换PDF文件')
      }

      // 更新进度：开始解析
      setParseProgress(10)

      // 1. 获取简历模板
      setParseProgress(20)
      console.log('正在获取简历模板...')
      const template = await apiClient.getTemplate()
      console.log('获取到模板:', template)

      // 2. 调用AI API解析简历
      setParseProgress(40)
      console.log('正在调用AI解析简历...')
      console.log('markdownContent长度:', markdownContent.length)
      console.log('markdownContent前500字符:', markdownContent.substring(0, 500))
      console.log('template结构:', {
        sectionsCount: template.sections?.length || 0,
        sections: template.sections?.map(s => ({ id: s.id, name: s.name, fieldsCount: s.fields?.length || 0 }))
      })
      const formatResponse = await apiClient.formatResume(markdownContent, template)
      console.log('AI解析响应:', formatResponse)

      // 注意：apiClient.request 已经处理了 success 检查并返回 data/formData
      // 所以 formatResponse 已经是解析后的数据，不需要再检查 .success
      if (!formatResponse) {
        throw new Error('AI解析失败：返回数据为空')
      }

      // 3. 构建解析结果
      setParseProgress(80)
      console.log('正在构建解析结果...')
      
      // formatResponse 已经是解析后的数据（formData）
      const structuredData = formatResponse as any
      
      const result = {
        markdown: markdownContent,
        structuredData: structuredData,
        parsedAt: new Date().toISOString(),
        confidence: structuredData?.confidence || null,
      }

      setParseProgress(100)
      setParseResult(result)
      console.log('解析结果:', result)

      // 完成解析步骤
      onComplete({
        result,
        markdown: markdownContent,
        parsedAt: result.parsedAt,
        confidence: result.confidence,
        structuredData: result.structuredData,
      })

      toast.success('AI解析完成！')

    } catch (error) {
      console.error('解析失败:', error)
      let errorMessage = error instanceof Error ? error.message : '解析失败'
      let detailedError = ''
      let solution = ''

      // 打印完整的错误信息以便调试
      console.log('完整错误信息:', errorMessage)

      // 尝试解析JSON错误响应
      if (errorMessage.includes('{') && errorMessage.includes('}')) {
        try {
          const errorStart = errorMessage.indexOf('{')
          const errorEnd = errorMessage.lastIndexOf('}') + 1
          const errorJson = errorMessage.substring(errorStart, errorEnd)
          console.log('提取的错误JSON:', errorJson)

          const parsedError = JSON.parse(errorJson)
          console.log('解析后的错误对象:', parsedError)

          if (parsedError.error?.code === 'SetLimitExceeded') {
            errorMessage = 'AI API调用限制已满'
            detailedError = `您的账户 [${parsedError.error?.code}] 已达到调用限制：${parsedError.error?.message}`
            solution = '请检查设置页面中的API配置，或访问模型激活页面调整或关闭"安全体验模式"。'
          }
        } catch (e) {
          console.error('解析错误JSON失败:', e)
        }
      }

      // 简化错误信息显示
      let displayError = ''
      if (errorMessage.includes('429') || errorMessage.includes('SetLimitExceeded')) {
        displayError = `解析失败: AI API调用限制已满。`
      } else if (errorMessage.includes('500')) {
        displayError = `解析失败: 服务器内部错误。`
      } else {
        displayError = `解析失败: ${errorMessage}`
      }

      setParseError(displayError)
      toast.error(displayError)

      if (detailedError) {
        toast.error(detailedError)
      }

      if (solution) {
        toast.error(solution)
      }
    } finally {
      setIsParsing(false)
      setIsLoading(false)
    }
  }

  // 重新解析
  const handleReparse = () => {
    setParseResult(null)
    startParsing()
  }

  // 自动开始解析（如果上一步有数据）
  useEffect(() => {
    if ((allData.convert || allData.upload) && !parseResult && !isParsing) {
      startParsing()
    }
  }, [allData.convert, allData.upload])

  // 渲染解析进度
  const renderParsingProgress = () => (
    <AnimatedContainer animation="fade" duration={300}>
      <Card className="border-l-4 border-l-warning-500">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-warning-100 flex items-center justify-center">
                <Brain className="w-5 h-5 text-warning-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">AI正在解析简历</h3>
                <p className="text-gray-600">正在使用AI模型分析简历内容...</p>
              </div>
            </div>
            <div className="text-2xl font-bold text-warning-600">
              {parseProgress}%
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-700">解析进度</span>
                <span className="font-medium text-gray-900">
                  {parseProgress < 25 && '加载PDF文件...'}
                  {parseProgress >= 25 && parseProgress < 45 && '提取文本内容...'}
                  {parseProgress >= 45 && parseProgress < 65 && '识别章节结构...'}
                  {parseProgress >= 65 && parseProgress < 80 && '分析个人信息...'}
                  {parseProgress >= 80 && parseProgress < 90 && '解析教育背景...'}
                  {parseProgress >= 90 && parseProgress < 95 && '提取工作经历...'}
                  {parseProgress >= 95 && parseProgress < 100 && '分析技能专长...'}
                  {parseProgress === 100 && '生成结构化数据...'}
                </span>
              </div>
              <ProgressBar
                value={parseProgress}
                variant="warning"
                animated={true}
                striped={true}
                size="lg"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">文本提取</div>
                <div className="text-lg font-bold text-gray-900">
                  {parseProgress >= 25 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">结构识别</div>
                <div className="text-lg font-bold text-gray-900">
                  {parseProgress >= 45 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">信息提取</div>
                <div className="text-lg font-bold text-gray-900">
                  {parseProgress >= 80 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">数据验证</div>
                <div className="text-lg font-bold text-gray-900">
                  {parseProgress >= 95 ? '✓' : '...'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </AnimatedContainer>
  )

  // 渲染解析结果
  const renderParseResult = () => (
    <AnimatedContainer animation="slide-up" duration={500}>
      <div className="space-y-6">
        {/* 结果概览 */}
        <Card>
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-success-100 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-success-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">解析完成</h3>
                  <p className="text-gray-600">AI已成功解析简历内容</p>
                </div>
              </div>
              <div className="text-2xl font-bold text-success-600">
                {parseResult?.confidence ? ((parseResult.confidence * 100).toFixed(0) + '%') : '未知'}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">文本提取</div>
                <div className="text-lg font-bold text-gray-900">✓</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">结构识别</div>
                <div className="text-lg font-bold text-gray-900">✓</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">信息提取</div>
                <div className="text-lg font-bold text-gray-900">✓</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">总体置信</div>
                <div className="text-lg font-bold text-success-600">
                  {parseResult?.confidence ? ((parseResult.confidence * 100).toFixed(0) + '%') : '未知'}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* 结果查看选项 */}
        <Card>
          <div className="p-6">
            <div className="border-b border-gray-200 mb-6">
              <nav className="flex space-x-4">
                {[
                  { id: 'preview', label: '预览', icon: <Eye className="w-4 h-4" /> },
                  { id: 'markdown', label: 'Markdown', icon: <FileText className="w-4 h-4" /> },
                  { id: 'structured', label: '结构化数据', icon: <Brain className="w-4 h-4" /> },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`
                      flex items-center space-x-2 px-4 py-2 border-b-2 font-medium text-sm
                      ${activeTab === tab.id
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                    `}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            {/* 预览内容 */}
            {activeTab === 'preview' && (
              <AnimatedContainer animation="fade" duration={300}>
                <div className="prose max-w-none">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">解析结果预览</h3>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="space-y-6">
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">个人信息</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="text-sm">
                            <span className="text-gray-500">姓名:</span>
                            <span className="ml-2 font-medium">
                              {parseResult?.structuredData?.sec_personal?.data?.field_name ||
                               '未填写'}
                            </span>
                          </div>
                          <div className="text-sm">
                            <span className="text-gray-500">电话:</span>
                            <span className="ml-2 font-medium">
                              {parseResult?.structuredData?.sec_personal?.data?.field_phone ||
                               '未填写'}
                            </span>
                          </div>
                          <div className="text-sm">
                            <span className="text-gray-500">邮箱:</span>
                            <span className="ml-2 font-medium">
                              {parseResult?.structuredData?.sec_personal?.data?.field_email ||
                               '未填写'}
                            </span>
                          </div>
                          <div className="text-sm">
                            <span className="text-gray-500">地址:</span>
                            <span className="ml-2 font-medium">
                              {parseResult?.structuredData?.sec_personal?.data?.field_address ||
                               parseResult?.structuredData?.sec_personal?.data?.field_location ||
                               '未填写'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">教育背景</h4>
                        <div className="space-y-3">
                          {parseResult?.structuredData?.sec_education?.data ? (
                            Array.isArray(parseResult.structuredData.sec_education.data) && parseResult.structuredData.sec_education.data.length > 0 ? (
                              parseResult.structuredData.sec_education.data.map((edu: any, index: number) => (
                                <div key={index} className="pl-4 border-l-2 border-primary-200">
                                  <div className="font-medium">{edu.field_school || '未填写'}</div>
                                  <div className="text-sm text-gray-600">{edu.field_degree || edu.field_major || '未填写'}</div>
                                  <div className="text-xs text-gray-500">
                                    {edu.field_start_date || ''}{edu.field_end_date ? ` - ${edu.field_end_date}` : ''}
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="text-gray-500 text-sm">暂无教育背景信息</div>
                            )
                          ) : (
                            <div className="text-gray-500 text-sm">暂无教育背景信息</div>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">工作经历</h4>
                        <div className="space-y-3">
                          {parseResult?.structuredData?.sec_internship?.data || parseResult?.structuredData?.sec_work?.data ? (
                            (() => {
                              const internshipData = parseResult?.structuredData?.sec_internship?.data || []
                              const workData = parseResult?.structuredData?.sec_work?.data || []
                              const allWork = [...(Array.isArray(internshipData) ? internshipData : []), ...(Array.isArray(workData) ? workData : [])]

                              return allWork.length > 0 ? (
                                allWork.map((work: any, index: number) => (
                                  <div key={index} className="pl-4 border-l-2 border-success-200">
                                    <div className="font-medium">{work.field_company || '未填写'}</div>
                                    <div className="text-sm text-gray-600">{work.field_position || '未填写'}</div>
                                    <div className="text-xs text-gray-500">
                                      {work.field_start_date || ''}{work.field_end_date ? ` - ${work.field_end_date}` : ''}
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="text-gray-500 text-sm">暂无工作经历信息</div>
                              )
                            })()
                          ) : (
                            <div className="text-gray-500 text-sm">暂无工作经历信息</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </AnimatedContainer>
            )}

            {/* Markdown内容 */}
            {activeTab === 'markdown' && (
              <AnimatedContainer animation="fade" duration={300}>
                <div className="prose max-w-none">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Markdown格式</h3>
                  <div className="bg-gray-900 text-gray-100 rounded-lg p-4 font-mono text-sm overflow-auto max-h-96">
                    <pre>{parseResult?.markdown || markdownContent}</pre>
                  </div>
                </div>
              </AnimatedContainer>
            )}

            {/* 结构化数据 */}
            {activeTab === 'structured' && (
              <AnimatedContainer animation="fade" duration={300}>
                <div className="prose max-w-none">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">结构化数据</h3>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 overflow-auto">
                    <pre className="text-sm">
                      {parseResult?.structuredData ? JSON.stringify(parseResult.structuredData, null, 2) : '暂无结构化数据'}
                    </pre>
                  </div>
                </div>
              </AnimatedContainer>
            )}
          </div>
        </Card>
      </div>
    </AnimatedContainer>
  )

  return (
    <div className="space-y-6">
      {/* 解析状态 */}
      {isParsing && renderParsingProgress()}

      {/* 解析结果 */}
      {parseResult && !isParsing && renderParseResult()}

      {/* 错误提示 */}
      {parseError && (
        <AnimatedContainer animation="shake" duration={500}>
          <div className="p-4 bg-danger-50 border border-danger-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-danger-500 mr-2" />
              <span className="text-danger-700 font-medium">解析错误</span>
            </div>
            <div className="mt-1 text-sm text-danger-600 whitespace-pre-wrap">{parseError}</div>
          </div>
        </AnimatedContainer>
      )}

      {/* 操作按钮 */}
      <AnimatedContainer animation="slide-up" delay={200} duration={500}>
        <div className="flex items-center justify-between pt-6 border-t border-gray-200">
          <div>
            {!isParsing && !parseResult && (
              <p className="text-sm text-gray-600">
                请开始解析以提取简历信息
              </p>
            )}
            {parseResult && (
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-success-500" />
                <span className="text-sm text-gray-600">
                  解析完成，置信度 {parseResult.confidence ? ((parseResult.confidence * 100).toFixed(0) + '%') : '未知'}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={onBack}
              disabled={isParsing || isLoading}
            >
              上一步
            </Button>
            {parseResult && (
              <Button
                variant="secondary"
                onClick={handleReparse}
                disabled={isParsing || isLoading}
                icon={<RefreshCw className="w-4 h-4" />}
              >
                重新解析
              </Button>
            )}
            <Button
              variant="primary"
              onClick={() => parseResult && onComplete({
                result: parseResult,
                markdown: parseResult.markdown || markdownContent,
                parsedAt: new Date().toISOString(),
                confidence: parseResult.confidence,
              })}
              loading={isParsing}
              disabled={isParsing || !parseResult || isLoading}
              icon={parseResult ? <CheckCircle className="w-4 h-4" /> : <Brain className="w-4 h-4" />}
            >
              {isParsing ? '解析中...' : parseResult ? '确认并继续' : '开始解析'}
            </Button>
          </div>
        </div>
      </AnimatedContainer>

    </div>
  )
}

export default ParseStep