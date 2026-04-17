// 字段类型定义
export type FieldType = 'text' | 'number' | 'textarea' | 'select' | 'radio' | 'date' | 'checkbox'

export interface TemplateField {
  id: string
  label: string
  type: FieldType
  format: string
  required: boolean
  options: string[]
  placeholder?: string
  defaultValue?: any
  validation?: {
    pattern?: string
    min?: number
    max?: number
    minLength?: number
    maxLength?: number
  }
}

export interface TemplateSection {
  id: string
  name: string
  description: string
  enabled: boolean
  allowMultiple: boolean
  fields: TemplateField[]
  order?: number
}

export interface ResumeTemplate {
  sections: TemplateSection[]
  version?: string
  createdAt?: string
  updatedAt?: string
}

// 简历数据
export interface FieldValue {
  fieldId: string
  value: any
  isValid: boolean
  error?: string
}

export interface SectionData {
  sectionId: string
  fields: FieldValue[]
  isExpanded?: boolean
}

export interface ResumeData {
  [sectionId: string]: SectionData[] | SectionData
}

// 简历表单状态
export interface ResumeFormState {
  data: ResumeData
  currentSection: string | null
  editingField: string | null
  isValid: boolean
  errors: Record<string, string>
}

// 简历解析状态
export interface ResumeParseState {
  originalFile: File | null
  fileUrl: string | null
  markdownContent: string
  parsedData: ResumeData | null
  parsingStatus: 'idle' | 'parsing' | 'success' | 'error'
  parsingError?: string
}

// 简历进度状态
export interface ResumeProgress {
  currentStep: number
  completedSteps: boolean[]
  totalSteps: number
  stepTitles: string[]
  lastUpdated: string
}

// AI生成简历状态
export interface AIResumeState {
  isGenerating: boolean
  currentSection: string | null
  completedSections: string[]
  conversation: Array<{
    role: 'user' | 'assistant'
    content: string
    timestamp: string
  }>
  progress: number // 0-100
  generatedData: ResumeData | null
}