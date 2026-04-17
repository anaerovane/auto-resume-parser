import React from 'react'
import { CheckCircle, Circle, Clock } from 'lucide-react'
import type { ProgressStep } from '../../types/ui.types'

interface SidebarProgressProps {
  steps: ProgressStep[]
  currentStepIndex: number
  title?: string
  className?: string
  style?: React.CSSProperties
}

const SidebarProgress: React.FC<SidebarProgressProps> = ({
  steps,
  currentStepIndex,
  title = '进度追踪',
  className = '',
  style = {}
}) => {
  // 获取步骤状态
  const getStepStatus = (index: number): ProgressStep['status'] => {
    if (index < currentStepIndex) return 'completed'
    if (index === currentStepIndex) return 'active'
    return 'pending'
  }

  // 获取状态图标
  const getStatusIcon = (status: ProgressStep['status'], index: number) => {
    const baseClass = 'w-5 h-5'

    switch (status) {
      case 'completed':
        return <CheckCircle className={`${baseClass} text-success-500`} />
      case 'active':
        return <Clock className={`${baseClass} text-warning-500 animate-pulse`} />
      case 'pending':
        return <Circle className={`${baseClass} text-gray-300`} />
    }
  }

  // 获取步骤颜色
  const getStepColor = (status: ProgressStep['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-success-500 border-success-500'
      case 'active':
        return 'bg-warning-500 border-warning-500'
      case 'pending':
        return 'bg-gray-300 border-gray-300'
    }
  }

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${className}`}
      style={style}
    >
      {/* 标题 */}
      <div className="mb-6">
        <h3 className="font-bold text-gray-900 text-lg mb-2">{title}</h3>
        <div className="flex items-center space-x-2">
          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-success-500 to-success-600 rounded-full transition-all duration-1000"
              style={{
                width: `${((currentStepIndex + 1) / steps.length) * 100}%`
              }}
            />
          </div>
          <span className="text-sm font-medium text-gray-700">
            {Math.round(((currentStepIndex + 1) / steps.length) * 100)}%
          </span>
        </div>
      </div>

      {/* 步骤列表 */}
      <div className="space-y-4">
        {steps.map((step, index) => {
          const status = getStepStatus(index)
          const isActive = status === 'active'
          const isCompleted = status === 'completed'

          return (
            <div
              key={step.id}
              className={`relative pl-8 transition-all duration-300 ${
                isActive ? 'scale-[1.02]' : ''
              }`}
            >
              {/* 连接线 */}
              {index > 0 && (
                <div
                  className={`absolute left-4 top-[-16px] w-0.5 h-6 ${
                    getStepStatus(index - 1) === 'completed'
                      ? 'bg-success-500'
                      : 'bg-gray-200'
                  }`}
                />
              )}

              {/* 步骤点 */}
              <div className="absolute left-0 top-0">
                <div className={`
                  relative w-8 h-8 rounded-full border-2 flex items-center justify-center
                  transition-all duration-300
                  ${getStepColor(status)}
                  ${isActive ? 'ring-4 ring-warning-100 ring-opacity-50' : ''}
                  ${isCompleted ? 'ring-2 ring-success-100 ring-opacity-50' : ''}
                `}>
                  {getStatusIcon(status, index)}

                  {/* 当前步骤的脉冲动画 */}
                  {isActive && (
                    <div className="absolute inset-0 rounded-full border-2 border-warning-500 animate-ping opacity-30" />
                  )}
                </div>
              </div>

              {/* 步骤内容 */}
              <div className={`
                p-3 rounded-lg transition-all duration-300
                ${isActive ? 'bg-warning-50 border border-warning-100' : ''}
                ${isCompleted ? 'bg-success-50 border border-success-100' : ''}
                ${status === 'pending' ? 'bg-gray-50 border border-gray-100' : ''}
              `}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className={`
                        font-semibold text-sm
                        ${isActive ? 'text-warning-800' : ''}
                        ${isCompleted ? 'text-success-800' : ''}
                        ${status === 'pending' ? 'text-gray-600' : ''}
                      `}>
                        {step.title}
                      </h4>
                      {getStatusIcon(status, index)}
                    </div>

                    <p className="text-xs text-gray-500">
                      {step.description}
                    </p>

                    {/* 当前步骤状态标签 */}
                    {isActive && (
                      <div className="mt-2 inline-flex items-center px-2 py-1 rounded-full bg-warning-100 text-warning-700 text-xs font-medium">
                        <Clock className="w-3 h-3 mr-1 animate-spin" />
                        进行中
                      </div>
                    )}

                    {isCompleted && (
                      <div className="mt-2 inline-flex items-center px-2 py-1 rounded-full bg-success-100 text-success-700 text-xs font-medium">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        已完成
                      </div>
                    )}
                  </div>

                  {/* 步骤序号 */}
                  <div className={`
                    w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                    ${isActive ? 'bg-warning-500 text-white' : ''}
                    ${isCompleted ? 'bg-success-500 text-white' : ''}
                    ${status === 'pending' ? 'bg-gray-300 text-gray-600' : ''}
                  `}>
                    {index + 1}
                  </div>
                </div>

                {/* 进度时间 */}
                <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                  <span>
                    {isCompleted ? '已完成' :
                     isActive ? '预计时间: 2-5分钟' :
                     '等待开始'}
                  </span>
                  <span>
                    {isCompleted ? '✓' :
                     isActive ? '🔄' :
                     '○'}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* 进度总结 */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-success-600">
              {steps.filter((_, idx) => getStepStatus(idx) === 'completed').length}
            </div>
            <div className="text-xs text-gray-600">已完成</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-warning-600">
              {steps.filter((_, idx) => getStepStatus(idx) === 'active').length}
            </div>
            <div className="text-xs text-gray-600">进行中</div>
          </div>
        </div>

        <div className="mt-4 text-center">
          <div className="text-sm text-gray-700">
            总计 {steps.length} 个步骤
          </div>
          <div className="text-xs text-gray-500 mt-1">
            进度自动更新，无需手动操作
          </div>
        </div>
      </div>
    </div>
  )
}

export default SidebarProgress