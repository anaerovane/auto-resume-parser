// API配置类型
export interface LLMConfig {
  endpoint: string
  apiKey: string
  model: string
}

export interface MineruConfig {
  baseUrl: string
  token: string
  mode: 'v1' | 'v4'
}

export interface AppConfig {
  llm: LLMConfig
  mineru: MineruConfig
}

// 从 resume.types 导入
import type { ResumeTemplate, ResumeData } from './resume.types'
export type { ResumeTemplate, ResumeData } from './resume.types'

// API响应类型
export interface APIResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// 文件上传相关
export interface UploadResponse {
  taskId: string
  fileName: string
  fileSize: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
}

export interface ConvertResponse {
  markdown: string
  images?: string[]
  status: 'success' | 'error'
}

// 简历格式化相关
export interface FormatRequest {
  markdown: string
  template: ResumeTemplate
}

export interface FormatResponse {
  data: ResumeData
  status: 'success' | 'error'
}

// AI对话相关
export interface AIChatRequest {
  action: 'start' | 'chat' | 'reset'
  message?: string
  section?: string
  progress?: number
}

export interface AIChatResponse {
  message: string
  section: string
  progress: number
  completed: boolean
  nextStep?: string
}

// 简历筛选相关
export interface ScreeningRequest {
  jobTitle: string
  jobDescription: string
  resumes: File[]
}

export interface CandidateScore {
  fileName: string
  score: number
  analysis: string
  matchedKeywords: string[]
}

export interface ScreeningResponse {
  candidates: CandidateScore[]
  total: number
  averageScore: number
  status: 'processing' | 'completed'
}