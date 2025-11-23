import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

// 创建axios实例
const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

//

// 请求拦截器
request.interceptors.request.use(
  (config) => {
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
    
    // 处理业务逻辑错误
    if (data.code !== 200) {
      ElMessage.error(data.message || '请求失败')
      
      // token过期或无效
      if (data.code === 401) {
        localStorage.removeItem('token')
        router.push('/login')
      }
      
      return Promise.reject(new Error(data.message || '请求失败'))
    }
    
    return data
  },
  (error) => {
    const status = error.response?.status
    const apiMsg = error.response?.data?.message
    const url = error.config?.url || ''

    if (status === 401) {
      if (!url.includes('/auth/login')) {
        localStorage.removeItem('token')
        router.push('/login')
      }
      ElMessage.error(apiMsg || '未授权或登录已过期')
    } else if (status === 500) {
      ElMessage.error(apiMsg || '服务器内部错误')
    } else if (error.message?.includes('timeout')) {
      ElMessage.error('请求超时')
    } else {
      ElMessage.error(apiMsg || error.message || '网络错误')
    }
    return Promise.reject(error)
  }
)

export default request