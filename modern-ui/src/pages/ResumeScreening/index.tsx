import React, { useState } from 'react'
import { Filter, Upload, FileText, Users, ChevronRight, ChevronLeft, BarChart3 } from 'lucide-react'
import Header from '../../components/layout/Header'
import SidebarProgress from '../../components/layout/SidebarProgress'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import AnimatedContainer from '../../components/ui/AnimatedContainer'
import toast from 'react-hot-toast'

const ResumeScreeningPage: React.FC = () => {
  const steps = [
    { id: 'requirements', title: '设置岗位要求', description: '定义招聘需求', icon: <Filter className="w-5 h-5" /> },
    { id: 'upload', title: '上传简历', description: '批量上传候选人简历', icon: <Upload className="w-5 h-5" /> },
    { id: 'analysis', title: 'AI分析', description: '智能匹配和分析', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'results', title: '查看结果', description: '候选人排名和详情', icon: <Users className="w-5 h-5" /> },
  ]

  const [currentStep, setCurrentStep] = useState(0)
  const [jobTitle, setJobTitle] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [candidates, setCandidates] = useState<any[]>([])
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null)
  const [processingLog, setProcessingLog] = useState<string[]>([])

  const handleFilesSelected = (files: File[]) => {
    setUploadedFiles(prev => [...prev, ...files])
  }

  const handleRemoveFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleNextStep = () => {
    if (currentStep < steps.length - 1) setCurrentStep(p => p + 1)
  }

  const handlePrevStep = () => {
    if (currentStep > 0) setCurrentStep(p => p - 1)
  }

  const addLog = (msg: string) => {
    setProcessingLog(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`])
  }

  const handleStartScreening = async () => {
    console.log('=== HANDLE START SCREENING ===')
    console.log('uploadedFiles:', uploadedFiles.length, uploadedFiles.map((f: File) => f.name))

    if (uploadedFiles.length === 0) {
      toast.error('请先上传简历文件')
      return
    }

    setIsProcessing(true)
    setCandidates([])
    setSelectedCandidate(null)
    setProcessingLog([])
    setCurrentStep(2)

    try {
      addLog('开始筛选...')
      const jobRequirements = `${jobTitle || '未指定岗位'}\n\n${jobDescription || '无具体描述'}`
      const scoredCandidates: any[] = []

      for (let i = 0; i < uploadedFiles.length; i++) {
        const file = uploadedFiles[i]
        addLog(`[${i+1}/${uploadedFiles.length}] 处理: ${file.name}`)

        try {
          // 1) Upload
          addLog(`  上传PDF...`)
          const fd = new FormData()
          fd.append('pdf', file)
          const up = await fetch('/upload', { method: 'POST', body: fd })
          console.log('/upload status:', up.status)
          if (!up.ok) throw new Error(`上传失败 ${up.status}: ${await up.text()}`)
          const upR = await up.json()
          console.log('/upload result:', JSON.stringify(upR))
          addLog(`  ✓ 上传成功`)

          // 2) Convert
          addLog(`  转换Markdown...`)
          const convBody: any = upR.useV4 ? { batchId: upR.batchId, useV4: true } : { taskId: upR.taskId }
          const cv = await fetch('/convert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(convBody) })
          console.log('/convert status:', cv.status)
          if (!cv.ok) throw new Error(`转换失败 ${cv.status}: ${await cv.text()}`)
          const cvR = await cv.json()
          const md = cvR.markdown || ''
          console.log('markdown length:', md.length)
          addLog(`  ✓ 转换成功 (${md.length}字符)`)

          // 3) Score
          addLog(`  AI评分...`)
          const sc = await fetch('/api/screen/score-one', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jobRequirements, candidateResume: md, candidateFormData: cvR.formData || {}, index: i })
          })
          console.log('/api/screen/score-one status:', sc.status)
          if (!sc.ok) throw new Error(`评分失败 ${sc.status}: ${await sc.text()}`)
          const scR = await sc.json()
          console.log('score result:', JSON.stringify(scR))
          if (!scR.success) throw new Error(scR.error || '评分失败')

          const s = scR.score
          const c = { id: i+1, name: s.name || `候选人${i+1}`, score: s.overall_score||0, match: s.match_score||0, fileName: file.name, strengths: s.strengths||[], weaknesses: s.weaknesses||[], reason: s.reason||'', experience: 'N/A', education: 'N/A' }
          scoredCandidates.push(c)
          setCandidates([...scoredCandidates].sort((a,b) => b.score - a.score))
          // 不自动选中，让用户自己点击
          addLog(`  ✓ 评分完成: ${c.name} - ${c.score}分`)
          setCurrentStep(3)
        } catch (e: any) {
          console.error('File error:', e)
          addLog(`  ✗ 失败: ${e.message}`)
        }
      }

      if (scoredCandidates.length === 0) {
        addLog('✗ 全部处理失败')
        toast.error('所有文件处理失败')
        return
      }

      addLog(`完成 ${scoredCandidates.length}/${uploadedFiles.length}`)

      if (scoredCandidates.length > 1) {
        addLog('最终排名...')
        try {
          const rk = await fetch('/api/screen/rank-all', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jobRequirements, candidates: scoredCandidates.map((c:any) => ({ name: c.name, fileName: c.fileName, match_score: c.match, overall_score: c.score, strengths: c.strengths, weaknesses: c.weaknesses, reason: c.reason })) })
          })
          if (rk.ok) {
            const rkR = await rk.json()
            if (rkR.success && rkR.ranking) {
              setCandidates(rkR.ranking.map((r:any, idx:number) => ({ ...r, id: idx+1, score: r.overall_score, match: r.match_score, experience: 'N/A', education: 'N/A' })))
              setSelectedCandidate(null) // 不自动选中
              addLog('✓ 排名完成')
            }
          }
        } catch (e) { /* skip */ }
      }

      addLog(`✓ 筛选完成！共 ${scoredCandidates.length} 位候选人`)
    } catch (err: any) {
      console.error('Unhandled:', err)
      addLog('✗ 错误: ' + err.message)
      toast.error('筛选失败')
    } finally {
      setIsProcessing(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <AnimatedContainer animation="fade" duration={500}>
            <Card className="h-full">
              <div className="p-6">
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">设置岗位要求</h3>
                  <p className="text-gray-600">定义您要招聘的岗位具体需求</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">岗位名称</label>
                    <Input value={jobTitle} onChange={setJobTitle} placeholder="如：前端开发工程师" className="w-full" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">岗位描述 & 任职要求</label>
                    <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder="岗位职责、技能要求、学历、经验、薪资..." className="w-full h-40 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
                  </div>
                </div>
                <div className="mt-8">
                  <Button variant="primary" onClick={handleNextStep} disabled={!jobTitle.trim()} className="w-full">下一步：上传简历</Button>
                </div>
              </div>
            </Card>
          </AnimatedContainer>
        )
      case 1:
        return (
          <AnimatedContainer animation="fade" duration={500}>
            <Card className="h-full">
              <div className="p-6">
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">上传简历</h3>
                  <p className="text-gray-600">批量上传候选人简历文件（支持PDF格式）</p>
                </div>
                <div className="mb-6">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-primary-500 transition-colors" onClick={() => document.getElementById('resume-upload-input')?.click()}>
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">点击或拖拽上传多个PDF简历</p>
                  </div>
                  <input id="resume-upload-input" type="file" multiple accept=".pdf" className="hidden" onChange={(e) => { if (e.target.files) handleFilesSelected(Array.from(e.target.files)) }} />
                </div>
                {uploadedFiles.length > 0 && (
                  <div className="mb-6">
                    <div className="text-sm font-medium text-gray-700 mb-2">已选择文件 ({uploadedFiles.length}个):</div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {uploadedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <FileText className="w-5 h-5 text-gray-500" />
                            <div>
                              <div className="text-sm font-medium text-gray-900 truncate max-w-[200px]">{file.name}</div>
                              <div className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                            </div>
                          </div>
                          <button onClick={() => handleRemoveFile(index)} className="text-gray-400 hover:text-red-500">×</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex space-x-3 mt-8">
                  <Button variant="secondary" onClick={handlePrevStep} className="flex-1" icon={<ChevronLeft className="w-4 h-4" />}>上一步</Button>
                  <Button variant="primary" onClick={handleStartScreening} disabled={uploadedFiles.length === 0} className="flex-1" icon={<ChevronRight className="w-4 h-4" />}>开始筛选</Button>
                </div>
              </div>
            </Card>
          </AnimatedContainer>
        )
      case 2:
        return (
          <AnimatedContainer animation="fade" duration={500}>
            <Card className="h-full">
              <div className="p-6">
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">AI分析中</h3>
                  <p className="text-gray-600">正在分析 {uploadedFiles.length} 份简历</p>
                </div>
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 mb-4">
                    <BarChart3 className="w-8 h-8 text-primary-600" />
                  </div>
                  <h4 className="text-lg font-medium text-gray-900 mb-2">正在分析 {uploadedFiles.length} 份简历</h4>
                  <p className="text-gray-600 mb-6">AI正在计算候选人与岗位要求的匹配度</p>
                  {processingLog.length > 0 && (
                    <div className="mt-6">
                      <div className="text-sm font-medium text-gray-700 mb-2">处理进度</div>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {processingLog.map((log, index) => (
                          <div key={index} className="text-xs text-gray-600 p-2 bg-gray-50 rounded">{log}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </AnimatedContainer>
        )
      case 3:
        return (
          <AnimatedContainer animation="fade" duration={500}>
            <Card className="h-full">
              <div className="p-6">
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">筛选结果</h3>
                  <p className="text-gray-600">共发现 {candidates.length} 位匹配的候选人</p>
                </div>
                {candidates.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                      <div className="mb-4"><h4 className="font-semibold text-gray-900 mb-3">候选人排行</h4></div>
                      <div className="space-y-3">
                        {candidates.map((candidate, index) => (
                          <div key={candidate.id} className={`p-4 rounded-lg cursor-pointer transition-all ${selectedCandidate?.id === candidate.id ? 'bg-primary-50 border-2 border-primary-200' : 'bg-white border border-gray-200 hover:border-gray-300'}`} onClick={() => setSelectedCandidate(candidate)}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4">
                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                                  <span className="text-sm font-medium">{index < 3 ? ['🥇','🥈','🥉'][index] : index + 1}</span>
                                </div>
                                <div>
                                  <h5 className="font-medium text-gray-900">{candidate.name}</h5>
                                  <p className="text-sm text-gray-600">{candidate.strengths && candidate.strengths.length > 0 ? `优势: ${candidate.strengths.slice(0, 2).join(', ')}` : '分析完成'}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xl font-bold text-gray-900">{candidate.score}分</div>
                                <div className="text-xs text-gray-500">匹配度: {candidate.match}%</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-4"><h4 className="font-semibold text-gray-900 mb-3">候选人详情</h4></div>
                      {selectedCandidate ? (
                        <div className="space-y-4">
                          <div className="p-4 bg-gray-50 rounded-lg">
                            <h5 className="font-medium text-gray-900 mb-3">{selectedCandidate.name}</h5>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div><span className="text-gray-600">综合评分:</span><span className="ml-2 font-medium">{selectedCandidate.score}分</span></div>
                              <div><span className="text-gray-600">匹配度:</span><span className="ml-2 font-medium">{selectedCandidate.match}%</span></div>
                              <div className="col-span-2"><span className="text-gray-600">推荐理由:</span><span className="ml-2 font-medium">{selectedCandidate.reason || '无'}</span></div>
                            </div>
                          </div>
                          {selectedCandidate.strengths && selectedCandidate.strengths.length > 0 && (
                            <div><h6 className="font-medium text-gray-900 mb-2">优点</h6><div className="space-y-2">{selectedCandidate.strengths.map((s: string, idx: number) => (<div key={idx} className="p-3 bg-green-50 border border-green-200 rounded"><div className="flex items-center"><span className="text-green-600 mr-2">✓</span><span className="text-gray-900">{s}</span></div></div>))}</div></div>
                          )}
                          {selectedCandidate.weaknesses && selectedCandidate.weaknesses.length > 0 && (
                            <div><h6 className="font-medium text-gray-900 mb-2">改进建议</h6><div className="space-y-2">{selectedCandidate.weaknesses.map((w: string, idx: number) => (<div key={idx} className="p-3 bg-yellow-50 border border-yellow-200 rounded"><div className="flex items-center"><span className="text-yellow-600 mr-2">!</span><span className="text-gray-900">{w}</span></div></div>))}</div></div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-10 text-gray-500">
                          <div className="text-4xl mb-4">👆</div>
                          <p>点击左侧候选人查看详细优缺点</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-10"><div className="text-4xl mb-4">📋</div><p className="text-gray-600">没有找到匹配的候选人</p></div>
                )}
                <div className="mt-8"><Button variant="secondary" onClick={() => { setCurrentStep(0); setCandidates([]); setProcessingLog([]) }} className="w-full">重新开始筛选</Button></div>
              </div>
            </Card>
          </AnimatedContainer>
        )
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1">
            <AnimatedContainer animation="slide-right" duration={500}>
              <SidebarProgress steps={steps.map((step, index) => ({ id: step.id, title: step.title, description: step.description, status: index === currentStep ? 'active' : index < currentStep ? 'completed' : 'pending' }))} currentStepIndex={currentStep} title="简历筛选步骤" />
            </AnimatedContainer>
            <AnimatedContainer animation="fade" delay={200} duration={500} className="mt-6">
              <Card className="bg-white">
                <div className="p-4">
                  <h4 className="font-medium text-gray-900 mb-3">筛选统计</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between"><span className="text-sm text-gray-600">岗位要求</span><span className={`text-sm font-medium ${jobTitle ? 'text-green-600' : 'text-gray-400'}`}>{jobTitle ? '✓ 已设置' : '未设置'}</span></div>
                    <div className="flex items-center justify-between"><span className="text-sm text-gray-600">上传简历</span><span className="text-sm font-medium text-blue-600">{uploadedFiles.length} 份</span></div>
                  </div>
                </div>
              </Card>
            </AnimatedContainer>
          </div>
          <div className="lg:col-span-3">
            <AnimatedContainer animation="fade" duration={500}>
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">简历筛选</h1>
                <p className="text-gray-600">通过AI智能分析，快速筛选匹配岗位的最佳候选人</p>
              </div>
            </AnimatedContainer>
            {renderStepContent()}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResumeScreeningPage
