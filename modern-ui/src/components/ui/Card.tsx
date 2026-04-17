import React from 'react'
import type { CardProps } from '../../types/ui.types'

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      children,
      className = '',
      variant = 'default',
      hoverable = false,
      clickable = false,
      onClick,
      header,
      footer,
      padding = 'md',
      style,
      ...props
    },
    ref
  ) => {
    // 变体样式
    const variantStyles = {
      default: 'bg-white border border-gray-200',
      outline: 'border-2 border-gray-300 bg-transparent',
      ghost: 'bg-transparent',
    }

    // 内边距
    const paddingStyles = {
      none: '',
      sm: 'p-3',
      md: 'p-6',
      lg: 'p-8',
    }

    // 悬停效果
    const hoverStyles = hoverable
      ? 'transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5'
      : ''

    // 点击效果
    const clickableStyles = clickable
      ? 'cursor-pointer transition-all duration-200 active:scale-[0.98]'
      : ''

    // 组合所有样式
    const cardClasses = `
      rounded-xl shadow-sm
      ${variantStyles[variant]}
      ${paddingStyles[padding]}
      ${hoverStyles}
      ${clickableStyles}
      ${className}
    `.replace(/\s+/g, ' ').trim()

    // 处理点击事件
    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (clickable && onClick) {
        onClick(e)
      }
    }

    return (
      <div
        ref={ref}
        className={cardClasses}
        onClick={handleClick}
        style={style}
        {...props}
      >
        {/* 头部 */}
        {header && (
          <div className="border-b border-gray-200 pb-4 mb-4">
            {typeof header === 'string' ? (
              <h3 className="text-lg font-semibold text-gray-900">{header}</h3>
            ) : (
              header
            )}
          </div>
        )}

        {/* 内容 */}
        <div>{children}</div>

        {/* 底部 */}
        {footer && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            {typeof footer === 'string' ? (
              <p className="text-sm text-gray-600">{footer}</p>
            ) : (
              footer
            )}
          </div>
        )}
      </div>
    )
  }
)

Card.displayName = 'Card'

// 子组件：CardTitle
interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
}

export const CardTitle: React.FC<CardTitleProps> = ({
  children,
  className = '',
  as: Component = 'h3',
  ...props
}) => (
  <Component
    className={`text-xl font-bold text-gray-900 mb-2 ${className}`}
    {...props}
  >
    {children}
  </Component>
)

// 子组件：CardDescription
interface CardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

export const CardDescription: React.FC<CardDescriptionProps> = ({
  children,
  className = '',
  ...props
}) => (
  <p className={`text-gray-600 mb-4 ${className}`} {...props}>
    {children}
  </p>
)

// 子组件：CardContent
interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardContent: React.FC<CardContentProps> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`${className}`} {...props}>
    {children}
  </div>
)

// 子组件：CardFooter
interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  align?: 'left' | 'center' | 'right'
}

export const CardFooter: React.FC<CardFooterProps> = ({
  children,
  className = '',
  align = 'left',
  ...props
}) => {
  const alignStyles = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
  }

  return (
    <div
      className={`flex ${alignStyles[align]} gap-2 pt-4 border-t border-gray-200 mt-4 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export default Card