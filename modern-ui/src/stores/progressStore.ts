import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ProgressStep } from '../types/ui.types'

interface PageProgress {
  currentStep: number
  completedSteps: boolean[]
  steps: ProgressStep[]
  lastUpdated: string
}

interface ProgressStateData {
  // 各页面进度状态
  resumeParser: PageProgress
  resumeAI: PageProgress
  resumeScreening: PageProgress
  settings: PageProgress
}

interface ProgressStore extends ProgressStateData {
  // 操作方法
  setCurrentStep: (page: keyof ProgressStateData, stepIndex: number) => void
  markStepComplete: (page: keyof ProgressStateData, stepIndex: number) => void
  markStepIncomplete: (page: keyof ProgressStateData, stepIndex: number) => void
  resetProgress: (page: keyof ProgressStateData) => void
  getProgressPercentage: (page: keyof ProgressStateData) => number
  updateStepStatus: (page: keyof ProgressStateData, stepIndex: number, status: ProgressStep['status']) => void
  updateStepTitle: (page: keyof ProgressStateData, stepIndex: number, title: string) => void
  updateStepDescription: (page: keyof ProgressStateData, stepIndex: number, description: string) => void
  addStep: (page: keyof ProgressStateData, step: ProgressStep) => void
  removeStep: (page: keyof ProgressStateData, stepIndex: number) => void
  reorderSteps: (page: keyof ProgressStateData, stepIndices: number[]) => void
}

// 简历结构化页面步骤
const resumeParserSteps: ProgressStep[] = [
  {
    id: 'upload',
    title: '上传简历',
    description: '上传PDF格式的简历文件',
    status: 'pending',
  },
  {
    id: 'parse',
    title: '解析内容',
    description: 'AI解析简历内容并提取信息',
    status: 'pending',
  },
  {
    id: 'edit',
    title: '编辑信息',
    description: '检查和修改提取的信息',
    status: 'pending',
  },
  {
    id: 'export',
    title: '导出简历',
    description: '导出为多种格式的简历',
    status: 'pending',
  },
]

// AI生成简历页面步骤
const resumeAISteps: ProgressStep[] = [
  {
    id: 'personal',
    title: '个人信息',
    description: '填写基本个人信息',
    status: 'pending',
  },
  {
    id: 'education',
    title: '教育背景',
    description: '填写教育经历',
    status: 'pending',
  },
  {
    id: 'work',
    title: '工作经历',
    description: '填写工作经历',
    status: 'pending',
  },
  {
    id: 'skills',
    title: '技能特长',
    description: '填写专业技能',
    status: 'pending',
  },
  {
    id: 'projects',
    title: '项目经历',
    description: '填写项目经验',
    status: 'pending',
  },
]

// 简历筛选页面步骤
const resumeScreeningSteps: ProgressStep[] = [
  {
    id: 'setup',
    title: '设置要求',
    description: '设置岗位要求和描述',
    status: 'pending',
  },
  {
    id: 'upload',
    title: '上传简历',
    description: '上传多个简历文件',
    status: 'pending',
  },
  {
    id: 'analysis',
    title: 'AI分析',
    description: 'AI分析简历匹配度',
    status: 'pending',
  },
  {
    id: 'results',
    title: '查看结果',
    description: '查看候选人排名和详情',
    status: 'pending',
  },
]

// 设置页面步骤
const settingsSteps: ProgressStep[] = [
  {
    id: 'api',
    title: 'API配置',
    description: '配置LLM和MinerU API',
    status: 'pending',
  },
  {
    id: 'templates',
    title: '模板管理',
    description: '管理简历模板',
    status: 'pending',
  },
  {
    id: 'appearance',
    title: '外观设置',
    description: '自定义界面外观',
    status: 'pending',
  },
  {
    id: 'system',
    title: '系统设置',
    description: '系统级配置',
    status: 'pending',
  },
]

// 创建页面进度对象
const createPageProgress = (steps: ProgressStep[]): PageProgress => ({
  currentStep: 0,
  completedSteps: new Array(steps.length).fill(false),
  steps,
  lastUpdated: new Date().toISOString(),
})

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set, get) => ({
      // 初始状态
      resumeParser: createPageProgress(resumeParserSteps),
      resumeAI: createPageProgress(resumeAISteps),
      resumeScreening: createPageProgress(resumeScreeningSteps),
      settings: createPageProgress(settingsSteps),

      // 设置当前步骤
      setCurrentStep: (page, stepIndex) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndex < 0 || stepIndex >= pageProgress.steps.length) {
            return state
          }

          // 更新步骤状态
          const steps = pageProgress.steps.map((step, index) => ({
            ...step,
            status:
              index === stepIndex
                ? 'active'
                : index < stepIndex
                ? 'completed'
                : 'pending',
          }))

          return {
            ...state,
            [page]: {
              ...pageProgress,
              currentStep: stepIndex,
              steps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 标记步骤为完成
      markStepComplete: (page, stepIndex) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndex < 0 || stepIndex >= pageProgress.steps.length) {
            return state
          }

          const completedSteps = [...pageProgress.completedSteps]
          completedSteps[stepIndex] = true

          const steps = pageProgress.steps.map((step, index) =>
            index === stepIndex ? { ...step, status: 'completed' } : step
          )

          // 如果完成了当前步骤，自动前进到下一步
          let currentStep = pageProgress.currentStep
          if (stepIndex === currentStep && currentStep < steps.length - 1) {
            currentStep++
            steps[currentStep] = { ...steps[currentStep], status: 'active' }
          }

          return {
            [page]: {
              ...pageProgress,
              currentStep,
              completedSteps,
              steps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 标记步骤为未完成
      markStepIncomplete: (page, stepIndex) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndex < 0 || stepIndex >= pageProgress.steps.length) {
            return state
          }

          const completedSteps = [...pageProgress.completedSteps]
          completedSteps[stepIndex] = false

          const steps = pageProgress.steps.map((step, index) =>
            index === stepIndex ? { ...step, status: 'pending' } : step
          )

          return {
            [page]: {
              ...pageProgress,
              completedSteps,
              steps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 重置进度
      resetProgress: (page) => {
        set((state) => {
          const pageProgress = state[page]
          const steps = pageProgress.steps.map((step) => ({
            ...step,
            status: 'pending',
          }))

          return {
            [page]: {
              currentStep: 0,
              completedSteps: new Array(steps.length).fill(false),
              steps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 获取进度百分比
      getProgressPercentage: (page) => {
        const pageProgress = get()[page]
        const completedCount = pageProgress.completedSteps.filter(Boolean).length
        const totalSteps = pageProgress.steps.length
        return totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0
      },

      // 更新步骤状态
      updateStepStatus: (page, stepIndex, status) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndex < 0 || stepIndex >= pageProgress.steps.length) {
            return state
          }

          const steps = pageProgress.steps.map((step, index) =>
            index === stepIndex ? { ...step, status } : step
          )

          // 如果状态变为completed，更新completedSteps
          let completedSteps = pageProgress.completedSteps
          if (status === 'completed') {
            completedSteps = [...completedSteps]
            completedSteps[stepIndex] = true
          } else if (status === 'pending') {
            completedSteps = [...completedSteps]
            completedSteps[stepIndex] = false
          }

          return {
            [page]: {
              ...pageProgress,
              steps,
              completedSteps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 更新步骤标题
      updateStepTitle: (page, stepIndex, title) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndex < 0 || stepIndex >= pageProgress.steps.length) {
            return state
          }

          const steps = pageProgress.steps.map((step, index) =>
            index === stepIndex ? { ...step, title } : step
          )

          return {
            [page]: {
              ...pageProgress,
              steps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 更新步骤描述
      updateStepDescription: (page, stepIndex, description) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndex < 0 || stepIndex >= pageProgress.steps.length) {
            return state
          }

          const steps = pageProgress.steps.map((step, index) =>
            index === stepIndex ? { ...step, description } : step
          )

          return {
            [page]: {
              ...pageProgress,
              steps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 添加步骤
      addStep: (page, step) => {
        set((state) => {
          const pageProgress = state[page]
          const steps = [...pageProgress.steps, step]
          const completedSteps = [...pageProgress.completedSteps, false]

          return {
            [page]: {
              ...pageProgress,
              steps,
              completedSteps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 删除步骤
      removeStep: (page, stepIndex) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndex < 0 || stepIndex >= pageProgress.steps.length) {
            return state
          }

          const steps = pageProgress.steps.filter((_, index) => index !== stepIndex)
          const completedSteps = pageProgress.completedSteps.filter(
            (_, index) => index !== stepIndex
          )

          // 调整当前步骤
          let currentStep = pageProgress.currentStep
          if (stepIndex <= currentStep && currentStep > 0) {
            currentStep--
          } else if (currentStep >= steps.length) {
            currentStep = steps.length - 1
          }

          return {
            [page]: {
              ...pageProgress,
              currentStep,
              steps,
              completedSteps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },

      // 重新排序步骤
      reorderSteps: (page, stepIndices) => {
        set((state) => {
          const pageProgress = state[page]
          if (stepIndices.length !== pageProgress.steps.length) {
            return state
          }

          // 根据新顺序重新排列步骤和完成状态
          const steps = stepIndices.map((index) => pageProgress.steps[index])
          const completedSteps = stepIndices.map((index) => pageProgress.completedSteps[index])

          // 更新当前步骤位置
          const currentStep = stepIndices.indexOf(pageProgress.currentStep)

          return {
            [page]: {
              ...pageProgress,
              currentStep: currentStep !== -1 ? currentStep : 0,
              steps,
              completedSteps,
              lastUpdated: new Date().toISOString(),
            },
          }
        })
      },
    }),
    {
      name: 'resume-parser-progress',
      partialize: (state) => ({
        resumeParser: state.resumeParser,
        resumeAI: state.resumeAI,
        resumeScreening: state.resumeScreening,
        settings: state.settings,
      }),
    }
  )
)

// 导出便捷方法
export const getPageProgress = (page: keyof ProgressState) => useProgressStore.getState()[page]
export const getCurrentStep = (page: keyof ProgressState) =>
  useProgressStore.getState()[page].currentStep
export const getProgressPercentage = (page: keyof ProgressState) =>
  useProgressStore.getState().getProgressPercentage(page)