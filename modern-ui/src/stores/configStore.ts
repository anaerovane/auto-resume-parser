import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LLMConfig, MineruConfig, AppConfig } from '../types/api.types'

interface ConfigState {
  // 配置数据
  llmConfig: LLMConfig
  mineruConfig: MineruConfig
  isLoaded: boolean
  isLoading: boolean
  error: string | null

  // 操作方法
  updateLLMConfig: (config: Partial<LLMConfig>) => void
  updateMineruConfig: (config: Partial<MineruConfig>) => void
  loadConfig: () => Promise<void>
  saveConfig: () => Promise<void>
  resetConfig: () => void
  validateConfig: () => { isValid: boolean; errors: string[] }
}

// 默认配置 - 从后端config.json加载
const defaultLLMConfig: LLMConfig = {
  endpoint: '',
  apiKey: '',
  model: '',
}

const defaultMineruConfig: MineruConfig = {
  baseUrl: 'https://mineru.net/api/v4',
  token: '',
  mode: 'v1',
}

export const useConfigStore = create<ConfigState>()(
  persist(
    (set, get) => ({
      // 初始状态
      llmConfig: defaultLLMConfig,
      mineruConfig: defaultMineruConfig,
      isLoaded: false,
      isLoading: false,
      error: null,

      // 更新LLM配置
      updateLLMConfig: (config) => {
        set((state) => ({
          llmConfig: { ...state.llmConfig, ...config },
        }))
      },

      // 更新Mineru配置
      updateMineruConfig: (config) => {
        set((state) => ({
          mineruConfig: { ...state.mineruConfig, ...config },
        }))
      },

      // 加载配置（从本地存储或API）
      loadConfig: async () => {
        set({ isLoading: true, error: null })

        try {
          // 这里可以添加从API加载配置的逻辑
          // 暂时使用本地存储的配置
          console.log('加载配置...')

          set({ isLoading: false, isLoaded: true })
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : '加载配置失败',
          })
        }
      },

      // 保存配置（到本地存储或API）
      saveConfig: async () => {
        set({ isLoading: true, error: null })

        try {
          const { llmConfig, mineruConfig } = get()

          // 验证配置
          const validation = get().validateConfig()
          if (!validation.isValid) {
            throw new Error(validation.errors.join(', '))
          }

          // 这里可以添加保存到API的逻辑
          console.log('保存配置:', { llmConfig, mineruConfig })

          set({ isLoading: false })
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : '保存配置失败'
          set({ isLoading: false, error: errorMessage })
        }
      },

      // 重置配置为默认值
      resetConfig: () => {
        set({
          llmConfig: defaultLLMConfig,
          mineruConfig: defaultMineruConfig,
          error: null,
        })
      },

      // 验证配置
      validateConfig: () => {
        const { llmConfig, mineruConfig } = get()
        const errors: string[] = []

        // 验证LLM配置
        if (!llmConfig.endpoint) {
          errors.push('LLM API端点不能为空')
        }
        if (!llmConfig.apiKey) {
          errors.push('LLM API密钥不能为空')
        }
        if (!llmConfig.model) {
          errors.push('LLM模型不能为空')
        }

        // 验证Mineru配置
        if (!mineruConfig.baseUrl) {
          errors.push('Mineru API地址不能为空')
        }
        if (!mineruConfig.token) {
          errors.push('Mineru令牌不能为空')
        }
        if (!['v1', 'v4'].includes(mineruConfig.mode)) {
          errors.push('Mineru模式必须是v1或v4')
        }

        return {
          isValid: errors.length === 0,
          errors,
        }
      },
    }),
    {
      name: 'resume-parser-config', // 本地存储的key
      partialize: (state) => ({
        llmConfig: state.llmConfig,
        mineruConfig: state.mineruConfig,
      }),
    }
  )
)

// 导出便捷方法
export const getLLMConfig = () => useConfigStore.getState().llmConfig
export const getMineruConfig = () => useConfigStore.getState().mineruConfig
export const isConfigValid = () => useConfigStore.getState().validateConfig().isValid