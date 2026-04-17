import React, { useState } from 'react'
import { ChevronDown, ChevronUp, CheckCircle, Circle, Clock } from 'lucide-react'
import type { ProgressStep, ProgressTrackerProps as BaseProgressTrackerProps } from '../../types/ui.types'

interface ProgressTrackerProps extends BaseProgressTrackerProps {
  title?: string
}

const ProgressTracker = ({
  steps,
  currentStep: _currentStep,
  onStepChange,
  collapsible = true,
  title = '流程进度',
  variant: _variant = 'horizontal',
  showConnectors: _showConnectors = true,
  className = '',
  style = {}
}: ProgressTrackerProps) => {
  // 暂时忽略 variant 和 showConnectors 参数，使用垂直布局
  const [collapsedSteps, setCollapsedSteps] = useState<Set<number>>(new Set())

  const toggleStep = (index: number) => {
    if (!collapsible) return

    const newCollapsed = new Set(collapsedSteps)
    if (newCollapsed.has(index)) {
      newCollapsed.delete(index)
    } else {
      newCollapsed.add(index)
    }
    setCollapsedSteps(newCollapsed)
  }

  const getStatusIcon = (status: ProgressStep['status'], _index: number) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-success-500" />
      case 'active':
        return <Clock className="w-5 h-5 text-warning-500 animate-pulse" />
      case 'pending':
        return <Circle className="w-5 h-5 text-gray-300" />
    }
  }

  const getStepColor = (status: ProgressStep['status']) => {
    switch (status) {
      case 'completed':
        return 'border-success-500 bg-success-50 text-success-700'
      case 'active':
        return 'border-warning-500 bg-warning-50 text-warning-700'
      case 'pending':
        return 'border-gray-200 bg-gray-50 text-gray-500'
    }
  }

  return (
    <div className={`bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden ${className}`} style={style}>
      {/* 标题栏 */}
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold">✓</span>
          </div>
          <div>
            <h3 className="font-bold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500">进行中步骤展开，已完成步骤可折叠</p>
          </div>
        </div>
        {collapsible && (
          <button
            className="text-sm text-gray-600 hover:text-gray-900 flex items-center space-x-1"
            onClick={() => {
              if (collapsedSteps.size === steps.length) {
                setCollapsedSteps(new Set())
              } else {
                setCollapsedSteps(new Set(steps.map((_, i) => i)))
              }
            }}
          >
            <span>{collapsedSteps.size === steps.length ? '全部展开' : '全部折叠'}</span>
          </button>
        )}
      </div>

      {/* 步骤列表 */}
      <div className="divide-y divide-gray-100">
        {steps.map((step, index) => {
          const isCollapsed = collapsedSteps.has(index) && step.status !== 'active'
          const isClickable = step.status !== 'pending' && onStepChange

          return (
            <div
              key={step.id}
              className={`transition-all duration-300 ${isCollapsed ? '' : 'bg-white'}`}
            >
              {/* 步骤头部 */}
              <div
                className={`px-6 py-4 flex items-center justify-between cursor-pointer transition-all duration-300 hover:bg-gray-50 ${
                  isClickable ? 'hover:bg-gray-50' : 'cursor-default'
                }`}
                onClick={() => {
                  if (isClickable && onStepChange) {
                    onStepChange(index)
                  } else if (collapsible) {
                    toggleStep(index)
                  }
                }}
              >
                <div className="flex items-center space-x-4">
                  {/* 步骤序号 */}
                  <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold transition-all duration-300 ${getStepColor(step.status)}`}>
                    {step.status === 'completed' ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>

                  {/* 步骤信息 */}
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className={`font-semibold ${step.status === 'active' ? 'text-gray-900' : 'text-gray-700'}`}>
                        {step.title}
                      </h4>
                      {getStatusIcon(step.status, index)}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{step.description}</p>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex items-center space-x-2">
                  {collapsible && step.status !== 'active' && (
                    <button
                      className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleStep(index)
                      }}
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-5 h-5 text-gray-500" />
                      ) : (
                        <ChevronUp className="w-5 h-5 text-gray-500" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* 步骤内容 */}
              {!isCollapsed && step.component && (
                <div className="px-6 pb-4 animate-step-transition">
                  <div className="pl-14 border-l-2 border-gray-200 ml-4">
                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      {typeof step.component === 'function' ? React.createElement(step.component as React.ComponentType) : step.component}
                    </div>
                  </div>
                </div>
              )}

              {/* 连接线 */}
              {index < steps.length - 1 && (
                <div className="px-6">
                  <div className="pl-14">
                    <div className="h-6 border-l-2 border-gray-200 border-dashed ml-4"></div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 进度总结 */}
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-success-500 rounded-full"></div>
            <span className="text-sm text-gray-600">
              已完成：{steps.filter(s => s.status === 'completed').length} / {steps.length}
            </span>
          </div>
          <div className="flex items-center space-xFor-2">
            <div className="w-2 h-2 bg-warning-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600">
              进行中：{steps.filter(s => s.status === 'active').length}
            </span>
          </div>
        </div>
        {/* 进度条 */}
        <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-1000 progress-animation"
            style={{
              width: `${(steps.filter(s => s.status === 'completed').length / steps.length) * 100}%`
            }}
          ></div>
        </div>
      </div>
    </div>
  )
}

export default ProgressTracker