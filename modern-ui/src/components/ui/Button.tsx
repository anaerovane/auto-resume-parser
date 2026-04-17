import React from 'react'
import type { ButtonProps } from '../../types/ui.types'
import { Loader2 } from 'lucide-react'

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      className = '',
      variant = 'primary',
      size = 'md',
      disabled = false,
      loading = false,
      icon,
      iconPosition = 'left',
      onClick,
      type = 'button',
      fullWidth = false,
      style,
      ...props
    },
    ref
  ) => {
    // 变体样式
    const variantStyles = {
      primary:
        'bg-gradient-primary text-white hover:opacity-90 active:opacity-80 shadow-md hover:shadow-lg',
      secondary:
        'bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300 border border-gray-300',
      success:
        'bg-gradient-success text-white hover:opacity-90 active:opacity-80',
      warning:
        'bg-gradient-warning text-white hover:opacity-90 active:opacity-80',
      danger: 'bg-gradient-danger text-white hover:opacity-90 active:opacity-80',
      ghost:
        'bg-transparent text-gray-700 hover:bg-gray-50 active:bg-gray-100',
    }

    // 尺寸样式
    const sizeStyles = {
      sm: 'px-3 py-1.5 text-sm rounded-md',
      md: 'px-4 py-2 text-base rounded-lg',
      lg: 'px-6 py-3 text-lg rounded-xl',
    }

    // 禁用样式
    const disabledStyles = disabled || loading
      ? 'opacity-50 cursor-not-allowed'
      : 'cursor-pointer transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0'

    // 宽度样式
    const widthStyles = fullWidth ? 'w-full flex justify-center' : ''

    // 组合所有样式
    const buttonClasses = `
      inline-flex items-center justify-center font-medium
      focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500
      ${variantStyles[variant]}
      ${sizeStyles[size]}
      ${disabledStyles}
      ${widthStyles}
      ${className}
    `.replace(/\s+/g, ' ').trim()

    // 处理点击事件
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled || loading) return
      onClick?.(e)
    }

    // 渲染图标
    const renderIcon = () => {
      if (loading) {
        return <Loader2 className="animate-spin" size={getIconSize()} />
      }
      if (icon) {
        return React.isValidElement(icon)
          ? React.cloneElement(icon as React.ReactElement<{ size?: number }>, {
              size: getIconSize(),
            })
          : icon
      }
      return null
    }

    // 获取图标尺寸
    const getIconSize = () => {
      switch (size) {
        case 'sm': return 16
        case 'lg': return 20
        default: return 18
      }
    }

    // 获取图标间距
    const getIconSpacing = () => {
      switch (size) {
        case 'sm': return 'mr-1.5'
        case 'lg': return 'mr-3'
        default: return 'mr-2'
      }
    }

    return (
      <button
        ref={ref}
        type={type}
        className={buttonClasses}
        onClick={handleClick}
        disabled={disabled || loading}
        style={style}
        {...props}
      >
        {iconPosition === 'left' && renderIcon() && (
          <span className={`${loading ? '' : getIconSpacing()}`}>
            {renderIcon()}
          </span>
        )}
        {children}
        {iconPosition === 'right' && renderIcon() && (
          <span className={`ml-2 ${loading ? 'hidden' : ''}`}>
            {renderIcon()}
          </span>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'

export default Button