import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Menu } from '@/types'

export const useMenuStore = defineStore('menu', () => {
  // 菜单列表
  const menuList = ref<Menu[]>([
    {
      id: 1,
      name: 'Dashboard',
      path: '/dashboard',
      icon: 'Monitor',
      meta: {
        title: '仪表盘',
        requireAuth: true
      }
    },
    {
      id: 2,
      name: 'System',
      path: '/system',
      icon: 'Setting',
      meta: {
        title: '系统管理',
        requireAuth: true
      },
      children: [
        {
          id: 21,
          name: 'User',
          path: '/system/user',
          icon: 'User',
          meta: {
            title: '用户管理',
            requireAuth: true,
            roles: ['admin']
          }
        },
        {
          id: 22,
          name: 'Role',
          path: '/system/role',
          icon: 'Avatar',
          meta: {
            title: '角色管理',
            requireAuth: true,
            roles: ['admin']
          }
        },
        {
          id: 23,
          name: 'Menu',
          path: '/system/menu',
          icon: 'Menu',
          meta: {
            title: '菜单管理',
            requireAuth: true,
            roles: ['admin']
          }
        }
      ]
    },
    {
      id: 3,
      name: 'Content',
      path: '/content',
      icon: 'Document',
      meta: {
        title: '内容管理',
        requireAuth: true
      },
      children: [
        {
          id: 31,
          name: 'Article',
          path: '/content/article',
          icon: 'DocumentText',
          meta: {
            title: '文章管理',
            requireAuth: true
          }
        },
        {
          id: 32,
          name: 'File',
          path: '/content/file',
          icon: 'Folder',
          meta: {
            title: '文件管理',
            requireAuth: true
          }
        }
      ]
    }
  ])
  
  // 扁平化菜单（用于权限判断）
  const flattenMenu = (menus: Menu[]): Menu[] => {
    const result: Menu[] = []
    menus.forEach(menu => {
      result.push(menu)
      if (menu.children) {
        result.push(...flattenMenu(menu.children))
      }
    })
    return result
  }
  
  // 获取所有菜单
  const getAllMenus = () => {
    return flattenMenu(menuList.value)
  }
  
  // 根据角色获取菜单（不修改原菜单，返回新数组）
  const getMenusByRole = (roles: string[]) => {
    const filterMenu = (menus: Menu[]): Menu[] => {
      return menus
        .map(menu => {
          const children = menu.children ? filterMenu(menu.children) : undefined
          return { ...menu, children }
        })
        .filter(menu => {
          if (menu.meta?.roles && !menu.meta.roles.some(role => roles.includes(role))) {
            return false
          }
          return true
        })
    }
    return filterMenu(menuList.value)
  }
  
  return {
    menuList,
    getAllMenus,
    getMenusByRole
  }
})