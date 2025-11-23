import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserInfo } from '@/types'
import request from '@/utils/request'

export const useAuthStore = defineStore('auth', () => {
  // 状态
  const token = ref<string>(localStorage.getItem('token') || '')
  const userInfo = ref<UserInfo | null>(null)
  
  // 计算属性
  const isLoggedIn = computed(() => !!token.value)
  const hasRole = computed(() => (role: string) => {
    return userInfo.value?.roles.includes(role) || false
  })
  const hasPermission = computed(() => (permission: string) => {
    return userInfo.value?.permissions.includes(permission) || false
  })
  
  // 登录
  const login = async (username: string, password: string) => {
    try {
      // 开发环境下使用模拟登录
      if (import.meta.env.DEV) {
        // 模拟登录验证
        if (username && password) {
          const mockToken = 'mock-token-' + Date.now()
          token.value = mockToken
          localStorage.setItem('token', token.value)
          
          // 设置模拟用户信息
          userInfo.value = {
            id: 1,
            username: username,
            email: username + '@example.com',
            avatar: '',
            roles: ['admin'],
            permissions: ['user:add', 'user:edit', 'user:delete', 'role:add', 'role:edit', 'role:delete']
          }
          
          return { code: 200, message: '登录成功', data: { token: mockToken } }
        } else {
          throw new Error('用户名或密码不能为空')
        }
      } else {
        // 生产环境下使用真实API
        const response = await request.post('/auth/login', { username, password })
        token.value = response.data.token
        localStorage.setItem('token', token.value)
        
        // 获取用户信息
        await getUserInfo()
        
        return response
      }
    } catch (error) {
      throw error
    }
  }
  
  // 获取用户信息
  const getUserInfo = async () => {
    try {
      // 开发环境下使用模拟数据
      if (import.meta.env.DEV) {
        if (userInfo.value) {
          return { code: 200, message: '获取成功', data: userInfo.value }
        } else {
          throw new Error('用户信息不存在')
        }
      } else {
        // 生产环境下使用真实API
        const response = await request.get('/auth/userinfo')
        userInfo.value = response.data
        return response
      }
    } catch (error) {
      throw error
    }
  }
  
  // 登出
  const logout = () => {
    token.value = ''
    userInfo.value = null
    // localStorage.removeItem('token')
  }
  
  // 更新token
  const setToken = (newToken: string) => {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }
  
  return {
    token,
    userInfo,
    isLoggedIn,
    hasRole,
    hasPermission,
    login,
    getUserInfo,
    logout,
    setToken
  }
})