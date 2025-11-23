<template>
  <div class="sidebar-container">
    <!-- Logo -->
    <div class="sidebar-header">
      <div class="logo">
        <el-icon size="32" color="#409EFF">
          <Platform />
        </el-icon>
        <span v-if="!isCollapse" class="logo-text">管理后台</span>
      </div>
    </div>
    
    <!-- 菜单 -->
    <el-menu
      :default-active="activeMenu"
      :collapse="isCollapse"
      :unique-opened="true"
      background-color="#304156"
      text-color="#bfcbd9"
      active-text-color="#409EFF"
      router
      class="sidebar-menu"
    >
      <template v-for="menu in menuList" :key="menu.id">
        <!-- 单级菜单 -->
        <el-menu-item
          v-if="!menu.children || menu.children.length === 0"
          :index="menu.path"
        >
          <el-icon>
            <component :is="menu.icon" />
          </el-icon>
          <template #title>{{ menu.meta?.title }}</template>
        </el-menu-item>
        
        <!-- 多级菜单 -->
        <el-sub-menu
          v-else
          :index="menu.path"
        >
          <template #title>
            <el-icon>
              <component :is="menu.icon" />
            </el-icon>
            <span>{{ menu.meta?.title }}</span>
          </template>
          
          <el-menu-item
            v-for="child in menu.children"
            :key="child.id"
            :index="child.path"
          >
            <el-icon>
              <component :is="child.icon" />
            </el-icon>
            <template #title>{{ child.meta?.title }}</template>
          </el-menu-item>
        </el-sub-menu>
      </template>
    </el-menu>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useMenuStore } from '@/stores/menu'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const menuStore = useMenuStore()
const appStore = useAppStore()
const authStore = useAuthStore()

const menuList = computed(() => {
  const roles = authStore.userInfo?.roles || []
  return roles.length ? menuStore.getMenusByRole(roles) : menuStore.menuList
})
const isCollapse = computed(() => appStore.sidebarCollapsed)

const activeMenu = computed(() => {
  const { path } = route
  return path
})
</script>

<style scoped>
.sidebar-container {
  width: v-bind('isCollapse ? "64px" : "200px"');
  background: #304156;
  transition: width 0.3s;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid #434a50;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo-text {
  font-size: 18px;
  font-weight: bold;
  color: white;
  white-space: nowrap;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
}

:deep(.el-menu) {
  border-right: none;
}

:deep(.el-menu-item:hover) {
  background-color: #263445 !important;
}

:deep(.el-sub-menu__title:hover) {
  background-color: #263445 !important;
}
</style>