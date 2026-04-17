import React, { useEffect, useState } from 'react'

interface AnimatedContainerProps {
  children: React.ReactNode
  animation?: 'fade' | 'slide-up' | 'slide-down' | 'slide-left' | 'slide-right' | 'scale' | 'bounce' | 'shake'
  delay?: number // 毫秒
  duration?: number // 毫秒
  threshold?: number // 视口阈值 (0-1)
  triggerOnce?: boolean // 只触发一次
  className?: string
  style?: React.CSSProperties
  onAnimationStart?: () => void
  onAnimationEnd?: () => void
}

const AnimatedContainer: React.FC<AnimatedContainerProps> = ({
  children,
  animation = 'fade',
  delay = 0,
  duration = 500,
  threshold = 0.1,
  triggerOnce = true,
  className = '',
  style,
  onAnimationStart,
  onAnimationEnd,
}) => {
  const [isVisible, setIsVisible] = useState(false)
  const [hasAnimated, setHasAnimated] = useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  // 动画类映射
  const animationClasses = {
    'fade': {
      base: 'transition-all',
      hidden: 'opacity-0',
      visible: 'opacity-100',
    },
    'slide-up': {
      base: 'transition-all',
      hidden: 'opacity-0 translate-y-8',
      visible: 'opacity-100 translate-y-0',
    },
    'slide-down': {
      base: 'transition-all',
      hidden: 'opacity-0 -translate-y-8',
      visible: 'opacity-100 translate-y-0',
    },
    'slide-left': {
      base: 'transition-all',
      hidden: 'opacity-0 translate-x-8',
      visible: 'opacity-100 translate-x-0',
    },
    'slide-right': {
      base: 'transition-all',
      hidden: 'opacity-0 -translate-x-8',
      visible: 'opacity-100 translate-x-0',
    },
    'scale': {
      base: 'transition-all',
      hidden: 'opacity-0 scale-95',
      visible: 'opacity-100 scale-100',
    },
    'bounce': {
      base: 'animate-bounce',
      hidden: 'opacity-0',
      visible: 'opacity-100',
    },
    'shake': {
      base: 'animate-pulse',
      hidden: 'opacity-0',
      visible: 'opacity-100',
    },
  }

  const animConfig = animationClasses[animation]

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const timer = setTimeout(() => {
              setIsVisible(true)
              onAnimationStart?.()

              // 动画结束后调用回调
              const endTimer = setTimeout(() => {
                onAnimationEnd?.()
              }, duration)

              return () => clearTimeout(endTimer)
            }, delay)

            if (triggerOnce) {
              setHasAnimated(true)
            }

            return () => clearTimeout(timer)
          } else if (!triggerOnce) {
            setIsVisible(false)
          }
        })
      },
      {
        threshold,
        rootMargin: '50px',
      }
    )

    if (containerRef.current) {
      observer.observe(containerRef.current)
    }

    return () => {
      if (containerRef.current) {
        observer.unobserve(containerRef.current)
      }
    }
  }, [delay, duration, threshold, triggerOnce, onAnimationStart, onAnimationEnd])

  // 如果已经动画过且triggerOnce为true，则直接显示
  const shouldShow = triggerOnce ? (hasAnimated ? true : isVisible) : isVisible

  // 组合样式
  const containerClasses = `
    ${animConfig.base}
    ${shouldShow ? animConfig.visible : animConfig.hidden}
    ${className}
  `.replace(/\s+/g, ' ').trim()

  const containerStyle = {
    transitionDuration: `${duration}ms`,
    transitionDelay: `${delay}ms`,
    ...style,
  }

  return (
    <div
      ref={containerRef}
      className={containerClasses}
      style={containerStyle}
    >
      {children}
    </div>
  )
}

export default AnimatedContainer