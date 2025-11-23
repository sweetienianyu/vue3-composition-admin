import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserInfo } from '@/types'
import request from '@/utils/request'

export const useAuthStore = defineStore('auth', () => {
  // 状态
  const token = ref<string>(localStorage.getItem('token') || '')
  const userInfo = ref<UserInfo | null>(null)
  
  const isLoggedIn = computed(() => !!token.value)
  const hasRole = (role: string) => {
    return (userInfo.value?.roles || []).includes(role)
  }
  const hasPermission = (permission: string) => {
    return (userInfo.value?.permissions || []).includes(permission)
  }
  
  // 登录
  const login = async (username: string, password: string) => {
    try {
      const response = await request.post('/auth/login', { username, password })
      const t = ((response as any)?.data?.token ?? (response as any)?.token ?? '')
      token.value = t
      localStorage.setItem('token', token.value)
      await getUserInfo()
      return response
    } catch (error) {
      throw error
    }
  }
  
  // 获取用户信息
  const getUserInfo = async () => {
    try {
      const response = await request.get('/auth/userinfo')
      userInfo.value = response.data
      return response
    } catch (error) {
      throw error
    }
  }
  
  // 登出
  const logout = () => {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
  }
  
  // 更新token
  const setToken = (newToken: string) => {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }

  const setRoles = (roles: string[]) => {
    if (!userInfo.value) return
    userInfo.value.roles = roles
    if (roles.includes('admin')) {
      userInfo.value.permissions = ['user:add', 'user:edit', 'user:delete', 'role:add', 'role:edit', 'role:delete']
    } else {
      userInfo.value.permissions = []
    }
  }

  const register = async (username: string, password: string) => {
    return request.post('/auth/register', { username, password })
  }

  const changePassword = async (oldPassword: string, newPassword: string) => {
    return request.post('/auth/change-password', { oldPassword, newPassword })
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
    setToken,
    setRoles,
    register,
    changePassword
  }
})