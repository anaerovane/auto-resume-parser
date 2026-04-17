import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  ResumeData,
  SectionData,
  FieldValue,
  ResumeFormState,
  ResumeParseState,
} from '../types/resume.types'
import { useTemplateStore } from './templateStore'

interface ResumeState {
  // 简历数据
  currentFile: File | null
  fileUrl: string | null
  parsedContent: string
  formData: ResumeData
  editingSection: string | null
  editingField: string | null

  // 状态标志
  isParsing: boolean
  isSaving: boolean
  isValid: boolean
  errors: Record<string, string>
  lastSaved: string | null

  // 操作方法
  setFile: (file: File) => void
  clearFile: () => void
  setParsedContent: (content: string) => void
  updateFormData: (sectionId: string, data: SectionData[] | SectionData) => void
  updateFieldValue: (sectionId: string, fieldId: string, value: any) => void
  addExperience: (sectionId: string, defaultData?: Partial<SectionData>) => void
  removeExperience: (sectionId: string, index: number) => void
  setEditingSection: (sectionId: string | null) => void
  setEditingField: (fieldId: string | null) => void
  validateForm: () => { isValid: boolean; errors: Record<string, string> }
  saveForm: () => Promise<void>
  resetForm: () => void
  exportResume: (format: 'json' | 'markdown' | 'pdf') => Promise<string>
  importResume: (data: ResumeData) => void
  getFormattedData: () => Record<string, any>
  getProgress: () => number // 0-100
}

// 创建默认字段值
const createDefaultFieldValue = (fieldId: string, required: boolean): FieldValue => ({
  fieldId,
  value: '',
  isValid: !required,
})

// 创建默认章节数据
const createDefaultSectionData = (
  sectionId: string,
  allowMultiple: boolean,
  fields: Array<{ id: string; required: boolean }>
): SectionData => {
  const sectionData: SectionData = {
    sectionId,
    fields: fields.map((field) => createDefaultFieldValue(field.id, field.required)),
    isExpanded: true,
  }

  return sectionData
}

export const useResumeStore = create<ResumeState>()(
  persist(
    (set, get) => ({
      // 初始状态
      currentFile: null,
      fileUrl: null,
      parsedContent: '',
      formData: {},
      editingSection: null,
      editingField: null,
      isParsing: false,
      isSaving: false,
      isValid: false,
      errors: {},
      lastSaved: null,

      // 设置当前文件
      setFile: (file) => {
        set({
          currentFile: file,
          fileUrl: URL.createObjectURL(file),
        })
      },

      // 清除文件
      clearFile: () => {
        const { fileUrl } = get()
        if (fileUrl) {
          URL.revokeObjectURL(fileUrl)
        }

        set({
          currentFile: null,
          fileUrl: null,
          parsedContent: '',
        })
      },

      // 设置解析内容
      setParsedContent: (content) => {
        set({ parsedContent: content })
      },

      // 更新表单数据
      updateFormData: (sectionId, data) => {
        set((state) => ({
          formData: {
            ...state.formData,
            [sectionId]: data,
          },
          lastSaved: null,
        }))

        // 自动验证
        get().validateForm()
      },

      // 更新字段值
      updateFieldValue: (sectionId, fieldId, value) => {
        set((state) => {
          const sectionData = state.formData[sectionId]
          if (!sectionData) return state

          const updateFields = (fields: FieldValue[]) =>
            fields.map((field) =>
              field.fieldId === fieldId
                ? { ...field, value, isValid: true } // 这里可以添加更详细的验证
                : field
            )

          let newSectionData
          if (Array.isArray(sectionData)) {
            // 多段经历：更新当前编辑的段落
            const editingIndex = 0 // 这里需要根据实际编辑状态确定
            newSectionData = [...sectionData]
            if (newSectionData[editingIndex]) {
              newSectionData[editingIndex] = {
                ...newSectionData[editingIndex],
                fields: updateFields(newSectionData[editingIndex].fields),
              }
            }
          } else {
            // 单段数据
            newSectionData = {
              ...sectionData,
              fields: updateFields(sectionData.fields),
            }
          }

          return {
            formData: {
              ...state.formData,
              [sectionId]: newSectionData,
            },
            lastSaved: null,
          }
        })

        // 自动验证
        get().validateForm()
      },

      // 添加经历（用于allowMultiple为true的章节）
      addExperience: (sectionId, defaultData = {}) => {
        const template = useTemplateStore.getState().currentTemplate
        const section = template.sections.find((s) => s.id === sectionId)

        if (!section || !section.allowMultiple) return

        const fields = section.fields.map((field) => ({
          id: field.id,
          required: field.required,
        }))

        const newExperience = {
          ...createDefaultSectionData(sectionId, true, fields),
          ...defaultData,
        }

        set((state) => {
          const currentData = state.formData[sectionId]
          const newData = Array.isArray(currentData)
            ? [...currentData, newExperience]
            : [newExperience]

          return {
            formData: {
              ...state.formData,
              [sectionId]: newData,
            },
            lastSaved: null,
          }
        })
      },

      // 删除经历
      removeExperience: (sectionId, index) => {
        set((state) => {
          const sectionData = state.formData[sectionId]
          if (!Array.isArray(sectionData) || index < 0 || index >= sectionData.length) {
            return state
          }

          const newData = [...sectionData]
          newData.splice(index, 1)

          return {
            formData: {
              ...state.formData,
              [sectionId]: newData.length > 0 ? newData : undefined,
            },
            lastSaved: null,
          }
        })
      },

      // 设置当前编辑的章节
      setEditingSection: (sectionId) => {
        set({ editingSection: sectionId })
      },

      // 设置当前编辑的字段
      setEditingField: (fieldId) => {
        set({ editingField: fieldId })
      },

      // 验证表单
      validateForm: () => {
        const { formData } = get()
        const template = useTemplateStore.getState().currentTemplate
        const errors: Record<string, string> = {}
        let isValid = true

        // 遍历所有章节
        template.sections.forEach((section) => {
          const sectionData = formData[section.id]

          if (!sectionData) {
            if (section.fields.some((field) => field.required)) {
              errors[section.id] = `${section.name}为必填项`
              isValid = false
            }
            return
          }

          // 处理单段数据
          if (!Array.isArray(sectionData)) {
            section.fields.forEach((field) => {
              if (field.required) {
                const fieldValue = sectionData.fields.find((f) => f.fieldId === field.id)
                if (!fieldValue || !fieldValue.value) {
                  errors[`${section.id}.${field.id}`] = `${field.label}不能为空`
                  isValid = false
                }
              }
            })
          } else {
            // 处理多段数据
            sectionData.forEach((experience, index) => {
              section.fields.forEach((field) => {
                if (field.required) {
                  const fieldValue = experience.fields.find((f) => f.fieldId === field.id)
                  if (!fieldValue || !fieldValue.value) {
                    errors[`${section.id}.${index}.${field.id}`] = `第${index + 1}段${section.name}的${field.label}不能为空`
                    isValid = false
                  }
                }
              })
            })
          }
        })

        set({ isValid, errors })
        return { isValid, errors }
      },

      // 保存表单
      saveForm: async () => {
        set({ isSaving: true })

        try {
          const validation = get().validateForm()
          if (!validation.isValid) {
            throw new Error('表单验证失败，请检查必填项')
          }

          // 这里可以添加保存到API的逻辑
          console.log('保存简历数据:', get().formData)

          set({
            isSaving: false,
            lastSaved: new Date().toISOString(),
          })

          return { success: true }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : '保存失败'
          set({ isSaving: false, errors: { ...get().errors, save: errorMessage } })
          return { success: false, error: errorMessage }
        }
      },

      // 重置表单
      resetForm: () => {
        set({
          formData: {},
          editingSection: null,
          editingField: null,
          isValid: false,
          errors: {},
          lastSaved: null,
        })
      },

      // 导出简历
      exportResume: async (format) => {
        const { formData } = get()
        const template = useTemplateStore.getState().currentTemplate

        switch (format) {
          case 'json':
            return JSON.stringify(formData, null, 2)

          case 'markdown':
            // 简单的Markdown转换逻辑
            let markdown = '# 简历\n\n'
            template.sections.forEach((section) => {
              const sectionData = formData[section.id]
              if (sectionData) {
                markdown += `## ${section.name}\n\n`
                if (Array.isArray(sectionData)) {
                  sectionData.forEach((experience, index) => {
                    markdown += `### 第${index + 1}段\n`
                    experience.fields.forEach((field) => {
                      if (field.value) {
                        const fieldConfig = section.fields.find((f) => f.id === field.fieldId)
                        markdown += `- **${fieldConfig?.label || field.fieldId}**: ${field.value}\n`
                      }
                    })
                    markdown += '\n'
                  })
                } else {
                  sectionData.fields.forEach((field) => {
                    if (field.value) {
                      const fieldConfig = section.fields.find((f) => f.id === field.fieldId)
                      markdown += `- **${fieldConfig?.label || field.fieldId}**: ${field.value}\n`
                    }
                  })
                  markdown += '\n'
                }
              }
            })
            return markdown

          case 'pdf':
            // 这里可以添加PDF生成逻辑
            throw new Error('PDF导出功能尚未实现')

          default:
            throw new Error(`不支持的导出格式: ${format}`)
        }
      },

      // 导入简历数据
      importResume: (data) => {
        set({
          formData: data,
          lastSaved: null,
        })

        // 自动验证
        get().validateForm()
      },

      // 获取格式化数据（用于API调用）
      getFormattedData: () => {
        const { formData } = get()
        const template = useTemplateStore.getState().currentTemplate
        const result: Record<string, any> = {}

        template.sections.forEach((section) => {
          const sectionData = formData[section.id]
          if (!sectionData) return

          if (Array.isArray(sectionData)) {
            result[section.id] = sectionData.map((experience) => {
              const obj: Record<string, any> = {}
              experience.fields.forEach((field) => {
                if (field.value !== undefined && field.value !== '') {
                  obj[field.fieldId] = field.value
                }
              })
              return obj
            })
          } else {
            const obj: Record<string, any> = {}
            sectionData.fields.forEach((field) => {
              if (field.value !== undefined && field.value !== '') {
                obj[field.fieldId] = field.value
              }
            })
            result[section.id] = obj
          }
        })

        return result
      },

      // 获取填写进度
      getProgress: () => {
        const { formData } = get()
        const template = useTemplateStore.getState().currentTemplate
        let totalFields = 0
        let filledFields = 0

        template.sections.forEach((section) => {
          const sectionData = formData[section.id]
          if (!sectionData) return

          if (Array.isArray(sectionData)) {
            sectionData.forEach((experience) => {
              section.fields.forEach((field) => {
                totalFields++
                const fieldValue = experience.fields.find((f) => f.fieldId === field.id)
                if (fieldValue && fieldValue.value) {
                  filledFields++
                }
              })
            })
          } else {
            section.fields.forEach((field) => {
              totalFields++
              const fieldValue = sectionData.fields.find((f) => f.fieldId === field.id)
              if (fieldValue && fieldValue.value) {
                filledFields++
              }
            })
          }
        })

        return totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0
      },
    }),
    {
      name: 'resume-parser-data',
      partialize: (state) => ({
        formData: state.formData,
        lastSaved: state.lastSaved,
      }),
    }
  )
)

// 导出便捷方法
export const getResumeData = () => useResumeStore.getState().formData
export const getResumeProgress = () => useResumeStore.getState().getProgress()
export const getFormattedResumeData = () => useResumeStore.getState().getFormattedData()