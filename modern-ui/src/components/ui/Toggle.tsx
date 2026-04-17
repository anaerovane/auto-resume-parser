import React from 'react'
import { Check, X } from 'lucide-react'

export interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'primary' | 'success' | 'warning' | 'danger'
  label?: string
  description?: string
  className?: string
}

const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  size = 'md',
  variant = 'primary',
  label,
  description,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-8 h-4',
    md: 'w-12 h-6',
    lg: 'w-16 h-8',
  }

  const knobSizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-5 h-5',
    lg: 'w-7 h-7',
  }

  const variantClasses = {
    primary: checked ? 'bg-primary-500' : 'bg-gray-300',
    success: checked ? 'bg-success-500' : 'bg-gray-300',
    warning: checked ? 'bg-warning-500' : 'bg-gray-300',
    danger: checked ? 'bg-danger-500' : 'bg-gray-300',
  }

  const knobVariantClasses = {
    primary: checked ? 'bg-primary-100' : 'bg-gray-100',
    success: checked ? 'bg-success-100' : 'bg-gray-100',
    warning: checked ? 'bg-warning-100' : 'bg-gray-100',
    danger: checked ? 'bg-danger-100' : 'bg-gray-100',
  }

  const iconSize = {
    sm: 8,
    md: 12,
    lg: 16,
  }

  const handleToggle = () => {
    if (!disabled) {
      onChange(!checked)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      handleToggle()
    }
  }

  return (
    <div className={`flex items-start ${className}`}>
      <div className="flex items-center">
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          className={`
            relative inline-flex items-center rounded-full transition-all duration-300
            ${sizeClasses[size]}
            ${variantClasses[variant]}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:opacity-90'}
            focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500
          `}
          tabIndex={disabled ? -1 : 0}
        >
          {/* 背景轨道 */}
          <span className="sr-only">Toggle</span>

          {/* 开关旋钮 */}
          <span
            className={`
              absolute transform transition-all duration-300 rounded-full
              ${knobSizeClasses[size]}
              ${knobVariantClasses[variant]}
              ${checked
                ? size === 'sm' ? 'translate-x-5' :
                  size === 'md' ? 'translate-x-6' :
                  'translate-x-9'
                : 'translate-x-1'
              }
              flex items-center justify-center
              shadow-sm
            `}
          >
            {/* 图标 */}
            {checked ? (
              <Check
                className={`
                  ${variant === 'primary' ? 'text-primary-600' :
                    variant === 'success' ? 'text-success-600' :
                    variant === 'warning' ? 'text-warning-600' :
                    'text-danger-600'
                  }
                `}
                size={iconSize[size] * 0.6}
              />
            ) : (
              <X
                className="text-gray-500"
                size={iconSize[size] * 0.6}
              />
            )}
          </span>
        </button>

        {/* 标签和描述 */}
        {(label || description) && (
          <div className="ml-3">
            {label && (
              <label
                onClick={handleToggle}
                className={`
                  text-sm font-medium cursor-pointer select-none
                  ${disabled ? 'text-gray-400' : 'text-gray-900'}
                `}
              >
                {label}
              </label>
            )}
            {description && (
              <p className={`text-xs ${disabled ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
                {description}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Toggle