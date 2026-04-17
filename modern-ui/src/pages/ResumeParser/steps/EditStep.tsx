import React, { useState, useEffect } from 'react'
import { Edit2, Save, Trash2, Plus, Check, X, Wand2, Undo, Redo, AlertCircle } from 'lucide-react'
import Button from '../../../components/ui/Button'
import Card from '../../../components/ui/Card'
import Input from '../../../components/ui/Input'
import AnimatedContainer from '../../../components/ui/AnimatedContainer'

interface EditStepProps {
  data?: any
  onComplete: (data: any) => void
  onBack: () => void
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  allData: Record<string, any>
}

interface FormData {
  personalInfo: {
    name: string
    phone: string
    email: string
    location: string
  }
  education: Array<{
    school: string
    degree: string
    period: string
    gpa?: string
    courses?: string[]
    research?: string
  }>
  workExperience: Array<{
    company: string
    position: string
    period: string
    responsibilities: string[]
  }>
  skills: {
    programming: string[]
    frontend: string[]
    backend: string[]
    tools: string[]
    languages: string[]
  }
  projects: Array<{
    name: string
    techStack: string[]
    description: string
    achievement?: string
  }>
}

const EditStep: React.FC<EditStepProps> = ({
  data,
  onComplete,
  onBack,
  isLoading,
  setIsLoading,
  allData,
}) => {
  // 从上传的数据初始化表单
  const parseData = data?.result || allData.parse?.result
  const markdownContent = data?.markdown || allData.convert?.markdown || allData.upload?.markdown || allData.parse?.markdown || ''

  // 初始化表单数据 - 如果没有解析数据，则使用空结构
  const [formData, setFormData] = useState<FormData>({
    personalInfo: {
      name: '',
      phone: '',
      email: '',
      location: '',
    },
    education: [],
    workExperience: [],
    skills: {
      programming: [],
      frontend: [],
      backend: [],
      tools: [],
      languages: [],
    },
    projects: [],
  })

  // 编辑状态
  const [editingSection, setEditingSection] = useState<string | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [editValue, setEditValue] = useState<string>('')

  // 撤销/重做栈
  const [history, setHistory] = useState<FormData[]>([formData])
  const [historyIndex, setHistoryIndex] = useState(0)

  // 转换AI数据到表单数据格式
  const convertAIDataToFormData = (aiData: any): FormData => {
    const defaultFormData: FormData = {
      personalInfo: {
        name: '',
        phone: '',
        email: '',
        location: '',
      },
      education: [],
      workExperience: [],
      skills: {
        programming: [],
        frontend: [],
        backend: [],
        tools: [],
        languages: [],
      },
      projects: [],
    }

    if (!aiData) return defaultFormData

    // 转换个人信息 (sec_personal)
    if (aiData.sec_personal?.data) {
      const personal = aiData.sec_personal.data
      defaultFormData.personalInfo = {
        name: personal.field_name || '',
        phone: personal.field_phone || '',
        email: personal.field_email || '',
        location: personal.field_location || personal.field_address || '',
      }
    }

    // 转换教育背景 (sec_education)
    if (aiData.sec_education?.data && Array.isArray(aiData.sec_education.data)) {
      defaultFormData.education = aiData.sec_education.data.map((edu: any) => ({
        school: edu.field_school || '',
        degree: edu.field_degree || '',
        period: `${edu.field_start_date || ''}${edu.field_end_date ? ` - ${edu.field_end_date}` : ''}`,
        gpa: edu.field_gpa || '',
        courses: [],
        research: '',
      }))
    }

    // 转换工作经历 (合并 sec_internship 和 sec_work)
    const workExperiences = []
    if (aiData.sec_internship?.data && Array.isArray(aiData.sec_internship.data)) {
      workExperiences.push(...aiData.sec_internship.data.map((work: any) => ({
        company: work.field_company || '',
        position: work.field_position || '',
        period: `${work.field_start_date || ''}${work.field_end_date ? ` - ${work.field_end_date}` : ''}`,
        responsibilities: work.field_description ? [work.field_description] : [],
      })))
    }
    if (aiData.sec_work?.data && Array.isArray(aiData.sec_work.data)) {
      workExperiences.push(...aiData.sec_work.data.map((work: any) => ({
        company: work.field_company || '',
        position: work.field_position || '',
        period: `${work.field_start_date || ''}${work.field_end_date ? ` - ${work.field_end_date}` : ''}`,
        responsibilities: work.field_description ? [work.field_description] : [],
      })))
    }
    defaultFormData.workExperience = workExperiences

    // 转换项目经历 (sec_project)
    if (aiData.sec_project?.data && Array.isArray(aiData.sec_project.data)) {
      defaultFormData.projects = aiData.sec_project.data.map((project: any) => ({
        name: project.field_project_name || '',
        techStack: [],
        description: project.field_description || '',
        achievement: project.field_role ? `角色: ${project.field_role}` : '',
      }))
    }

    // 转换技能 (sec_skills)
    if (aiData.sec_skills?.data) {
      const skills = aiData.sec_skills.data
      if (skills.field_technical_skills) {
        // 简单分割技能字符串
        const techSkills = skills.field_technical_skills.split(/[,，、]/).map((s: string) => s.trim()).filter((s: string) => s)
        defaultFormData.skills.programming = techSkills
      }
      if (skills.field_languages) {
        defaultFormData.skills.languages = [skills.field_languages]
      }
    }

    return defaultFormData
  }

  // 初始化数据 - 从上传的解析数据中填充
  useEffect(() => {
    if (parseData?.structuredData) {
      const parsedData = parseData.structuredData
      const convertedData = convertAIDataToFormData(parsedData)
      setFormData(prev => ({
        ...prev,
        personalInfo: convertedData.personalInfo,
        education: convertedData.education,
        workExperience: convertedData.workExperience,
        skills: convertedData.skills,
        projects: convertedData.projects,
      }))
    }
  }, [parseData])

  // 保存历史记录
  const saveHistory = (newData: FormData) => {
    const newHistory = history.slice(0, historyIndex + 1)
    setHistory([...newHistory, newData])
    setHistoryIndex(newHistory.length)
  }

  // 开始编辑
  const startEditing = (section: string, index: number | null, field: string | null, value: string) => {
    setEditingSection(section)
    setEditingIndex(index)
    setEditingField(field)
    setEditValue(value)
  }

  // 取消编辑
  const cancelEditing = () => {
    setEditingSection(null)
    setEditingIndex(null)
    setEditingField(null)
    setEditValue('')
  }

  // 保存编辑
  const saveEditing = () => {
    const newData = { ...formData }

    if (editingSection && editingIndex !== null) {
      const section = editingSection as keyof FormData

      if (Array.isArray(newData[section])) {
        const arraySection = section as 'education' | 'workExperience' | 'projects'
        if (editingField) {
          if (arraySection === 'education') {
            newData[arraySection][editingIndex][editingField] = editValue
          } else if (arraySection === 'workExperience') {
            newData[arraySection][editingIndex][editingField] = editValue
          } else if (arraySection === 'projects') {
            newData[arraySection][editingIndex][editingField] = editValue
        }
        }
      } else {
        const objectSection = section as 'personalInfo' | 'skills'
        if (editingField) {
          newData[objectSection][editingField] = editValue
        }
      }
    }

    setFormData(newData)
    saveHistory(newData)
    cancelEditing()
  }

  // 撤销
  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(prev => prev - 1)
      setFormData(history[historyIndex - 1])
    }
  }

  // 重做
  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(prev => prev + 1)
      setFormData(history[historyIndex + 1])
    }
  }

  // 添加项目
  const addItem = (section: 'education' | 'workExperience' | 'projects') => {
    const newData = { ...formData }
    const template = {
      education: {
        school: '',
        degree: '',
        period: '',
        gpa: '',
        courses: [],
        research: '',
      },
      workExperience: {
        company: '',
        position: '',
        period: '',
        responsibilities: [],
      },
      projects: {
        name: '',
        techStack: [],
        description: '',
        achievement: '',
      },
    }

    newData[section].push(template[section])
    setFormData(newData)
    saveHistory(newData)
  }

  // 删除项目
  const removeItem = (section: 'education' | 'workExperience' | 'projects', index: number) => {
    const newData = { ...formData }
    newData[section].splice(index, 1)
    setFormData(newData)
    saveHistory(newData)
  }

  // 添加技能项
  const addSkill = (category: keyof FormData['skills'], value: string) => {
    const newData = { ...formData }
    if (value.trim() && !newData.skills[category].includes(value.trim())) {
      newData.skills[category].push(value.trim())
    }
    setFormData(newData)
    saveHistory(newData)
  }

  // 删除技能项
  const removeSkill = (category: keyof FormData['skills'], index: number) => {
    const newData = { ...formData }
    newData.skills[category].splice(index, 1)
    setFormData(newData)
    saveHistory(newData)
  }

  // 渲染个人信息系统
  const renderPersonalInfo = () => (
    <Card className="mb-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">个人信息</h3>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<Undo className="w-4 h-4" />}
              onClick={undo}
              disabled={historyIndex <= 0 || isLoading}
              aria-label="撤销"
            />
            <Button
              variant="ghost"
              size="sm"
              icon={<Redo className="w-4 h-4" />}
              onClick={redo}
              disabled={historyIndex >= history.length - 1 || isLoading}
              aria-label="重做"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(formData.personalInfo).map(([field, value]) => (
            <div key={field} className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 capitalize">
                {field === 'name' ? '姓名' :
                 field === 'phone' ? '电话' :
                 field === 'email' ? '邮箱' :
                 '地址'}
              </label>
              {editingSection === 'personalInfo' && editingField === field ? (
                <div className="flex items-center space-x-2">
                  <Input
                    value={editValue}
                    onChange={(val) => setEditValue(val)}
                    placeholder={`请输入${field === 'name' ? '姓名' : field === 'phone' ? '电话' : field === 'email' ? '邮箱' : '地址'}`}
                    className="flex-1"
                  />
                  <div className="flex items-center space-x-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Check className="w-4 h-4" />}
                      onClick={saveEditing}
                      disabled={isLoading}
                      aria-label="保存"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X className="w-4 h-4" />}
                      onClick={cancelEditing}
                      disabled={isLoading}
                      aria-label="取消"
                    />
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => startEditing('personalInfo', null, field, value)}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                >
                  <span>{value}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      startEditing('personalInfo', null, field, value)
                    }}
                    className="p-1 hover:bg-gray-200 rounded"
                    aria-label="编辑"
                  >
                    <Edit2 className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </Card>
  )

  // 渲染教育背景
  const renderEducation = () => (
    <Card className="mb-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">教育背景</h3>
          <Button
            variant="ghost"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => addItem('education')}
            disabled={isLoading}
          >
            添加
          </Button>
        </div>

        {formData.education.map((edu, index) => (
          <div key={index} className="mb-4 last:mb-0">
            <div className="p-4 bg-gray-50 rounded-lg">
              {editingSection === 'education' && editingIndex === index && editingField ? (
                <div className="space-y-3">
                  <Input
                    value={editValue}
                    onChange={(val) => setEditValue(val)}
                    placeholder="请输入..."
                  />
                  <div className="flex items-center justify-end space-x-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Check className="w-4 h-4" />}
                      onClick={saveEditing}
                      disabled={isLoading}
                    >
                      保存
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X className="w-4 h-4" />}
                      onClick={cancelEditing}
                      disabled={isLoading}
                    >
                      取消
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-gray-900">{edu.school}</h4>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => startEditing('education', index, 'school', edu.school)}
                        className="p-1 hover:bg-gray-200 rounded"
                        aria-label="编辑学校"
                      >
                        <Edit2 className="w-4 h-4 text-gray-500" />
                      </button>
                      <button
                        onClick={() => removeItem('education', index)}
                        className="p-1 hover:bg-danger-50 text-danger-500 hover:text-danger-600 rounded"
                        aria-label="删除项目"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div
                      onClick={() => startEditing('education', index, 'degree', edu.degree)}
                      className="p-2 bg-white rounded hover:bg-gray-100 cursor-pointer"
                    >
                      <div className="text-sm text-gray-500">学位</div>
                      <div>{edu.degree}</div>
                    </div>

                    <div
                      onClick={() => startEditing('education', index, 'period', edu.period)}
                      className="p-2 bg-white rounded hover:bg-gray-100 cursor-pointer"
                    >
                      <div className="text-sm text-gray-500">时间</div>
                      <div>{edu.period}</div>
                    </div>

                    {edu.gpa && (
                      <div
                        onClick={() => startEditing('education', index, 'gpa', edu.gpa)}
                        className="p-2 bg-white rounded hover:bg-gray-100 cursor-pointer"
                      >
                        <div className="text-sm text-gray-500">GPA</div>
                        <div>{edu.gpa}</div>
                      </div>
                    )}

                    {edu.research && (
                      <div
                        onClick={() => startEditing('education', index, 'research', edu.research)}
                        className="p-2 bg-white rounded hover:bg-gray-100 cursor-pointer"
                      >
                        <div className="text-sm text-gray-500">研究方向</div>
                        <div>{edu.research}</div>
                      </div>
                    )}
                  </div>

                  {edu.courses && edu.courses.length > 0 && (
                    <div className="mt-3">
                      <div className="text-sm text-gray-500 mb-2">相关课程</div>
                      <div className="flex flex-wrap gap-2">
                        {edu.courses.map((course, courseIndex) => (
                          <span
                            key={courseIndex}
                            className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-sm"
                          >
                            {course}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )

  // 渲染工作经历
  const renderWorkExperience = () => (
    <Card className="mb-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">工作经历</h3>
          <Button
            variant="ghost"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => addItem('workExperience')}
            disabled={isLoading}
          >
            添加
          </Button>
        </div>

        {formData.workExperience.map((work, index) => (
          <div key={index} className="mb-4 last:mb-0">
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="font-medium text-gray-900">{work.company}</h4>
                    <p className="text-sm text-gray-600">{work.position}</p>
                    <p className="text-xs text-gray-500">{work.period}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => startEditing('workExperience', index, 'company', work.company)}
                      className="p-1 hover:bg-gray-200 rounded"
                      aria-label="编辑公司"
                    >
                      <Edit2 className="w-4 h-4 text-gray-500" />
                    </button>
                    <button
                      onClick={() => removeItem('workExperience', index)}
                      className="p-1 hover:bg-danger-50 text-danger-500 hover:text-danger-600 rounded"
                      aria-label="删除项目"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-sm text-gray-500 mb-2">工作职责</div>
                  <ul className="space-y-1">
                    {work.responsibilities.map((resp, respIndex) => (
                      <li key={respIndex} className="flex items-start">
                        <span className="text-primary-500 mr-2">•</span>
                        <span className="text-gray-700">{resp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )

  // 渲染操作按钮
  const renderActions = () => (
    <AnimatedContainer animation="slide-up" delay={200} duration={500}>
      <div className="flex items-center justify-between pt-6 border-t border-gray-200">
        <div className="text-sm text-gray-600">
          已编辑 {Object.keys(formData).length} 个部分
        </div>
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            onClick={onBack}
            disabled={isLoading}
          >
            上一步
          </Button>
          <Button
            variant="primary"
            onClick={() => onComplete({
              editedData: formData,
              editedAt: new Date().toISOString(),
              changesCount: getChangesCount(),
            })}
            loading={isLoading}
            disabled={isLoading}
            icon={<Save className="w-4 h-4" />}
          >
            保存并继续
          </Button>
        </div>
      </div>
    </AnimatedContainer>
  )

  // 获取修改数量
  const getChangesCount = () => {
    const initialData = history[0]
    let count = 0

    // 比较两个对象
    const compare = (obj1: any, obj2: any) => {
      if (typeof obj1 !== 'object' || typeof obj2 !== 'object') {
        if (obj1 !== obj2) count++
        return
      }

      for (const key in obj1) {
        if (obj1.hasOwnProperty(key)) {
          compare(obj1[key], obj2[key])
        }
      }
    }

    compare(initialData, formData)
    return count
  }

  // 检查是否有解析数据
  if (!parseData) {
    return (
      <div className="space-y-6">
        <AnimatedContainer animation="shake" duration={500}>
          <Card className="border-l-4 border-l-danger-500">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 rounded-full bg-danger-100 flex items-center justify-center mr-3">
                  <AlertCircle className="w-5 h-5 text-danger-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">AI 解析失败</h3>
                  <p className="text-gray-600">无法获取 AI 解析结果，请返回上一步重新解析</p>
                </div>
              </div>
              <div className="mt-6">
                <Button
                  variant="primary"
                  onClick={onBack}
                  icon={<Undo className="w-4 h-4" />}
                >
                  返回上一步
                </Button>
              </div>
            </div>
          </Card>
        </AnimatedContainer>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 如果没有结构化数据，显示 Markdown 预览 */}
      {!parseData?.structuredData && markdownContent && (
        <AnimatedContainer animation="fade" duration={300}>
          <Card className="border-l-4 border-l-primary-500">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">解析结果预览</h3>
                  <p className="text-gray-600">AI 已提取简历内容，请在下一步确认或修改</p>
                </div>
                <div className="text-sm px-3 py-1 bg-primary-100 text-primary-700 rounded-full">
                  {markdownContent.length} 字符
                </div>
              </div>
              <div className="bg-gray-900 text-gray-100 rounded-lg p-4 font-mono text-sm overflow-auto max-h-96">
                <pre className="whitespace-pre-wrap">{markdownContent}</pre>
              </div>
            </div>
          </Card>
        </AnimatedContainer>
      )}

      {renderPersonalInfo()}
      {renderEducation()}
      {renderWorkExperience()}
      {renderActions()}
    </div>
  )
}

export default EditStep