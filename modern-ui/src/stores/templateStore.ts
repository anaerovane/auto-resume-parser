import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ResumeTemplate, TemplateSection, TemplateField } from '../types/resume.types'
import defaultTemplate from '../assets/prompts/resume_template.json'

interface TemplateState {
  // 模板数据
  currentTemplate: ResumeTemplate
  customTemplates: ResumeTemplate[]
  isLoading: boolean
  error: string | null
  lastModified: string

  // 操作方法
  updateTemplate: (template: Partial<ResumeTemplate>) => void
  addSection: (section: TemplateSection) => void
  updateSection: (sectionId: string, updates: Partial<TemplateSection>) => void
  removeSection: (sectionId: string) => void
  reorderSections: (sectionIds: string[]) => void
  addField: (sectionId: string, field: TemplateField) => void
  updateField: (sectionId: string, fieldId: string, updates: Partial<TemplateField>) => void
  removeField: (sectionId: string, fieldId: string) => void
  saveTemplate: () => Promise<void>
  loadTemplate: (templateId?: string) => Promise<void>
  resetTemplate: () => void
  exportTemplate: () => string
  importTemplate: (templateJson: string) => boolean
  getSection: (sectionId: string) => TemplateSection | undefined
  getField: (sectionId: string, fieldId: string) => TemplateField | undefined
}

export const useTemplateStore = create<TemplateState>()(
  persist(
    (set, get) => ({
      // 初始状态
      currentTemplate: defaultTemplate as ResumeTemplate,
      customTemplates: [],
      isLoading: false,
      error: null,
      lastModified: new Date().toISOString(),

      // 更新整个模板
      updateTemplate: (template) => {
        set((state) => ({
          currentTemplate: { ...state.currentTemplate, ...template },
          lastModified: new Date().toISOString(),
        }))
      },

      // 添加章节
      addSection: (section) => {
        set((state) => {
          const sections = [...state.currentTemplate.sections]
          const order = sections.length
          const newSection = { ...section, order }

          // 确保ID唯一
          const existingIds = new Set(sections.map((s) => s.id))
          let finalId = newSection.id
          let counter = 1
          while (existingIds.has(finalId)) {
            finalId = `${newSection.id}_${counter}`
            counter++
          }

          return {
            currentTemplate: {
              ...state.currentTemplate,
              sections: [...sections, { ...newSection, id: finalId }],
            },
            lastModified: new Date().toISOString(),
          }
        })
      },

      // 更新章节
      updateSection: (sectionId, updates) => {
        set((state) => {
          const sections = state.currentTemplate.sections.map((section) =>
            section.id === sectionId ? { ...section, ...updates } : section
          )

          return {
            currentTemplate: { ...state.currentTemplate, sections },
            lastModified: new Date().toISOString(),
          }
        })
      },

      // 删除章节
      removeSection: (sectionId) => {
        set((state) => {
          const sections = state.currentTemplate.sections.filter(
            (section) => section.id !== sectionId
          )

          return {
            currentTemplate: { ...state.currentTemplate, sections },
            lastModified: new Date().toISOString(),
          }
        })
      },

      // 重新排序章节
      reorderSections: (sectionIds) => {
        set((state) => {
          const sectionMap = new Map(state.currentTemplate.sections.map((s) => [s.id, s]))
          const sections = sectionIds
            .map((id) => sectionMap.get(id))
            .filter((s): s is TemplateSection => s !== undefined)

          return {
            currentTemplate: { ...state.currentTemplate, sections },
            lastModified: new Date().toISOString(),
          }
        })
      },

      // 添加字段
      addField: (sectionId, field) => {
        set((state) => {
          const sections = state.currentTemplate.sections.map((section) => {
            if (section.id === sectionId) {
              const existingIds = new Set(section.fields.map((f) => f.id))
              let finalId = field.id
              let counter = 1
              while (existingIds.has(finalId)) {
                finalId = `${field.id}_${counter}`
                counter++
              }

              return {
                ...section,
                fields: [...section.fields, { ...field, id: finalId }],
              }
            }
            return section
          })

          return {
            currentTemplate: { ...state.currentTemplate, sections },
            lastModified: new Date().toISOString(),
          }
        })
      },

      // 更新字段
      updateField: (sectionId, fieldId, updates) => {
        set((state) => {
          const sections = state.currentTemplate.sections.map((section) => {
            if (section.id === sectionId) {
              const fields = section.fields.map((field) =>
                field.id === fieldId ? { ...field, ...updates } : field
              )
              return { ...section, fields }
            }
            return section
          })

          return {
            currentTemplate: { ...state.currentTemplate, sections },
            lastModified: new Date().toISOString(),
          }
        })
      },

      // 删除字段
      removeField: (sectionId, fieldId) => {
        set((state) => {
          const sections = state.currentTemplate.sections.map((section) => {
            if (section.id === sectionId) {
              const fields = section.fields.filter((field) => field.id !== fieldId)
              return { ...section, fields }
            }
            return section
          })

          return {
            currentTemplate: { ...state.currentTemplate, sections },
            lastModified: new Date().toISOString(),
          }
        })
      },

      // 保存模板（到本地存储或API）
      saveTemplate: async () => {
        set({ isLoading: true, error: null })

        try {
          const { currentTemplate } = get()

          // 这里可以添加保存到API的逻辑
          console.log('保存模板:', currentTemplate)

          // 添加到自定义模板列表（如果不存在）
          set((state) => {
            const exists = state.customTemplates.some(
              (t) => t.sections === currentTemplate.sections
            )
            const customTemplates = exists
              ? state.customTemplates
              : [...state.customTemplates, currentTemplate]

            return {
              customTemplates,
              isLoading: false,
              lastModified: new Date().toISOString(),
            }
          })

          return { success: true }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : '保存模板失败'
          set({ isLoading: false, error: errorMessage })
          return { success: false, error: errorMessage }
        }
      },

      // 加载模板
      loadTemplate: async (templateId?: string) => {
        set({ isLoading: true, error: null })

        try {
          if (templateId) {
            // 从自定义模板加载
            const template = get().customTemplates.find((t) =>
              t.sections.some((s) => s.id === templateId)
            )
            if (template) {
              set({
                currentTemplate: template,
                isLoading: false,
                lastModified: new Date().toISOString(),
              })
            } else {
              throw new Error(`未找到ID为${templateId}的模板`)
            }
          } else {
            // 加载默认模板
            set({
              currentTemplate: defaultTemplate as ResumeTemplate,
              isLoading: false,
              lastModified: new Date().toISOString(),
            })
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : '加载模板失败'
          set({ isLoading: false, error: errorMessage })
        }
      },

      // 重置模板为默认值
      resetTemplate: () => {
        set({
          currentTemplate: defaultTemplate as ResumeTemplate,
          error: null,
          lastModified: new Date().toISOString(),
        })
      },

      // 导出模板为JSON字符串
      exportTemplate: () => {
        const { currentTemplate } = get()
        return JSON.stringify(currentTemplate, null, 2)
      },

      // 从JSON字符串导入模板
      importTemplate: (templateJson) => {
        try {
          const template = JSON.parse(templateJson) as ResumeTemplate

          // 验证模板结构
          if (!template.sections || !Array.isArray(template.sections)) {
            throw new Error('无效的模板格式：缺少sections数组')
          }

          set({
            currentTemplate: template,
            error: null,
            lastModified: new Date().toISOString(),
          })

          return true
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : '导入模板失败'
          set({ error: errorMessage })
          return false
        }
      },

      // 获取指定章节
      getSection: (sectionId) => {
        return get().currentTemplate.sections.find((s) => s.id === sectionId)
      },

      // 获取指定字段
      getField: (sectionId, fieldId) => {
        const section = get().currentTemplate.sections.find((s) => s.id === sectionId)
        return section?.fields.find((f) => f.id === fieldId)
      },
    }),
    {
      name: 'resume-parser-templates',
      partialize: (state) => ({
        currentTemplate: state.currentTemplate,
        customTemplates: state.customTemplates,
        lastModified: state.lastModified,
      }),
    }
  )
)

// 导出便捷方法
export const getCurrentTemplate = () => useTemplateStore.getState().currentTemplate
export const getTemplateSections = () => useTemplateStore.getState().currentTemplate.sections
export const getTemplateSection = (sectionId: string) =>
  useTemplateStore.getState().getSection(sectionId)