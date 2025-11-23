import { createRouter, createWebHistory } from 'vue-router'
import { setupRouterGuard } from './guard'
import Layout from '@/layout/index.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/login/index.vue'),
      meta: {
        title: '登录',
        requireAuth: false
      }
    },
    {
      path: '/403',
      name: '403',
      component: () => import('@/views/error/403.vue'),
      meta: {
        title: '无权限访问',
        requireAuth: false
      }
    },
    {
      path: '/',
      component: Layout,
      redirect: '/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'Dashboard',
          component: () => import('@/views/dashboard/index.vue'),
          meta: {
            title: '仪表盘',
            requireAuth: true
          }
        }
      ]
    },
    {
      path: '/system',
      component: Layout,
      redirect: '/system/user',
      meta: {
        title: '系统管理',
        requireAuth: true,
        roles: ['admin']
      },
      children: [
        {
          path: 'user',
          name: 'SystemUser',
          component: () => import('@/views/system/user/index.vue'),
          meta: {
            title: '用户管理',
            requireAuth: true,
            roles: ['admin']
          }
        },
        {
          path: 'role',
          name: 'SystemRole',
          component: () => import('@/views/system/role/index.vue'),
          meta: {
            title: '角色管理',
            requireAuth: true,
            roles: ['admin']
          }
        },
        {
          path: 'menu',
          name: 'SystemMenu',
          component: () => import('@/views/system/menu/index.vue'),
          meta: {
            title: '菜单管理',
            requireAuth: true,
            roles: ['admin']
          }
        }
      ]
    },
    {
      path: '/content',
      component: Layout,
      redirect: '/content/article',
      meta: {
        title: '内容管理',
        requireAuth: true
      },
      children: [
        {
          path: 'article',
          name: 'ContentArticle',
          component: () => import('@/views/content/article/index.vue'),
          meta: {
            title: '文章管理',
            requireAuth: true
          }
        },
        {
          path: 'file',
          name: 'ContentFile',
          component: () => import('@/views/content/file/index.vue'),
          meta: {
            title: '文件管理',
            requireAuth: true
          }
        }
      ]
    }
  ],
})

// 设置路由守卫
setupRouterGuard(router)

export default router
