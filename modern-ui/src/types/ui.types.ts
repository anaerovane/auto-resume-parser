// 组件通用Props
export interface BaseComponentProps {
  className?: string
  style?: React.CSSProperties
  children?: React.ReactNode
}

// 按钮Props
export interface ButtonProps extends BaseComponentProps {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  loading?: boolean
  icon?: React.ReactNode
  iconPosition?: 'left' | 'right'
  onClick?: (e: React.MouseEvent) => void
  type?: 'button' | 'submit' | 'reset'
  fullWidth?: boolean
}

// 输入框Props
export interface InputProps extends BaseComponentProps {
  type?: 'text' | 'number' | 'email' | 'password' | 'tel' | 'date'
  placeholder?: string
  value?: string | number
  defaultValue?: string | number
  onChange?: (value: string, e: React.ChangeEvent) => void
  onFocus?: (e: React.FocusEvent) => void
  onBlur?: (e: React.FocusEvent) => void
  disabled?: boolean
  readonly?: boolean
  error?: string | boolean
  success?: boolean
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
  onEnter?: (value: any) => void
  min?: string | number
  max?: string | number
  step?: string | number
}

// 卡片Props
export interface CardProps extends BaseComponentProps {
  variant?: 'default' | 'outline' | 'ghost'
  hoverable?: boolean
  clickable?: boolean
  onClick?: (e: React.MouseEvent) => void
  header?: React.ReactNode
  footer?: React.ReactNode
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

// 进度条Props
export interface ProgressBarProps extends BaseComponentProps {
  value: number // 0-100
  max?: number
  showValue?: boolean
  variant?: 'primary' | 'success' | 'warning' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  animated?: boolean
  striped?: boolean
}

// 可折叠区域Props
export interface CollapsibleSectionProps extends BaseComponentProps {
  title: string
  defaultCollapsed?: boolean
  showToggle?: boolean
  onToggle?: (collapsed: boolean) => void
  header?: React.ReactNode
  icon?: React.ReactNode
  bordered?: boolean
}

// 进度步骤Props
export interface ProgressStep {
  id: string
  title: string
  description: string
  status: 'pending' | 'active' | 'completed'
  icon?: React.ReactNode
  component?: React.ComponentType<any> | React.ReactNode
}

export interface ProgressTrackerProps extends BaseComponentProps {
  steps: ProgressStep[]
  currentStep: number
  onStepChange?: (stepIndex: number) => void
  collapsible?: boolean
  title?: string
  variant?: 'horizontal' | 'vertical'
  showConnectors?: boolean
}

// 文件上传Props
export interface FileUploadProps extends BaseComponentProps {
  accept?: string
  multiple?: boolean
  maxSize?: number // MB
  maxFiles?: number
  disabled?: boolean
  onFilesSelected: (files: File[]) => void
  dragDrop?: boolean
  showPreview?: boolean
  showProgress?: boolean
}

// 模态框Props
export interface ModalProps extends BaseComponentProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  showCloseButton?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
  backdrop?: boolean
  closeOnBackdropClick?: boolean
}

// 通知Props
export interface NotificationProps {
  type: 'success' | 'error' | 'warning' | 'info'
  title?: string
  message: string
  duration?: number
  position?:
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right'
}

// 主题相关
export interface ThemeConfig {
  mode: 'light' | 'dark'
  primaryColor: string
  borderRadius: number
  fontFamily: string
  animations: boolean
}

// 布局相关
export interface LayoutState {
  sidebarCollapsed: boolean
  headerVisible: boolean
  footerVisible: boolean
  currentPage: string
  breadcrumbs: Array<{ label: string; path?: string }>
}