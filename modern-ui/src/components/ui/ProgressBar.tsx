import React from 'react'
import type { ProgressBarProps } from '../../types/ui.types'

const ProgressBar = React.forwardRef<HTMLDivElement, ProgressBarProps>(
  (
    {
      value,
      max = 100,
      showValue = true,
      variant = 'primary',
      size = 'md',
      animated = false,
      striped = false,
      className = '',
      style,
      ...props
    },
    ref
  ) => {
    // 确保value在0-100范围内
    const normalizedValue = Math.min(Math.max(value, 0), max)
    const percentage = (normalizedValue / max) * 100

    // 变体样式
    const variantStyles = {
      primary: 'bg-primary-500',
      success: 'bg-success-500',
      warning: 'bg-warning-500',
      danger: 'bg-danger-500',
    }

    // 尺寸样式
    const sizeStyles = {
      sm: 'h-1.5 text-xs',
      md: 'h-2.5 text-sm',
      lg: 'h-4 text-base',
    }

    // 动画样式
    const animationStyles = animated ? 'animate-progress-fill' : ''
    const stripedStyles = striped ? 'progress-striped' : ''

    // 组合进度条样式
    const progressBarClasses = `
      rounded-full transition-all duration-500 ease-out
      ${variantStyles[variant]}
      ${animationStyles}
      ${stripedStyles}
    `.replace(/\s+/g, ' ').trim()

    // 组合容器样式
    const containerClasses = `
      w-full bg-gray-200 rounded-full overflow-hidden
      ${sizeStyles[size]}
      ${className}
    `.replace(/\s+/g, ' ').trim()

    // 渲染数值显示
    const renderValue = () => {
      if (!showValue) return null

      const valueText = `${Math.round(percentage)}%`

      // 根据进度条宽度决定数值显示位置
      if (percentage > 50) {
        return (
          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white font-medium">
            {valueText}
          </span>
        )
      } else {
        return (
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-700 font-medium">
            {valueText}
          </span>
        )
      }
    }

    return (
      <div
        ref={ref}
        className={containerClasses}
        style={style}
        role="progressbar"
        aria-valuenow={normalizedValue}
        aria-valuemin={0}
        aria-valuemax={max}
        {...props}
      >
        <div className="relative w-full h-full">
          {/* 进度条背景 */}
          <div className="absolute inset-0 bg-gray-200 rounded-full"></div>

          {/* 进度条填充 */}
          <div
            className={`${progressBarClasses} h-full rounded-full`}
            style={{ width: `${percentage}%` }}
          >
            {/* 条纹效果 */}
            {striped && (
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer"></div>
            )}
          </div>

          {/* 数值显示 */}
          {renderValue()}
        </div>
      </div>
    )
  }
)

ProgressBar.displayName = 'ProgressBar'

export default ProgressBar