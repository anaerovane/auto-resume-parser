import React from 'react'
import type { InputProps } from '../../types/ui.types'
import { AlertCircle, CheckCircle } from 'lucide-react'

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = '',
      type = 'text',
      placeholder,
      value,
      defaultValue,
      onChange,
      onFocus,
      onBlur,
      disabled = false,
      readonly = false,
      error = false,
      success = false,
      prefix,
      suffix,
      size = 'md',
      onEnter,
      style,
      ...props
    },
    ref
  ) => {
    // 尺寸样式
    const sizeStyles = {
      sm: 'px-2.5 py-1.5 text-sm rounded',
      md: 'px-3 py-2 text-base rounded-md',
      lg: 'px-4 py-3 text-lg rounded-lg',
    }

    // 状态样式
    const stateStyles = {
      default:
        'border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-200',
      error:
        'border-danger-500 focus:border-danger-500 focus:ring-2 focus:ring-danger-200',
      success:
        'border-success-500 focus:border-success-500 focus:ring-2 focus:ring-success-200',
      disabled: 'bg-gray-100 text-gray-500 cursor-not-allowed',
      readonly: 'bg-gray-50 text-gray-700',
    }

    // 确定当前状态
    let currentState: keyof typeof stateStyles = 'default'
    if (disabled) currentState = 'disabled'
    else if (readonly) currentState = 'readonly'
    else if (error) currentState = 'error'
    else if (success) currentState = 'success'

    // 组合所有样式
    const inputClasses = `
      w-full border
      focus:outline-none
      transition-all duration-300
      ${sizeStyles[size]}
      ${stateStyles[currentState as keyof typeof stateStyles]}
      ${disabled ? stateStyles.disabled : ''}
      ${readonly ? stateStyles.readonly : ''}
      ${className}
    `.replace(/\s+/g, ' ').trim()

    // 处理变化事件
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled || readonly) return
      onChange?.(e.target.value, e)
    }

    // 处理按键事件
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && onEnter) {
        e.preventDefault()
        onEnter(e.currentTarget.value)
      }
    }

    // 获取错误消息
    const getErrorMessage = () => {
      if (typeof error === 'string') return error
      return null
    }

    const errorMessage = getErrorMessage()

    return (
      <div className="w-full">
        <div className="relative flex items-center">
          {/* 前缀 */}
          {prefix && (
            <div className="absolute left-3 flex items-center text-gray-500">
              {prefix}
            </div>
          )}

          {/* 输入框 */}
          <input
            ref={ref}
            type={type}
            className={`
              ${inputClasses}
              ${prefix ? 'pl-10' : ''}
              ${suffix ? 'pr-10' : ''}
              ${errorMessage ? 'pr-10' : ''}
            `}
            placeholder={placeholder}
            value={value}
            defaultValue={defaultValue}
            onChange={handleChange}
            onFocus={onFocus}
            onBlur={onBlur}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            readOnly={readonly}
            style={style}
            {...props}
          />

          {/* 后缀 */}
          {suffix && (
            <div className="absolute right-3 flex items-center text-gray-500">
              {suffix}
            </div>
          )}

          {/* 状态图标 */}
          {errorMessage && (
            <div className="absolute right-3 flex items-center text-danger-500">
              <AlertCircle size={18} />
            </div>
          )}
          {success && !errorMessage && (
            <div className="absolute right-3 flex items-center text-success-500">
              <CheckCircle size={18} />
            </div>
          )}
        </div>

        {/* 错误消息 */}
        {errorMessage && (
          <p className="mt-1 text-sm text-danger-600 flex items-center">
            <AlertCircle size={14} className="mr-1" />
            {errorMessage}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export default Input