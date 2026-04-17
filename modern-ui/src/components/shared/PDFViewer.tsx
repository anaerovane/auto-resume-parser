import React, { useState, useEffect, useRef } from 'react'
import { FileText, Download, Eye, X, ZoomIn, ZoomOut, RotateCw, Loader2, AlertCircle } from 'lucide-react'
import Button from '../ui/Button'
import ProgressBar from '../ui/ProgressBar'
import AnimatedContainer from '../ui/AnimatedContainer'

interface PDFViewerProps {
  file?: File
  url?: string
  showToolbar?: boolean
  showDownload?: boolean
  showFullscreen?: boolean
  autoLoad?: boolean
  onLoad?: (file: File | string) => void
  onError?: (error: string) => void
  className?: string
  style?: React.CSSProperties
}

const PDFViewer: React.FC<PDFViewerProps> = ({
  file,
  url,
  showToolbar = true,
  showDownload = true,
  showFullscreen = true,
  autoLoad = true,
  onLoad,
  onError,
  className = '',
  style,
}) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pageCount, setPageCount] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [scale, setScale] = useState(1.0)
  const [rotation, setRotation] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  // 清理URL
  useEffect(() => {
    return () => {
      if (pdfUrl && pdfUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pdfUrl)
      }
    }
  }, [pdfUrl])

  // 加载PDF
  useEffect(() => {
    const loadPDF = async () => {
      if (!file && !url) {
        setPdfUrl(null)
        return
      }

      setLoading(true)
      setError(null)

      try {
        let pdfUrlToUse: string

        if (file) {
          // 从File对象创建URL
          pdfUrlToUse = URL.createObjectURL(file)
          setPdfUrl(pdfUrlToUse)
          onLoad?.(file)
        } else if (url) {
          // 使用外部URL
          pdfUrlToUse = url
          setPdfUrl(url)
          onLoad?.(url)
        } else {
          throw new Error('没有提供PDF文件或URL')
        }

        // 这里可以添加PDF.js来获取页数等信息
        // 暂时使用简单方法
        setPageCount(1) // 默认1页

      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '加载PDF失败'
        setError(errorMessage)
        onError?.(errorMessage)
        console.error('PDF加载错误:', err)
      } finally {
        setLoading(false)
      }
    }

    if (autoLoad) {
      loadPDF()
    }
  }, [file, url, autoLoad, onLoad, onError])

  // 手动加载PDF
  const handleLoadPDF = () => {
    const loadPDF = async () => {
      setLoading(true)
      setError(null)

      try {
        if (file) {
          const url = URL.createObjectURL(file)
          setPdfUrl(url)
          onLoad?.(file)
        } else if (url) {
          setPdfUrl(url)
          onLoad?.(url)
        }
        setPageCount(1)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '加载PDF失败'
        setError(errorMessage)
        onError?.(errorMessage)
      } finally {
        setLoading(false)
      }
    }

    loadPDF()
  }

  // 下载PDF
  const handleDownload = () => {
    if (!pdfUrl) return

    const link = document.createElement('a')
    link.href = pdfUrl
    link.download = file?.name || 'document.pdf'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // 缩放
  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.25, 3.0))
  }

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev - 0.25, 0.5))
  }

  const handleZoomReset = () => {
    setScale(1.0)
  }

  // 旋转
  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360)
  }

  // 全屏
  const handleFullscreen = () => {
    if (!containerRef.current) return

    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen()
      }
      setIsFullscreen(true)
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen()
      }
      setIsFullscreen(false)
    }
  }

  // 监听全屏变化
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  // 导航到页面
  const handlePageChange = (page: number) => {
    if (pageCount && page >= 1 && page <= pageCount) {
      setCurrentPage(page)
    }
  }

  // 渲染加载状态
  const renderLoading = () => (
    <AnimatedContainer animation="fade" duration={300}>
      <div className="flex flex-col items-center justify-center p-12 bg-gray-50 rounded-lg border border-gray-200">
        <div className="mb-4">
          <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">正在加载PDF...</h3>
        <p className="text-gray-600 text-center max-w-md">
          正在处理PDF文件，请稍候
        </p>
        <div className="w-64 mt-6">
          <ProgressBar
            value={75}
            variant="primary"
            animated
            striped
          />
        </div>
      </div>
    </AnimatedContainer>
  )

  // 渲染错误状态
  const renderError = () => (
    <AnimatedContainer animation="fade" duration={500}>
      <div className="flex flex-col items-center justify-center p-12 bg-danger-50 rounded-lg border border-danger-200">
        <div className="mb-4">
          <AlertCircle className="w-12 h-12 text-danger-500" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">加载PDF失败</h3>
        <p className="text-gray-600 text-center max-w-md mb-6">
          {error}
        </p>
        <Button
          variant="primary"
          onClick={handleLoadPDF}
          icon={<RotateCw className="w-4 h-4" />}
        >
          重试加载
        </Button>
      </div>
    </AnimatedContainer>
  )

  // 渲染空状态
  const renderEmpty = () => (
    <AnimatedContainer animation="fade" duration={300}>
      <div className="flex flex-col items-center justify-center p-12 bg-gray-50 rounded-lg border border-gray-200">
        <div className="mb-4">
          <FileText className="w-12 h-12 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">没有PDF文件</h3>
        <p className="text-gray-600 text-center max-w-md mb-6">
          {file || url ? '点击下方按钮加载PDF文件' : '请选择或提供PDF文件进行预览'}
        </p>
        {(file || url) && (
          <Button
            variant="primary"
            onClick={handleLoadPDF}
            icon={<Eye className="w-4 h-4" />}
          >
            加载PDF
          </Button>
        )}
      </div>
    </AnimatedContainer>
  )

  // 渲染PDF预览
  const renderPDFPreview = () => (
    <AnimatedContainer animation="slide-up" duration={500}>
      <div
        ref={containerRef}
        className={`
          bg-white rounded-lg border border-gray-200 overflow-hidden
          ${isFullscreen ? 'fixed inset-0 z-50 bg-white' : ''}
        `.replace(/\s+/g, ' ').trim()}
      >
        {/* 工具栏 */}
        {showToolbar && (
          <div className="bg-gray-50 border-b border-gray-200 p-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {/* 文件信息 */}
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-primary-500" />
                <span className="font-medium text-gray-900 truncate max-w-xs">
                  {file?.name || 'document.pdf'}
                </span>
                {file && (
                  <span className="text-sm text-gray-500">
                    ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                )}
              </div>

              {/* 页面导航 */}
              {pageCount && pageCount > 1 && (
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage <= 1}
                    className="px-2 py-1 text-sm font-medium text-gray-700 disabled:opacity-50"
                  >
                    上一页
                  </button>
                  <span className="text-sm text-gray-600">
                    {currentPage} / {pageCount}
                  </span>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage >= pageCount}
                    className="px-2 py-1 text-sm font-medium text-gray-700 disabled:opacity-50"
                  >
                    下一页
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {/* 缩放控制 */}
              <div className="flex items-center space-x-1">
                <button
                  onClick={handleZoomOut}
                  className="p-1.5 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  aria-label="缩小"
                  disabled={scale <= 0.5}
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-sm font-medium text-gray-700 min-w-[45px] text-center">
                  {Math.round(scale * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  className="p-1.5 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  aria-label="放大"
                  disabled={scale >= 3.0}
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={handleZoomReset}
                  className="p-1.5 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  aria-label="重置缩放"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>

              {/* 旋转 */}
              <button
                onClick={handleRotate}
                className="p-1.5 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                aria-label="旋转"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              {/* 下载按钮 */}
              {showDownload && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Download className="w-4 h-4" />}
                  onClick={handleDownload}
                >
                  下载
                </Button>
              )}

              {/* 全屏按钮 */}
              {showFullscreen && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Eye className="w-4 h-4" />}
                  onClick={handleFullscreen}
                >
                  {isFullscreen ? '退出全屏' : '全屏'}
                </Button>
              )}

              {/* 关闭全屏 */}
              {isFullscreen && (
                <button
                  onClick={handleFullscreen}
                  className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  aria-label="退出全屏"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* PDF内容 */}
        <div className="relative overflow-auto bg-gray-100" style={{ height: isFullscreen ? 'calc(100vh - 64px)' : '600px' }}>
          {pdfUrl ? (
            <div
              className="flex items-center justify-center p-4"
              style={{
                transform: `scale(${scale}) rotate(${rotation}deg)`,
                transformOrigin: 'center',
                transition: 'transform 0.3s ease-out',
              }}
            >
              <iframe
                ref={iframeRef}
                src={pdfUrl}
                title="PDF预览"
                className="w-full h-full min-h-[500px] border-0"
                style={{
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  borderRadius: '8px',
                }}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">PDF预览不可用</p>
              </div>
            </div>
          )}
        </div>

        {/* 缩放指示器 */}
        <div className="bg-gray-50 border-t border-gray-200 p-2 text-center">
          <div className="text-sm text-gray-600">
            使用鼠标滚轮缩放，拖拽移动
          </div>
        </div>
      </div>
    </AnimatedContainer>
  )

  return (
    <div className={className} style={style}>
      {loading ? renderLoading() :
       error ? renderError() :
       !pdfUrl ? renderEmpty() :
       renderPDFPreview()}
    </div>
  )
}

export default PDFViewer