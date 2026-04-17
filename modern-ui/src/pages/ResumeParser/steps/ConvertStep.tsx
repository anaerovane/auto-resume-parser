import React, { useState, useEffect } from 'react'
import { FileText, CheckCircle, AlertCircle, Image, Eye, Code } from 'lucide-react'
import Button from '../../../components/ui/Button'
import Card from '../../../components/ui/Card'
import AnimatedContainer from '../../../components/ui/AnimatedContainer'
import { useResumeStore } from '../../../stores/resumeStore'
import toast from 'react-hot-toast'

interface ConvertStepProps {
  data?: any
  onComplete: (data: any) => void
  onBack: () => void
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  allData: Record<string, any>
}

const ConvertStep: React.FC<ConvertStepProps> = ({
  data,
  onComplete,
  onBack,
  isLoading,
  setIsLoading,
  allData,
}) => {
  const [convertProgress, setConvertProgress] = useState(0)
  const [convertError, setConvertError] = useState<string | null>(null)
  const [isConverting, setIsConverting] = useState(false)
  const [convertResult, setConvertResult] = useState<any>(data?.result || null)
  const [activeTab, setActiveTab] = useState<'markdown' | 'images' | 'raw'>('markdown')

  // 从 store 和上传步骤获取数据
  const { setParsedContent } = useResumeStore()
  const uploadData = allData.upload
  const taskId = uploadData?.taskId || data?.taskId
  const batchId = uploadData?.batchId || data?.batchId
  const useV4 = uploadData?.useV4 || data?.useV4

  // 如果有现成的 markdown 数据，直接显示
  useEffect(() => {
    if (data?.markdown) {
      setConvertResult({
        markdown: data.markdown,
        images: data.images || [],
        mode: data.mode || 'v1',
      })
    }
  }, [data])

  // 开始转换
  const startConvert = async () => {
    if (!taskId && !batchId) {
      setConvertError('缺少任务ID，请返回上一步重新上传')
      return
    }

    setIsConverting(true)
    setConvertProgress(0)
    setConvertError(null)

    try {
      // 构建请求体
      const convertPayload: any = {}
      if (useV4 && batchId) {
        convertPayload.batchId = batchId
        convertPayload.useV4 = true
      } else if (taskId) {
        convertPayload.taskId = taskId
      } else {
        throw new Error('缺少必要的任务ID')
      }

      setConvertProgress(20)

      // 调用转换API
      console.log('开始转换PDF，请求数据:', convertPayload)
      const response = await fetch('/convert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(convertPayload),
      })

      console.log('转换响应状态:', response.status)

      // 检查响应状态
      if (!response.ok) {
        const errorText = await response.text()
        console.error('转换失败，响应内容:', errorText)
        throw new Error(`转换失败 (${response.status}): ${errorText}`)
      }

      setConvertProgress(60)

      const result = await response.json()
      console.log('转换结果:', result)

      // 验证返回数据
      if (!result || !result.success) {
        throw new Error((result && result.error) ? result.error : '转换失败')
      }

      setConvertProgress(100)

      // 保存到 store
      setParsedContent(result.markdown)

      const modeText = result.mode === 'v4' ? '图文模式' : '纯文本模式'
      const imageCount = result.images ? result.images.length : 0

      setConvertResult({
        markdown: result.markdown,
        images: result.images || [],
        mode: result.mode || 'v1',
      })

      toast.success(`转换成功！（${modeText}${imageCount > 0 ? `，提取${imageCount}张图片` : ''}）`)

      // 不自动完成步骤，等待用户手动点击"确认并继续"按钮
      // 转换结果已经保存在convertResult中，用户需要手动确认

    } catch (error) {
      console.error('转换错误:', error)
      let errorMessage = '转换失败'
      
      if (error instanceof Error) {
        errorMessage = error.message
      }
      
      setConvertError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsConverting(false)
    }
  }

  // 重新转换
  const handleReconvert = () => {
    setConvertResult(null)
    startConvert()
  }

  // 自动开始转换（如果上一步有数据）
  useEffect(() => {
    if ((taskId || batchId) && !convertResult && !isConverting) {
      startConvert()
    }
  }, [taskId, batchId])

  // 渲染转换进度
  const renderConvertProgress = () => (
    <AnimatedContainer animation="fade" duration={300}>
      <Card className="border-l-4 border-l-warning-500">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-warning-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-warning-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">正在转换为 Markdown</h3>
                <p className="text-gray-600">
                  {useV4 ? '使用 MinerU v4 图文解析...' : '使用 MinerU v1 纯文本解析...'}
                </p>
              </div>
            </div>
            <div className="text-2xl font-bold text-warning-600">
              {convertProgress}%
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-700">转换进度</span>
                <span className="font-medium text-gray-900">
                  {convertProgress < 30 && '连接服务器...'}
                  {convertProgress >= 30 && convertProgress < 60 && '上传文件到OSS...'}
                  {convertProgress >= 60 && convertProgress < 80 && 'PDF解析中...'}
                  {convertProgress >= 80 && convertProgress < 100 && '生成Markdown...'}
                  {convertProgress === 100 && '转换完成！'}
                </span>
              </div>
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-warning-500 to-warning-600 rounded-full transition-all duration-500"
                  style={{ width: `${convertProgress}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">文件上传</div>
                <div className="text-lg font-bold text-gray-900">
                  {convertProgress >= 30 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">PDF解析</div>
                <div className="text-lg font-bold text-gray-900">
                  {convertProgress >= 60 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">Markdown生成</div>
                <div className="text-lg font-bold text-gray-900">
                  {convertProgress >= 90 ? '✓' : '...'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </AnimatedContainer>
  )

  // 渲染转换结果
  const renderConvertResult = () => {
    const modeText = convertResult?.mode === 'v4' ? '图文模式' : '纯文本模式'
    const imageCount = convertResult?.images?.length || 0

    return (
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
                    <h3 className="font-semibold text-gray-900">转换完成</h3>
                    <p className="text-gray-600">{modeText}</p>
                  </div>
                </div>
                <div className="text-sm px-3 py-1 bg-success-100 text-success-700 rounded-full">
                  {convertResult.markdown.length} 字符
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">解析模式</div>
                  <div className="text-lg font-bold text-gray-900">{modeText}</div>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">提取图片</div>
                  <div className="text-lg font-bold text-gray-900">
                    {imageCount > 0 ? `${imageCount} 张` : '无'}
                  </div>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">文本长度</div>
                  <div className="text-lg font-bold text-gray-900">
                    {(convertResult.markdown.length / 1024).toFixed(1)} KB
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* 查看选项 */}
          <Card>
            <div className="p-6">
              <div className="border-b border-gray-200 mb-6">
                <nav className="flex space-x-4">
                  {[
                    { id: 'markdown', label: 'Markdown', icon: <FileText className="w-4 h-4" /> },
                    { id: 'images', label: `图片 (${imageCount})`, icon: <Image className="w-4 h-4" />, disabled: imageCount === 0 },
                    { id: 'raw', label: '原始数据', icon: <Code className="w-4 h-4" /> },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => !tab.disabled && setActiveTab(tab.id as any)}
                      className={`
                        flex items-center space-x-2 px-4 py-2 border-b-2 font-medium text-sm transition-colors
                        ${tab.disabled
                          ? 'opacity-50 cursor-not-allowed border-transparent text-gray-400'
                          : activeTab === tab.id
                          ? 'border-primary-500 text-primary-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                      `}
                      disabled={tab.disabled}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </nav>
              </div>

              {/* Markdown 内容 */}
              {activeTab === 'markdown' && (
                <AnimatedContainer animation="fade" duration={300}>
                  <div className="prose max-w-none">
                    <div className="bg-gray-900 text-gray-100 rounded-lg p-4 font-mono text-sm overflow-auto max-h-[500px]">
                      <pre className="whitespace-pre-wrap">{convertResult.markdown}</pre>
                    </div>
                  </div>
                </AnimatedContainer>
              )}

              {/* 图片 */}
              {activeTab === 'images' && convertResult.images && convertResult.images.length > 0 && (
                <AnimatedContainer animation="fade" duration={300}>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {convertResult.images.map((img: any, index: number) => (
                      <div key={index} className="space-y-2">
                        <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                          <img
                            src={img.url || img.path}
                            alt={img.name}
                            className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                            onClick={() => window.open(img.url || img.path, '_blank')}
                          />
                        </div>
                        <div className="text-xs text-gray-600 truncate" title={img.name}>
                          {img.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {(img.size / 1024).toFixed(1)} KB
                        </div>
                      </div>
                    ))}
                  </div>
                </AnimatedContainer>
              )}

              {/* 原始数据 */}
              {activeTab === 'raw' && (
                <AnimatedContainer animation="fade" duration={300}>
                  <div className="prose max-w-none">
                    <div className="bg-gray-50 rounded-lg p-4 overflow-auto max-h-[500px]">
                      <pre className="text-sm">
                        {JSON.stringify({
                          mode: convertResult.mode,
                          taskId,
                          batchId,
                          useV4,
                          markdownLength: convertResult.markdown.length,
                          imageCount: convertResult.images?.length || 0,
                        }, null, 2)}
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
  }

  return (
    <div className="space-y-6">
      {/* 转换进度 */}
      {isConverting && renderConvertProgress()}

      {/* 转换结果 */}
      {convertResult && !isConverting && renderConvertResult()}

      {/* 错误提示 */}
      {convertError && (
        <AnimatedContainer animation="shake" duration={500}>
          <div className="p-4 bg-danger-50 border border-danger-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-danger-500 mr-2" />
              <span className="text-danger-700 font-medium">转换错误</span>
            </div>
            <div className="mt-1 text-sm text-danger-600 whitespace-pre-wrap">{convertError}</div>
          </div>
        </AnimatedContainer>
      )}

      {/* 操作按钮 */}
      <AnimatedContainer animation="slide-up" delay={200} duration={500}>
        <div className="flex items-center justify-between pt-6 border-t border-gray-200">
          <div>
            {!isConverting && !convertResult && (
              <p className="text-sm text-gray-600">
                准备将PDF转换为Markdown格式
              </p>
            )}
            {convertResult && (
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-success-500" />
                <span className="text-sm text-gray-600">
                  转换完成，共 {convertResult.markdown.length} 字符
                  {convertResult.images && convertResult.images.length > 0 && 
                    `，提取 ${convertResult.images.length} 张图片`}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={onBack}
              disabled={isConverting || isLoading}
            >
              上一步
            </Button>
            {convertResult && (
              <Button
                variant="secondary"
                onClick={handleReconvert}
                disabled={isConverting || isLoading}
                icon={<FileText className="w-4 h-4" />}
              >
                重新转换
              </Button>
            )}
            <Button
              variant="primary"
              onClick={() => convertResult && onComplete({
                taskId,
                batchId,
                useV4: useV4 || false,
                markdown: convertResult.markdown,
                images: convertResult.images || [],
                mode: convertResult.mode,
                convertedAt: new Date().toISOString(),
              })}
              loading={isConverting}
              disabled={isConverting || !convertResult || isLoading}
              icon={convertResult ? <CheckCircle className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            >
              {isConverting ? '转换中...' : convertResult ? '确认并继续' : '开始转换'}
            </Button>
          </div>
        </div>
      </AnimatedContainer>
    </div>
  )
}

export default ConvertStep
