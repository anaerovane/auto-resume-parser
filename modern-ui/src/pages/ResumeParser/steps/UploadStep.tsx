import React, { useState } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react'
import FileUpload from '../../../components/shared/FileUpload'
import Button from '../../../components/ui/Button'
import Card from '../../../components/ui/Card'
import AnimatedContainer from '../../../components/ui/AnimatedContainer'
import { useResumeStore } from '../../../stores/resumeStore'
import toast from 'react-hot-toast'

interface UploadStepProps {
  data?: any
  onComplete: (data: any) => void
  onBack: () => void
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  allData: Record<string, any>
}

const UploadStep: React.FC<UploadStepProps> = ({
  data,
  onComplete,
  onBack,
  isLoading,
  setIsLoading,
  allData,
}) => {
  const [file, setFile] = useState<File | null>(data?.file || null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  // 从 store 获取
  const { setFile: setResumeFile } = useResumeStore()

  // 处理文件选择
  const handleFilesSelected = (files: File[]) => {
    if (files.length > 0) {
      const selectedFile = files[0]

      // 检查文件是否为PDF（通过扩展名或MIME类型）
      const isPDF = () => {
        // 调试日志
        console.log('检查文件是否为PDF:', selectedFile)
        console.log('文件名:', selectedFile.name)
        console.log('文件类型:', selectedFile.type)
        console.log('文件大小:', selectedFile.size)

        // 检查文件扩展名
        const fileName = selectedFile.name ? selectedFile.name.toLowerCase() : ''
        if (fileName.endsWith('.pdf')) {
          console.log('通过文件扩展名识别为PDF')
          return true
        }

        // 检查MIME类型
        const mimeType = selectedFile.type ? selectedFile.type.toLowerCase() : ''
        const pdfMimeTypes = [
          'application/pdf',
          'application/x-pdf',
          'application/acrobat',
          'text/pdf',
          'application/vnd.pdf', // 其他可能的MIME类型
          'application/octet-stream', // 某些PDF可能使用通用MIME类型
        ]

        const isPDFByMime = pdfMimeTypes.includes(mimeType)
        console.log('MIME类型检查结果:', isPDFByMime, 'MIME类型:', mimeType)

        return isPDFByMime
      }

      if (!isPDF()) {
        setUploadError('只支持 PDF 格式的文件')
        return
      }
      setFile(selectedFile)
      setUploadError(null)
    }
  }

  // 上传文件到服务器
  const handleUpload = async () => {
    if (!file) {
      setUploadError('请先选择文件')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)
    setUploadError(null)

    try {
      // 上传文件到 MinerU
      const formData = new FormData()
      formData.append('pdf', file)

      setUploadProgress(20)

      console.log('开始上传文件到 /upload...')
      const uploadResponse = await fetch('/upload', {
        method: 'POST',
        body: formData,
      })

      console.log('上传响应状态:', uploadResponse.status)

      // 先检查 HTTP 状态码
      if (!uploadResponse.ok) {
        const errorText = await uploadResponse.text()
        console.error('上传失败，响应内容:', errorText)
        throw new Error(`文件上传失败 (${uploadResponse.status}): ${errorText || '未知错误'}`)
      }

      const uploadResult = await uploadResponse.json()
      console.log('上传结果:', uploadResult)

      // 检查业务逻辑是否成功
      if (!uploadResult || !uploadResult.success) {
        throw new Error((uploadResult && uploadResult.error) ? uploadResult.error : '上传失败')
      }

      setUploadProgress(100)

      // 保存到 store
      setResumeFile(file)

      const modeLabel = uploadResult.useV4 ? '图文模式' : '纯文本模式'
      toast.success(`文件上传成功！（${modeLabel}）`)

      // 完成步骤，传递上传数据
      onComplete({
        file,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        uploadedAt: new Date().toISOString(),
        taskId: uploadResult.taskId || null,
        batchId: uploadResult.batchId || null,
        useV4: uploadResult.useV4 || false,
      })
    } catch (error) {
      let errorMessage = '上传失败'
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        errorMessage = '无法连接到后端服务器，请确保 server.js 正在运行 (http://localhost:3000)'
      } else if (error instanceof Error) {
        errorMessage = error.message
      }
      setUploadError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsUploading(false)
    }
  }

  // 移除文件
  const handleRemoveFile = () => {
    setFile(null)
    setUploadProgress(0)
    setUploadError(null)
  }

  return (
    <div className="space-y-6">
      {/* 文件上传区域 */}
      <AnimatedContainer animation="fade" duration={300}>
        <Card className="overflow-hidden" hoverable>
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">上传简历文件</h3>
                <p className="text-gray-600">支持PDF格式，最大10MB</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                <Upload className="w-5 h-5 text-primary-600" />
              </div>
            </div>

            <FileUpload
              accept=".pdf"
              multiple={false}
              maxSize={10}
              onFilesSelected={handleFilesSelected}
              dragDrop={true}
              showPreview={true}
              showProgress={true}
              disabled={isUploading || isLoading}
            />
          </div>
        </Card>
      </AnimatedContainer>

      {/* 文件信息 */}
      {file && (
        <AnimatedContainer animation="slide-up" duration={500}>
          <Card className="border-l-4 border-l-primary-500">
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center">
                      <FileText className="w-6 h-6 text-primary-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900">{file.name}</h4>
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="w-24">文件大小:</span>
                        <span className="font-medium">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="w-24">文件类型:</span>
                        <span className="font-medium">{file.type || 'application/pdf'}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="w-24">最后修改:</span>
                        <span className="font-medium">
                          {new Date(file.lastModified).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleRemoveFile}
                  className="p-2 rounded-md text-gray-400 hover:text-danger-500 hover:bg-danger-50 transition-colors"
                  disabled={isUploading}
                  aria-label="移除文件"
                >
                  <AlertCircle className="w-5 h-5" />
                </button>
              </div>

              {/* 上传进度 */}
              {isUploading && (
                <div className="mt-6">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-700">上传进度</span>
                    <span className="font-medium text-gray-900">{uploadProgress}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-gray-500">
                    正在上传文件到服务器，请勿关闭页面...
                  </p>
                </div>
              )}

              {/* 上传完成 */}
              {uploadProgress === 100 && !isUploading && (
                <div className="mt-6 p-4 bg-success-50 border border-success-200 rounded-lg">
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-success-500 mr-2" />
                    <span className="text-success-700 font-medium">文件上传成功</span>
                  </div>
                  <p className="mt-1 text-sm text-success-600">
                    文件已成功上传，下一步将转换为 Markdown 格式。
                  </p>
                </div>
              )}
            </div>
          </Card>
        </AnimatedContainer>
      )}

      {/* 错误提示 */}
      {uploadError && (
        <AnimatedContainer animation="shake" duration={500}>
          <div className="p-4 bg-danger-50 border border-danger-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-danger-500 mr-2" />
              <span className="text-danger-700 font-medium">上传错误</span>
            </div>
            <p className="mt-1 text-sm text-danger-600">{uploadError}</p>
          </div>
        </AnimatedContainer>
      )}

      {/* 操作按钮 */}
      <AnimatedContainer animation="slide-up" delay={200} duration={500}>
        <div className="flex items-center justify-between pt-6 border-t border-gray-200">
          <div className="text-sm text-gray-600">
            {file ? `已选择: ${file.name}` : '请选择PDF文件进行上传'}
          </div>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              onClick={onBack}
              disabled={isUploading || isLoading}
            >
              上一步
            </Button>
            <Button
              variant="primary"
              onClick={handleUpload}
              loading={isUploading}
              disabled={!file || isUploading || isLoading}
              icon={<Upload className="w-4 h-4" />}
            >
              {isUploading ? '上传中...' : '上传并继续'}
            </Button>
          </div>
        </div>
      </AnimatedContainer>

    </div>
  )
}

export default UploadStep