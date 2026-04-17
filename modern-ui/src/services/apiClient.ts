import { LLMConfig, MineruConfig, ResumeTemplate, ResumeData } from '../types/api.types'

// API响应类型
interface APIResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
  [key: string]: any
}

// 上传响应
interface UploadResponse {
  success: boolean
  useV4?: boolean
  taskId?: string
  batchId?: string
  filename: string
  size: number
}

// 转换响应
interface ConvertResponse {
  success: boolean
  markdown?: string
  images?: string[]
  error?: string
  [key: string]: any
}


// 评分响应
interface ScoreResponse {
  success: boolean
  score?: number
  analysis?: string
  strengths?: string[]
  weaknesses?: string[]
  suggestions?: string[]
  error?: string
}

// 排名响应
interface RankResponse {
  success: boolean
  rankings?: Array<{
    filename: string
    score: number
    analysis: string
    matchPercentage: number
  }>
  error?: string
}

class APIClient {
  private baseURL: string
  private defaultHeaders: HeadersInit

  constructor(baseURL: string = '') {
    this.baseURL = baseURL
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    }
  }

  // 设置基础URL
  setBaseURL(url: string) {
    this.baseURL = url
  }

  // 通用请求方法
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`
    console.log(`API请求: ${url}`, options)

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...this.defaultHeaders,
          ...options.headers,
        },
      })

      console.log(`API响应状态 ${endpoint}: ${response.status} ${response.statusText}`)

      if (!response.ok) {
        try {
          const errorData = await response.json()
          const errorMessage = errorData.error || errorData.message || response.statusText
          throw new Error(`HTTP ${response.status}: ${errorMessage}`)
        } catch {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`)
        }
      }

      const data: any = await response.json()
      console.log(`API响应 ${endpoint}:`, data)

      // 检查响应数据是否存在
      if (!data) {
        throw new Error('API返回空响应')
      }

      // 检查成功标志（兼容 success 字段）
      if (!data.success) {
        throw new Error(data.error || data.message || 'API请求失败')
      }

      // 兼容不同的响应格式：data 或 formData
      const responseData = data.data || data.formData || data
      console.log(`API响应数据提取 ${endpoint}:`, responseData)

      return responseData as T
    } catch (error) {
      console.error(`API请求失败 ${endpoint}:`, error)
      throw error
    }
  }

  // 文件上传
  async uploadPDF(file: File): Promise<UploadResponse> {
    const formData = new FormData()
    formData.append('pdf', file)

    const response = await fetch('/upload', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error(`上传失败: HTTP ${response.status}`)
    }

    const data: APIResponse<UploadResponse> = await response.json()

    if (!data.success) {
      throw new Error(data.error || '上传失败')
    }

    return data.data!
  }

  // 转换PDF为Markdown
  async convertPDF(
    taskId?: string,
    batchId?: string,
    useV4: boolean = false
  ): Promise<ConvertResponse> {
    return this.request<ConvertResponse>('/convert', {
      method: 'POST',
      body: JSON.stringify({ taskId, batchId, useV4 }),
    })
  }

  // 轮询转换结果
  async pollConversion(
    taskId?: string,
    batchId?: string,
    useV4: boolean = false,
    maxAttempts: number = 40,
    interval: number = 5000
  ): Promise<ConvertResponse> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const result = await this.convertPDF(taskId, batchId, useV4)

        if (result.success && result.markdown) {
          return result
        }

        // 如果还在处理中，等待后重试
        if (attempt < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, interval))
        }
      } catch (error) {
        // 如果是最终尝试，抛出错误
        if (attempt === maxAttempts - 1) {
          throw error
        }
        await new Promise(resolve => setTimeout(resolve, interval))
      }
    }

    throw new Error('转换超时')
  }

  // 获取MinerU配置
  async getMineruConfig(): Promise<MineruConfig> {
    return this.request<MineruConfig>('/api/mineru-config')
  }

  // 更新Mineru配置
  async updateMineruConfig(config: Partial<MineruConfig>): Promise<void> {
    await this.request('/api/mineru-config', {
      method: 'POST',
      body: JSON.stringify(config),
    })
  }

  // 获取简历模板
  async getTemplate(): Promise<ResumeTemplate> {
    const response = await this.request<any>('/api/template')
    // 服务器返回 { success: true, template: ... }，需要提取 template 字段
    return response.template || response
  }

  // 更新简历模板
  async updateTemplate(template: ResumeTemplate): Promise<void> {
    await this.request('/api/template', {
      method: 'POST',
      body: JSON.stringify(template),
    })
  }

  // 格式化简历
  async formatResume(
    markdown: string,
    template: ResumeTemplate
  ): Promise<ResumeData> {
    return this.request<ResumeData>('/api/format', {
      method: 'POST',
      body: JSON.stringify({ markdown, template }),
    })
  }

  // 文本润色
  async polishText(text: string, context: string = 'resume'): Promise<string> {
    const response = await this.request<{ polished: string }>('/api/polish', {
      method: 'POST',
      body: JSON.stringify({ text, context }),
    })

    return response.polished
  }

  // AI聊天
  async aiChat(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }> = []
  ): Promise<string> {
    const response = await this.request<{ response: string }>('/api/ai-chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    })

    return response.response
  }

  // 获取配置
  async getConfig(): Promise<LLMConfig> {
    return this.request<LLMConfig>('/api/config')
  }

  // 更新配置
  async updateConfig(config: Partial<LLMConfig>): Promise<void> {
    await this.request('/api/config', {
      method: 'POST',
      body: JSON.stringify(config),
    })
  }

  // 获取默认配置
  async getDefaultConfig(): Promise<LLMConfig> {
    return this.request<LLMConfig>('/api/config/default')
  }

  // 单份简历评分
  async scoreResume(
    resumeText: string,
    requirements: string
  ): Promise<ScoreResponse> {
    return this.request<ScoreResponse>('/api/screen/score-one', {
      method: 'POST',
      body: JSON.stringify({ resumeText, requirements }),
    })
  }

  // 批量简历排名
  async rankResumes(
    resumes: Array<{ filename: string; text: string }>,
    requirements: string
  ): Promise<RankResponse> {
    return this.request<RankResponse>('/api/screen/rank-all', {
      method: 'POST',
      body: JSON.stringify({ resumes, requirements }),
    })
  }

  // 解析时间（估计解析时间）
  async estimateParseTime(fileSize: number): Promise<number> {
    const response = await this.request<{ time: number }>('/api/parse-time', {
      method: 'POST',
      body: JSON.stringify({ fileSize }),
    })

    return response.time
  }

  // 上传多个文件（批量）
  async uploadMultiplePDFs(files: File[]): Promise<UploadResponse[]> {
    const uploadPromises = files.map(file => this.uploadPDF(file))
    return Promise.all(uploadPromises)
  }
}

// 创建单例实例
export const apiClient = new APIClient()

export default APIClient