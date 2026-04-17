import React, { useState, useEffect } from 'react'
import { useProgressStore } from '../../stores/progressStore'
import Header from '../../components/layout/Header'
import SidebarProgress from '../../components/layout/SidebarProgress'
import AnimatedContainer from '../../components/ui/AnimatedContainer'
import { UploadStep, ConvertStep, ParseStep, EditStep, ExportStep } from './steps'

// 步骤定义 - 5个步骤
const steps = [
  {
    id: 'upload',
    title: '上传简历',
    description: '上传PDF格式的简历文件',
    status: 'pending' as const,
    component: UploadStep,
  },
  {
    id: 'convert',
    title: '转换为Markdown',
    description: '将PDF转换为Markdown格式',
    status: 'pending' as const,
    component: ConvertStep,
  },
  {
    id: 'parse',
    title: 'AI解析内容',
    description: '使用AI提取简历信息',
    status: 'pending' as const,
    component: ParseStep,
  },
  {
    id: 'edit',
    title: '编辑信息',
    description: '检查和修改提取的信息',
    status: 'pending' as const,
    component: EditStep,
  },
  {
    id: 'export',
    title: '导出简历',
    description: '导出为多种格式的简历',
    status: 'pending' as const,
    component: ExportStep,
  },
]

const ResumeParserPage: React.FC = () => {
  // 从store获取进度状态
  const {
    resumeParser,
    setCurrentStep,
    markStepComplete,
    markStepIncomplete,
    getProgressPercentage,
  } = useProgressStore()

  // 本地状态管理
  const [currentStep, setLocalCurrentStep] = useState(0)
  const [stepData, setStepData] = useState<Record<string, any>>({})
  const [isLoading, setIsLoading] = useState(false)

  // 初始化进度
  useEffect(() => {
    // 如果store中没有数据，初始化
    if (resumeParser.steps.length === 0) {
      // 使用默认步骤
      setCurrentStep('resumeParser', 0)
    } else {
      setLocalCurrentStep(resumeParser.currentStep)
    }
  }, [resumeParser, setCurrentStep])

  // 处理步骤变化
  const handleStepChange = (stepIndex: number) => {
    // 只能切换到已完成或当前步骤
    if (stepIndex <= resumeParser.currentStep || stepIndex === currentStep + 1) {
      setCurrentStep('resumeParser', stepIndex)
      setLocalCurrentStep(stepIndex)
    }
  }

  // 处理步骤完成
  const handleStepComplete = (data?: any) => {
    console.log(`步骤 ${currentStep} (${steps[currentStep].id}) 完成，数据:`, data)
    
    if (data) {
      setStepData(prev => ({
        ...prev,
        [steps[currentStep].id]: data,
      }))
    }

    markStepComplete('resumeParser', currentStep)

    // 如果不是最后一步，自动前进
    if (currentStep < steps.length - 1) {
      setTimeout(() => {
        const nextStep = currentStep + 1
        console.log(`自动跳转到步骤 ${nextStep}`)
        setCurrentStep('resumeParser', nextStep)
        setLocalCurrentStep(nextStep)
      }, 500)
    }
  }

  // 处理步骤回退
  const handleStepBack = () => {
    if (currentStep > 0) {
      markStepIncomplete('resumeParser', currentStep)
      handleStepChange(currentStep - 1)
    }
  }

  // 获取当前步骤组件
  const CurrentStepComponent = steps[currentStep].component
  
  // 获取进度百分比
  const progressPercentage = getProgressPercentage('resumeParser')
  
  // 调试日志
  console.log('当前步骤:', currentStep)
  console.log('步骤数据:', stepData)
  console.log('当前步骤数据:', stepData[steps[currentStep].id])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* 左侧：侧边进度栏 */}
          <div className="lg:col-span-1">
            <AnimatedContainer animation="slide-right" duration={500}>
              <SidebarProgress
                steps={steps.map(({ component, ...step }, index) => ({
                  ...step,
                  status: resumeParser.steps[index]?.status || step.status,
                }))}
                currentStepIndex={currentStep}
                title="简历解析进度"
              />
            </AnimatedContainer>

            {/* 进度统计卡片 */}
            <AnimatedContainer animation="fade" delay={100} duration={500} className="mt-6">
              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary-600 mb-2">
                    {progressPercentage}%
                  </div>
                  <div className="text-sm text-gray-600 mb-3">总体完成度</div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-1000"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>
                  <div className="mt-3 text-xs text-gray-500">
                    已完成 {resumeParser.completedSteps.filter(Boolean).length} / {steps.length} 个步骤
                  </div>
                </div>
              </div>
            </AnimatedContainer>

          </div>

          {/* 右侧：主内容区 */}
          <div className="lg:col-span-3">
            <AnimatedContainer animation="slide-left" duration={500}>
              {/* 当前步骤内容 */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                {/* 步骤标题 */}
                <div className="border-b border-gray-200 p-6 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`
                        w-10 h-10 rounded-full flex items-center justify-center
                        ${currentStep === 0 ? 'bg-blue-100 text-blue-600' :
                          currentStep === 1 ? 'bg-purple-100 text-purple-600' :
                          currentStep === 2 ? 'bg-warning-100 text-warning-600' :
                          currentStep === 3 ? 'bg-success-100 text-success-600' :
                          'bg-pink-100 text-pink-600'}
                      `}>
                        <span className="text-lg font-bold">{currentStep + 1}</span>
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">
                          {steps[currentStep].title}
                        </h2>
                        <p className="text-gray-600">
                          {steps[currentStep].description}
                        </p>
                      </div>
                    </div>
                    <div className="text-sm font-medium px-3 py-1 rounded-full bg-gray-100 text-gray-700">
                      步骤 {currentStep + 1}/{steps.length}
                    </div>
                  </div>
                </div>

                {/* 步骤内容 */}
                <div className="p-6">
                  {(() => {
                    try {
                      return (
                        <CurrentStepComponent
                          data={stepData[steps[currentStep].id]}
                          onComplete={handleStepComplete}
                          onBack={handleStepBack}
                          isLoading={isLoading}
                          setIsLoading={setIsLoading}
                          allData={stepData}
                        />
                      )
                    } catch (error) {
                      console.error('步骤组件渲染错误:', error)
                      return (
                        <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
                          <h3 className="text-lg font-semibold text-red-800 mb-2">
                            组件渲染错误
                          </h3>
                          <p className="text-red-600 text-sm mb-4">
                            {error instanceof Error ? error.message : '未知错误'}
                          </p>
                          <button
                            onClick={() => {
                              markStepIncomplete('resumeParser', currentStep)
                              handleStepChange(Math.max(0, currentStep - 1))
                            }}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                          >
                            返回上一步
                          </button>
                        </div>
                      )
                    }
                  })()}
                </div>

                {/* 步骤导航 */}
                <div className="border-t border-gray-200 p-6 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      {currentStep > 0 && (
                        <button
                          onClick={handleStepBack}
                          className="px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                          disabled={isLoading}
                        >
                          ← 返回上一步
                        </button>
                      )}
                    </div>
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => {
                          // 重置当前步骤
                          markStepIncomplete('resumeParser', currentStep)
                          setStepData(prev => {
                            const newData = { ...prev }
                            delete newData[steps[currentStep].id]
                            return newData
                          })
                        }}
                        className="px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                        disabled={isLoading}
                      >
                        重置当前步骤
                      </button>
                      {currentStep < steps.length - 1 && (
                        <button
                          onClick={() => handleStepChange(currentStep + 1)}
                          className="px-4 py-2 bg-gray-200 text-gray-700 hover:bg-gray-300 rounded-lg font-medium transition-colors"
                          disabled={isLoading || currentStep >= resumeParser.currentStep}
                        >
                          跳过此步骤 →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </AnimatedContainer>

          </div>
        </div>
      </div>
    </div>
  )
}

export default ResumeParserPage