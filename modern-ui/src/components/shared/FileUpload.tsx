import React, { useState, useRef, useCallback } from 'react'
import type { FileUploadProps } from '../../types/ui.types'
import { Upload, File, X, CheckCircle, AlertCircle, Loader2, Trash2, Image as ImageIcon } from 'lucide-react'
import Button from '../ui/Button'
import ProgressBar from '../ui/ProgressBar'
import AnimatedContainer from '../ui/AnimatedContainer'

// 文件元数据，与 File 对象分开存储
interface FileMetaData {
  id: string
  file: File
  uploadProgress?: number
  uploadStatus?: 'pending' | 'uploading' | 'completed' | 'error'
  errorMessage?: string
}

// FileWithId 类型
interface FileWithId extends File {
  id?: string
}

const FileUpload: React.FC<FileUploadProps> = ({
  accept = '.pdf',
  multiple = false,
  maxSize = 10, // MB
  maxFiles = 10,
  disabled = false,
  onFilesSelected,
  dragDrop = true,
  showPreview = true,
  showProgress = true,
  className = '',
  style,
  ...props
}) => {
  const [fileMetaList, setFileMetaList] = useState<FileMetaData[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 获取文件列表（从元数据中提取 File 对象）
  const getFiles = () => fileMetaList.map(meta => meta.file)

  // 生成唯一ID
  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  // 验证文件
  const validateFile = (file: File): string | null => {
    // 检查文件类型
    if (accept) {
      const acceptTypes = accept.split(',').map(t => t.trim())
      const fileName = file.name || ''
      const fileExtension = '.' + fileName.toLowerCase().split('.').pop()
      const fileMime = (file.type || '').toLowerCase()

      const isAccepted = acceptTypes.some(type => {
        if (type.startsWith('.')) {
          // 检查文件扩展名（优先使用扩展名判断，更可靠）
          return fileExtension === type.toLowerCase()
        } else if (type.includes('/')) {
          // 检查MIME类型（支持通配符如 "image/*"）
          if (type.endsWith('/*')) {
            const mimePrefix = type.slice(0, -2)
            return fileMime.startsWith(mimePrefix)
          }
          // 对于PDF文件，同时检查扩展名和MIME类型
          if (type === 'application/pdf' && fileName.toLowerCase().endsWith('.pdf')) {
            return true
          }
          return fileMime === type.toLowerCase()
        }
        return false
      })

      if (!isAccepted) {
        return `不支持的文件类型，请选择 ${accept} 格式的文件`
      }
    }

    // 检查文件大小
    if (maxSize && file.size > maxSize * 1024 * 1024) {
      return `文件大小不能超过 ${maxSize}MB`
    }

    return null
  }

  // 处理文件选择
  const handleFileSelect = useCallback((selectedFiles: FileList | File[]) => {
    const fileArray = Array.from(selectedFiles)
    const validFiles: FileMetaData[] = []
    const errors: string[] = []

    // 检查文件数量限制
    if (maxFiles && fileMetaList.length + fileArray.length > maxFiles) {
      errors.push(`最多只能上传 ${maxFiles} 个文件`)
      alert(`最多只能上传 ${maxFiles} 个文件`)
      return
    }

    fileArray.forEach(file => {
      const error = validateFile(file)
      if (error) {
        errors.push(`${file.name}: ${error}`)
      } else {
        validFiles.push({
          file, // 直接保存原始 File 对象
          id: generateId(),
          uploadProgress: 0,
          uploadStatus: 'pending' as const
        })
      }
    })

    if (errors.length > 0) {
      alert(errors.join('\n'))
    }

    if (validFiles.length > 0) {
      const newFileMetaList = [...fileMetaList, ...validFiles]
      setFileMetaList(newFileMetaList)
      // 传递真正的 File 对象数组
      onFilesSelected?.(validFiles.map(m => m.file))
    }
  }, [fileMetaList, accept, maxSize, maxFiles, onFilesSelected])

  // 处理文件输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFileSelect(e.target.files)
      e.target.value = '' // 重置输入
    }
  }

  // 处理拖拽事件
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled && dragDrop) {
      setIsDragging(true)
    }
  }, [disabled, dragDrop])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    if (disabled || !dragDrop) return

    const droppedFiles = e.dataTransfer.files
    if (droppedFiles.length > 0) {
      handleFileSelect(droppedFiles)
    }
  }, [disabled, dragDrop, handleFileSelect])

  // 移除文件
  const removeFile = (id: string) => {
    const newFileMetaList = fileMetaList.filter(meta => meta.id !== id)
    setFileMetaList(newFileMetaList)
    onFilesSelected?.(newFileMetaList.map(m => m.file))
  }

  // 清空所有文件
  const clearAllFiles = () => {
    setFileMetaList([])
    onFilesSelected?.([])
  }

  // 模拟上传过程
  const simulateUpload = async () => {
    if (fileMetaList.length === 0 || uploading) return

    setUploading(true)
    const pendingFiles = fileMetaList.filter(f => f.uploadStatus === 'pending')

    for (const meta of pendingFiles) {
      // 更新状态为上传中
      setFileMetaList(prev => prev.map(m =>
        m.id === meta.id ? { ...m, uploadStatus: 'uploading' } : m
      ))

      // 模拟上传进度
      for (let progress = 0; progress <= 100; progress += 10) {
        await new Promise(resolve => setTimeout(resolve, 100))
        setFileMetaList(prev => prev.map(m =>
          m.id === meta.id ? { ...m, uploadProgress: progress } : m
        ))
      }

      // 更新状态为完成
      setFileMetaList(prev => prev.map(m =>
        m.id === meta.id ? { ...m, uploadStatus: 'completed', uploadProgress: 100 } : m
      ))
    }

    setUploading(false)
  }

  // 获取文件图标
  const getFileIcon = (file: File) => {
    const fileType = file.type || ''
    if (fileType.includes('pdf')) {
      return <File className="w-5 h-5 text-red-500" />
    }
    if (fileType.includes('image')) {
      return <ImageIcon className="w-5 h-5 text-blue-500" />
    }
    return <File className="w-5 h-5 text-gray-500" />
  }

  // 获取文件大小文本
  const getFileSize = (bytes: number) => {
    // 检查bytes是否为有效数字
    if (typeof bytes !== 'number' || isNaN(bytes) || bytes < 0) {
      return '未知大小'
    }
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  // 从文件名获取文件类型
  const getFileTypeFromName = (fileName: string | null | undefined) => {
    if (!fileName) return null
    const extension = fileName.toLowerCase().split('.').pop()
    switch (extension) {
      case 'pdf': return 'PDF文档'
      case 'doc': case 'docx': return 'Word文档'
      case 'xls': case 'xlsx': return 'Excel文档'
      case 'jpg': case 'jpeg': case 'png': case 'gif': return '图片'
      case 'txt': return '文本文件'
      case 'zip': case 'rar': case '7z': return '压缩文件'
      default: return null
    }
  }

  // 获取状态图标
  const getStatusIcon = (file: FileWithId) => {
    switch (file.uploadStatus) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-success-500" />
      case 'uploading':
        return <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-danger-500" />
      default:
        return null
    }
  }

  return (
    <div
      className={className}
      style={style}
      {...props}
    >
      {/* 文件上传区域 */}
      {dragDrop && (
        <AnimatedContainer animation="fade" duration={300}>
          <div
            className={`
              relative border-2 border-dashed rounded-xl p-8 text-center
              transition-all duration-300 ease-out
              ${isDragging ? 'border-primary-500 bg-primary-50 scale-[1.02]' : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              ${fileMetaList.length > 0 ? 'mb-6' : ''}
            `.replace(/\s+/g, ' ').trim()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !disabled && fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              multiple={multiple}
              onChange={handleInputChange}
              disabled={disabled}
              className="hidden"
            />

            <div className="flex flex-col items-center justify-center space-y-4">
              <div className={`
                w-16 h-16 rounded-full flex items-center justify-center
                transition-all duration-300
                ${isDragging ? 'bg-primary-100 text-primary-600 scale-110' : 'bg-gray-100 text-gray-600'}
              `}>
                <Upload className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {isDragging ? '松开以上传文件' : '拖放文件或点击上传'}
                </h3>
                <p className="text-gray-600 mb-2">
                  支持 {accept} 格式，单个文件不超过 {maxSize}MB
                  {maxFiles && `，最多 ${maxFiles} 个文件`}
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation()
                    fileInputRef.current?.click()
                  }}
                >
                  选择文件
                </Button>
              </div>
            </div>
          </div>
        </AnimatedContainer>
      )}

      {/* 文件列表 */}
      {fileMetaList.length > 0 && (
        <AnimatedContainer animation="slide-up" duration={500}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-gray-900">
                已选择文件 ({fileMetaList.length}{maxFiles && ` / ${maxFiles}`})
              </h4>
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 className="w-4 h-4" />}
                onClick={clearAllFiles}
                disabled={uploading}
              >
                清空全部
              </Button>
            </div>

            <div className="space-y-3">
              {fileMetaList.map((meta) => {
                const file = meta.file
                return (
                <AnimatedContainer
                  key={meta.id}
                  animation="slide-right"
                  duration={300}
                >
                  <div className={`
                    bg-white border rounded-lg p-4
                    transition-all duration-300
                    ${meta.uploadStatus === 'error' ? 'border-danger-200 bg-danger-50' : 'border-gray-200 hover:border-gray-300'}
                  `}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        {/* 文件图标 */}
                        <div className="flex-shrink-0">
                          {getFileIcon(file)}
                        </div>

                        {/* 文件信息 */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h5 className="font-medium text-gray-900 truncate">
                              {file.name}
                            </h5>
                            <div className="flex items-center space-x-2 ml-2">
                              {getStatusIcon(meta)}
                              {!uploading && (
                                <button
                                  onClick={() => removeFile(meta.id)}
                                  className="p-1 rounded-md text-gray-400 hover:text-danger-500 hover:bg-danger-50 transition-colors"
                                  aria-label="移除文件"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center space-x-4 mt-1">
                            <span className="text-sm text-gray-500">
                              {getFileSize(file.size)}
                            </span>
                            <span className="text-sm text-gray-500">
                              {file.type || getFileTypeFromName(file.name) || '未知类型'}
                            </span>
                          </div>

                          {/* 上传进度 */}
                          {showProgress && meta.uploadStatus && meta.uploadStatus !== 'pending' && (
                            <div className="mt-3">
                              <div className="flex items-center justify-between text-sm mb-1">
                                <span className="text-gray-600">
                                  {meta.uploadStatus === 'uploading' ? '上传中...' :
                                   meta.uploadStatus === 'completed' ? '上传完成' :
                                   meta.uploadStatus === 'error' ? '上传失败' : '待上传'}
                                </span>
                                <span className="font-medium text-gray-700">
                                  {meta.uploadProgress}%
                                </span>
                              </div>
                              <ProgressBar
                                value={meta.uploadProgress || 0}
                                variant={meta.uploadStatus === 'error' ? 'danger' :
                                        meta.uploadStatus === 'completed' ? 'success' : 'primary'}
                                size="sm"
                                animated={meta.uploadStatus === 'uploading'}
                              />
                            </div>
                          )}

                          {/* 错误信息 */}
                          {meta.errorMessage && (
                            <p className="mt-2 text-sm text-danger-600 flex items-center">
                              <AlertCircle className="w-4 h-4 mr-1" />
                              {meta.errorMessage}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </AnimatedContainer>
              )})}
            </div>

            {/* 操作按钮 */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
              <div className="text-sm text-gray-600">
                总计: {fileMetaList.length} 个文件，{getFileSize(fileMetaList.reduce((sum, meta) => sum + meta.file.size, 0))}
              </div>
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  onClick={clearAllFiles}
                  disabled={uploading || fileMetaList.length === 0}
                >
                  取消
                </Button>
                <Button
                  variant="primary"
                  onClick={simulateUpload}
                  loading={uploading}
                  disabled={fileMetaList.length === 0 || uploading}
                >
                  {uploading ? '上传中...' : '开始上传'}
                </Button>
              </div>
            </div>
          </div>
        </AnimatedContainer>
      )}

      {/* 如果没有拖拽上传，显示简单上传按钮 */}
      {!dragDrop && (
        <div className="flex items-center space-x-3">
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            multiple={multiple}
            onChange={handleInputChange}
            disabled={disabled}
            className="hidden"
          />
          <Button
            variant="primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            icon={<Upload className="w-4 h-4" />}
          >
            选择文件
          </Button>
          <span className="text-sm text-gray-600">
            支持 {accept}，最大 {maxSize}MB
          </span>
        </div>
      )}
    </div>
  )
}

export default FileUpload