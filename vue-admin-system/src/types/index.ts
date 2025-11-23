// 用户类型
export interface User {
  id: number
  username: string
  email: string
  avatar?: string
  role: string
  status: 'active' | 'inactive'
  createTime: string
}

// 角色类型
export interface Role {
  id: number
  name: string
  description: string
  permissions: string[]
  status: 'active' | 'inactive'
}

// 菜单类型
export interface Menu {
  id: number
  name: string
  path: string
  icon: string
  component?: string
  children?: Menu[]
  meta?: {
    title: string
    requireAuth: boolean
    roles?: string[]
  }
}

// API响应类型
export interface ApiResponse<T = any> {
  code: number
  message: string
  data: T
}

// 分页类型
export interface PageInfo {
  page: number
  pageSize: number
  total: number
}

// 分页响应
export interface PageResponse<T = any> {
  list: T[]
  pageInfo: PageInfo
}

// 登录表单
export interface LoginForm {
  username: string
  password: string
  remember?: boolean
}

// 用户信息响应
export interface UserInfo {
  id: number
  username: string
  email: string
  avatar?: string
  roles: string[]
  permissions: string[]
}