import React, { useState } from 'react'
import { Download, FileText, FileCode, File, Printer, Copy, Check, ExternalLink } from 'lucide-react'
import Button from '../../../components/ui/Button'
import Card from '../../../components/ui/Card'
import ProgressBar from '../../../components/ui/ProgressBar'
import AnimatedContainer from '../../../components/ui/AnimatedContainer'

interface ExportStepProps {
  data?: any
  onComplete: (data: any) => void
  onBack: () => void
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  allData: Record<string, any>
}

const ExportStep: React.FC<ExportStepProps> = ({
  data,
  onComplete,
  onBack,
  isLoading,
  setIsLoading,
  allData,
}) => {
  const [exportFormat, setExportFormat] = useState<string>('pdf')
  const [exportProgress, setExportProgress] = useState(0)
  const [exportError, setExportError] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [copied, setCopied] = useState(false)

  // 导出选项
  const exportOptions = [
    {
      id: 'pdf',
      name: 'PDF文档',
      description: '标准简历格式，适合打印和投递',
      icon: <FileText className="w-6 h-6" />,
      color: 'text-red-500',
      bgColor: 'bg-red-50',
      features: ['专业排版', '打印优化', '通用格式'],
    },
    {
      id: 'word',
      name: 'Word文档',
      description: '可编辑的文档格式，方便后续修改',
      icon: <File className="w-6 h-6" />,
      color: 'text-blue-500',
      bgColor: 'bg-blue-50',
      features: ['可编辑', '兼容Office', '模板支持'],
    },
    {
      id: 'markdown',
      name: 'Markdown',
      description: '纯文本格式，适合技术岗位和在线展示',
      icon: <FileCode className="w-6 h-6" />,
      color: 'text-gray-500',
      bgColor: 'bg-gray-50',
      features: ['代码友好', '版本控制', '轻量级'],
    },
    {
      id: 'json',
      name: 'JSON数据',
      description: '结构化数据，适合导入其他系统',
      icon: <FileCode className="w-6 h-6" />,
      color: 'text-green-500',
      bgColor: 'bg-green-50',
      features: ['机器可读', 'API友好', '结构化'],
    },
  ]

  // 导出模板选项
  const templateOptions = [
    { id: 'modern', name: '现代简约', description: '简洁清晰，适合技术岗位' },
    { id: 'professional', name: '专业传统', description: '传统格式，适合金融法律' },
    { id: 'creative', name: '创意设计', description: '设计感强，适合创意行业' },
    { id: 'academic', name: '学术研究', description: '学术风格，适合教育科研' },
  ]

  // 模拟导出
  const handleExport = async () => {
    setIsExporting(true)
    setExportProgress(0)
    setExportError(null)

    try {
      // 模拟导出过程
      const steps = [
        { progress: 10, message: '准备导出数据...' },
        { progress: 30, message: '应用模板样式...' },
        { progress: 60, message: '生成文档内容...' },
        { progress: 85, message: '优化格式布局...' },
        { progress: 100, message: '完成导出...' },
      ]

      for (const step of steps) {
        await new Promise(resolve => setTimeout(resolve, 300))
        setExportProgress(step.progress)
      }

      // 导出完成
      onComplete({
        format: exportFormat,
        exportedAt: new Date().toISOString(),
        template: 'modern',
        fileSize: '1.2MB',
      })
    } catch (error) {
      setExportError(error instanceof Error ? error.message : '导出失败')
    } finally {
      setIsExporting(false)
    }
  }

  // 复制Markdown
  const handleCopyMarkdown = () => {
    const markdown = `# ${allData.edit?.editedData?.personalInfo?.name || '张三'}

## 个人信息
- **电话**: ${allData.edit?.editedData?.personalInfo?.phone || '138-0013-8000'}
- **邮箱**: ${allData.edit?.editedData?.personalInfo?.email || 'zhangsan@example.com'}
- **地址**: ${allData.edit?.editedData?.personalInfo?.location || '北京市海淀区'}

## 教育背景
${(allData.edit?.editedData?.education || []).map((edu: any) => `### ${edu.school}
- **学位**: ${edu.degree}
- **时间**: ${edu.period}
${edu.gpa ? `- **GPA**: ${edu.gpa}` : ''}
`).join('\n')}

## 工作经历
${(allData.edit?.editedData?.workExperience || []).map((work: any) => `### ${work.company}
- **职位**: ${work.position}
- **时间**: ${work.period}
${work.responsibilities.map((resp: string) => `  - ${resp}`).join('\n')}
`).join('\n')}`

    navigator.clipboard.writeText(markdown).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  // 预览导出
  const renderPreview = () => {
    const previewData = allData.edit?.editedData || allData.parse?.result?.structuredData || {
      personalInfo: { name: '张三', phone: '138-0013-8000', email: 'zhangsan@example.com', location: '北京市海淀区' },
      education: [{ school: '清华大学', degree: '计算机科学与技术学士', period: '2018-2022' }],
      workExperience: [{ company: '字节跳动', position: '前端开发工程师', period: '2023.07-至今' }],
    }

    return (
      <AnimatedContainer animation="fade" duration={300}>
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">预览效果</h3>
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <div className="space-y-6">
                {/* 个人信息 */}
                <div className="border-b border-gray-200 pb-4">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    {previewData.personalInfo.name}
                  </h2>
                  <div className="flex flex-wrap gap-4 text-gray-600">
                    <span>{previewData.personalInfo.phone}</span>
                    <span>•</span>
                    <span>{previewData.personalInfo.email}</span>
                    <span>•</span>
                    <span>{previewData.personalInfo.location}</span>
                  </div>
                </div>

                {/* 教育背景 */}
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">教育背景</h3>
                  {previewData.education.map((edu: any, index: number) => (
                    <div key={index} className="mb-3 last:mb-0">
                      <div className="flex justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900">{edu.school}</h4>
                          <p className="text-gray-600">{edu.degree}</p>
                        </div>
                        <span className="text-gray-500">{edu.period}</span>
                      </div>
                      {edu.gpa && (
                        <p className="text-sm text-gray-500 mt-1">GPA: {edu.gpa}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* 工作经历 */}
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">工作经历</h3>
                  {previewData.workExperience.map((work: any, index: number) => (
                    <div key={index} className="mb-3 last:mb-0">
                      <div className="flex justify-between mb-2">
                        <div>
                          <h4 className="font-medium text-gray-900">{work.company}</h4>
                          <p className="text-gray-600">{work.position}</p>
                        </div>
                        <span className="text-gray-500">{work.period}</span>
                      </div>
                      <ul className="space-y-1">
                        {work.responsibilities.map((resp: string, respIndex: number) => (
                          <li key={respIndex} className="text-gray-700 flex items-start">
                            <span className="text-primary-500 mr-2">•</span>
                            <span>{resp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </AnimatedContainer>
    )
  }

  // 渲染导出进度
  const renderExportProgress = () => (
    <AnimatedContainer animation="slide-up" duration={500}>
      <Card className="border-l-4 border-l-success-500">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-success-100 flex items-center justify-center">
                <Download className="w-5 h-5 text-success-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">正在导出简历</h3>
                <p className="text-gray-600">正在生成 {exportFormat.toUpperCase()} 格式文件...</p>
              </div>
            </div>
            <div className="text-2xl font-bold text-success-600">
              {exportProgress}%
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-700">导出进度</span>
                <span className="font-medium text-gray-900">
                  {exportProgress < 30 && '准备数据...'}
                  {exportProgress >= 30 && exportProgress < 60 && '应用模板...'}
                  {exportProgress >= 60 && exportProgress < 85 && '生成文档...'}
                  {exportProgress >= 85 && '优化格式...'}
                </span>
              </div>
              <ProgressBar
                value={exportProgress}
                variant="success"
                animated={true}
                striped={true}
                size="lg"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">格式转换</div>
                <div className="text-lg font-bold text-gray-900">
                  {exportProgress >= 30 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">样式应用</div>
                <div className="text-lg font-bold text-gray-900">
                  {exportProgress >= 60 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">内容生成</div>
                <div className="text-lg font-bold text-gray-900">
                  {exportProgress >= 85 ? '✓' : '...'}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <div className="text-xs text-gray-500 mb-1">质量检查</div>
                <div className="text-lg font-bold text-gray-900">
                  {exportProgress === 100 ? '✓' : '...'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </AnimatedContainer>
  )

  return (
    <div className="space-y-6">
      {/* 导出选项 */}
      <AnimatedContainer animation="fade" duration={300}>
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">选择导出格式</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exportOptions.map((option) => (
                <div
                  key={option.id}
                  onClick={() => !isExporting && setExportFormat(option.id)}
                  className={`
                    p-4 border rounded-lg cursor-pointer transition-all duration-300
                    ${exportFormat === option.id ? 'border-primary-500 ring-2 ring-primary-100' : 'border-gray-200 hover:border-gray-300'}
                    ${isExporting ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                >
                  <div className="flex items-start space-x-3">
                    <div className={`${option.bgColor} p-2 rounded-lg`}>
                      <div className={option.color}>{option.icon}</div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{option.name}</h4>
                      <p className="text-sm text-gray-600 mt-1">{option.description}</p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {option.features.map((feature, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                          >
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>
                    {exportFormat === option.id && (
                      <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </AnimatedContainer>

      {/* 模板选择 */}
      <AnimatedContainer animation="fade" delay={100} duration={300}>
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">选择模板样式</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {templateOptions.map((template) => (
                <div
                  key={template.id}
                  className={`
                    p-4 border rounded-lg cursor-pointer transition-all duration-300
                    ${exportFormat === 'pdf' ? 'hover:border-gray-300' : 'opacity-50 cursor-not-allowed'}
                  `}
                >
                  <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-200 rounded mb-3"></div>
                  <h4 className="font-medium text-gray-900">{template.name}</h4>
                  <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </AnimatedContainer>

      {/* 预览 */}
      {exportFormat === 'pdf' && renderPreview()}

      {/* 导出进度 */}
      {isExporting && renderExportProgress()}

      {/* 操作按钮 */}
      <AnimatedContainer animation="slide-up" delay={200} duration={500}>
        <div className="flex items-center justify-between pt-6 border-t border-gray-200">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={onBack}
              disabled={isExporting || isLoading}
            >
              上一步
            </Button>
            {exportFormat === 'markdown' && (
              <Button
                variant="secondary"
                onClick={handleCopyMarkdown}
                disabled={isExporting || isLoading || copied}
                icon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              >
                {copied ? '已复制' : '复制Markdown'}
              </Button>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              icon={<Printer className="w-4 h-4" />}
              disabled={isExporting || isLoading}
            >
              打印预览
            </Button>
            <Button
              variant="primary"
              onClick={handleExport}
              loading={isExporting}
              disabled={isExporting || isLoading}
              icon={<Download className="w-4 h-4" />}
            >
              {isExporting ? '导出中...' : `导出${exportOptions.find(o => o.id === exportFormat)?.name || '文件'}`}
            </Button>
          </div>
        </div>
      </AnimatedContainer>

      {/* 帮助信息 */}
      <AnimatedContainer animation="fade" delay={400} duration={500}>
        <Card variant="ghost" className="bg-gray-50">
          <div className="p-4">
            <h4 className="font-medium text-gray-900 mb-2">导出说明</h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-success-500 rounded-full mt-1 mr-2"></span>
                <span>PDF格式最适合打印和投递，保持格式一致性</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-success-500 rounded-full mt-1 mr-2"></span>
                <span>Word格式方便后续编辑和调整</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-success-500 rounded-full mt-1 mr-2"></span>
                <span>Markdown格式适合技术岗位和GitHub等平台</span>
              </li>
              <li className="flex items-start">
                <span className="inline-block w-2 h-2 bg-success-500 rounded-full mt-1 mr-2"></span>
                <span>JSON格式可用于数据分析和系统集成</span>
              </li>
            </ul>
          </div>
        </Card>
      </AnimatedContainer>
    </div>
  )
}

export default ExportStep