import React, { useState, useRef, useEffect } from 'react'
import type { CollapsibleSectionProps } from '../../types/ui.types'
import { ChevronDown, ChevronRight } from 'lucide-react'

const CollapsibleSection = React.forwardRef<HTMLDivElement, CollapsibleSectionProps>(
  (
    {
      title,
      defaultCollapsed = false,
      showToggle = true,
      onToggle,
      header,
      icon,
      bordered = true,
      className = '',
      style,
      children,
      ...props
    },
    ref
  ) => {
    const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed)
    const [contentHeight, setContentHeight] = useState<number | 'auto'>(0)
    const contentRef = useRef<HTMLDivElement>(null)

    // 更新内容高度
    useEffect(() => {
      if (contentRef.current) {
        if (isCollapsed) {
          setContentHeight(0)
        } else {
          setContentHeight(contentRef.current.scrollHeight)
        }
      }
    }, [isCollapsed, children])

    // 处理切换
    const handleToggle = () => {
      const newCollapsed = !isCollapsed
      setIsCollapsed(newCollapsed)
      onToggle?.(newCollapsed)
    }

    // 边框样式
    const borderStyles = bordered
      ? 'border border-gray-200 rounded-lg'
      : ''

    // 标题样式
    const headerClasses = `
      flex items-center justify-between p-4 cursor-pointer
      transition-all duration-300 ease-out
      ${isCollapsed ? '' : 'bg-gray-50'}
      hover:bg-gray-50
      ${borderStyles}
    `.replace(/\s+/g, ' ').trim()

    // 内容容器样式
    const contentContainerClasses = `
      overflow-hidden transition-all duration-500 ease-out
      ${borderStyles ? 'border-t border-gray-200' : ''}
    `.replace(/\s+/g, ' ').trim()

    // 内容样式
    const contentClasses = `
      p-4
      ${isCollapsed ? 'opacity-0' : 'opacity-100 transition-opacity duration-300 delay-150'}
    `.replace(/\s+/g, ' ').trim()

    // 渲染图标
    const renderIcon = () => {
      if (icon) {
        return React.isValidElement(icon)
          ? React.cloneElement(icon as React.ReactElement<{ className?: string }>, {
              className: 'w-5 h-5 text-gray-500',
            })
          : icon
      }
      return null
    }

    // 渲染自定义标题
    const renderHeader = () => {
      if (header) {
        return typeof header === 'string' ? (
          <h3 className="text-lg font-semibold text-gray-900">{header}</h3>
        ) : (
          header
        )
      }

      return (
        <div className="flex items-center gap-3">
          {/* 图标 */}
          {renderIcon() && (
            <div className="flex-shrink-0">
              {renderIcon()}
            </div>
          )}

          {/* 标题 */}
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          </div>

          {/* 切换按钮 */}
          {showToggle && (
            <div className={`flex-shrink-0 transition-transform duration-300 ${isCollapsed ? '' : 'rotate-180'}`}>
              <ChevronDown className="w-5 h-5 text-gray-500" />
            </div>
          )}
        </div>
      )
    }

    return (
      <div
        ref={ref}
        className={`${className}`}
        style={style}
        {...props}
      >
        {/* 标题区域 */}
        <div
          className={headerClasses}
          onClick={handleToggle}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleToggle()
            }
          }}
        >
          {renderHeader()}
        </div>

        {/* 内容区域 */}
        <div
          className={contentContainerClasses}
          style={{
            height: isCollapsed ? 0 : contentHeight,
          }}
        >
          <div
            ref={contentRef}
            className={contentClasses}
          >
            {children}
          </div>
        </div>
      </div>
    )
  }
)

CollapsibleSection.displayName = 'CollapsibleSection'

export default CollapsibleSection