import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import NProgress from 'nprogress'

// 进度条配置
NProgress.configure({ showSpinner: false })

export function setupRouterGuard(router: any) {
  // 路由前置守卫
  router.beforeEach(async (to: RouteLocationNormalized, from: RouteLocationNormalized, next: NavigationGuardNext) => {
    // 开始进度条
    NProgress.start()
    
    const authStore = useAuthStore()
    
    // 设置页面标题
    document.title = to.meta?.title ? `${to.meta.title} - 管理后台` : '管理后台'
    
    // 不需要登录的页面直接放行
    if (to.meta?.requireAuth === false) {
      next()
      return
    }
    
    // 检查是否有token
    if (!authStore.isLoggedIn) {
      // 如果没有token，跳转到登录页
      if (to.path !== '/login') {
        next('/login')
      } else {
        next()
      }
      return
    }
    
    // 如果已登录但访问登录页，跳转到首页
    if (to.path === '/login') {
      next('/dashboard')
      return
    }
    
    // 检查角色权限
    if (to.meta?.roles && Array.isArray(to.meta.roles)) {
      const hasRole = to.meta.roles.some((role: string) => authStore.hasRole(role))
      if (!hasRole) {
        next('/403')
        return
      }
    }
    
    // 如果用户信息不存在，获取用户信息
    // if (!authStore.userInfo) {
    //   try {
    //     await authStore.getUserInfo()
    //   } catch (error) {
    //     console.log('sssss')
    //     // 获取用户信息失败，跳转到登录页
    //     // authStore.logout()
    //     next('/login')
    //     return
    //   }
    // }
    
    next()
  })
  
  // 路由后置守卫
  router.afterEach(() => {
    // 结束进度条
    NProgress.done()
  })
  
  // 错误处理
  router.onError((error: any) => {
    console.error('路由错误:', error)
    NProgress.done()
  })
}