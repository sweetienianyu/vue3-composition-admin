import axios from 'axios'
import { ElMessage } from 'element-plus'
import type { ApiResponse } from '@/types'
import router from '@/router'

// 创建axios实例
const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 模拟API数据
const mockData = {
  // 登录
  '/auth/login': {
    code: 200,
    message: '登录成功',
    data: {
      token: 'mock-token-' + Date.now(),
      user: {
        id: 1,
        username: 'admin',
        email: 'admin@example.com',
        role: 'admin'
      }
    }
  },
  
  // 获取用户信息
  '/auth/userinfo': {
    code: 200,
    message: '获取成功',
    data: {
      id: 1,
      username: 'admin',
      email: 'admin@example.com',
      avatar: '',
      roles: ['admin'],
      permissions: ['user:add', 'user:edit', 'user:delete', 'role:add', 'role:edit', 'role:delete']
    }
  }
}

// 模拟API请求
function mockRequest(url: string, method: string = 'GET', data?: any) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const mockUrl = Object.keys(mockData).find(key => url.includes(key))
      if (mockUrl) {
        resolve(mockData[mockUrl as keyof typeof mockData])
      } else {
        reject({ code: 404, message: '接口不存在' })
      }
    }, 500)
  })
}

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    // 开发环境下使用模拟数据
    if (import.meta.env.DEV && config.url) {
      if (config.url.includes('/auth/login') || config.url.includes('/auth/userinfo')) {
        return Promise.resolve(config)
      }
    }
    
    // 添加token
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    const { data } = response
    
    // 开发环境下处理模拟数据
    if (import.meta.env.DEV && response.config.url) {
      if (response.config.url.includes('/auth/login') || response.config.url.includes('/auth/userinfo')) {
        return data
      }
    }
    
    // 处理业务逻辑错误
    if (data.code !== 200) {
      ElMessage.error(data.message || '请求失败')
      
      // token过期或无效
      if (data.code === 401) {
        // localStorage.removeItem('token')
        router.push('/login')
      }
      
      return Promise.reject(new Error(data.message || '请求失败'))
    }
    
    return data
  },
  (error) => {
    // 处理网络错误
    if (error.response?.status === 401) {
      
      // localStorage.removeItem('token')
      router.push('/login')
      ElMessage.error('登录已过期，请重新登录')
    } else if (error.response?.status === 500) {
      ElMessage.error('服务器内部错误')
    } else if (error.message?.includes('timeout')) {
      ElMessage.error('请求超时')
    } else {
      ElMessage.error(error.message || '网络错误')
    }
    
    return Promise.reject(error)
  }
)

// 重写请求方法以支持模拟数据
const originalRequest = request.request
request.request = async function(config: any) {
  // 开发环境下使用模拟数据
  if (import.meta.env.DEV && config.url) {
    if (config.url.includes('/auth/login') || config.url.includes('/auth/userinfo')) {
      try {
        const mockData = await mockRequest(config.url, config.method, config.data)
        return { data: mockData }
      } catch (error) {
        return Promise.reject(error)
      }
    }
  }
  
  return originalRequest.call(this, config)
}

export default request