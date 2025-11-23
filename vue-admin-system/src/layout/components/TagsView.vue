<template>
  <div class="tags-view-container">
    <div class="tags-wrapper">
      <div
        v-for="tag in visitedViews"
        :key="tag.path"
        class="tag-item"
        :class="{ active: isActive(tag) }"
        @click="goToTag(tag)"
      >
        <span class="tag-title">{{ tag.title }}</span>
        <el-icon
          v-if="!tag.affix"
          size="12"
          class="tag-close"
          @click.stop="closeTag(tag)"
        >
          <Close />
        </el-icon>
      </div>
    </div>
    
    <!-- 右键菜单 -->
    <div
      v-if="contextMenuVisible"
      class="context-menu"
      :style="{ left: contextMenuLeft + 'px', top: contextMenuTop + 'px' }"
    >
      <div class="menu-item" @click="closeOthersTags">
        <el-icon size="14"><Close /></el-icon>
        关闭其他
      </div>
      <div class="menu-item" @click="closeAllTags">
        <el-icon size="14"><CircleClose /></el-icon>
        关闭所有
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'

interface TagView {
  path: string
  name: string
  title: string
  affix?: boolean
}

const route = useRoute()
const router = useRouter()

const visitedViews = ref<TagView[]>([])
const contextMenuVisible = ref(false)
const contextMenuLeft = ref(0)
const contextMenuTop = ref(0)
const selectedTag = ref<TagView>()

// 计算当前激活的标签
const isActive = (tag: TagView) => {
  return tag.path === route.path
}

// 添加标签
const addTag = () => {
  const { path, name, meta } = route
  const tag: TagView = {
    path,
    name: name as string,
    title: meta?.title as string || '未命名',
    affix: path === '/dashboard' // 仪表盘标签固定
  }
  
  // 检查是否已存在
  const exists = visitedViews.value.some(view => view.path === tag.path)
  if (!exists) {
    visitedViews.value.push(tag)
  }
}

// 跳转到标签
const goToTag = (tag: TagView) => {
  router.push(tag.path)
}

// 关闭标签
const closeTag = (tag: TagView) => {
  const index = visitedViews.value.findIndex(view => view.path === tag.path)
  if (index > -1) {
    visitedViews.value.splice(index, 1)
    
    // 如果关闭的是当前激活的标签，跳转到前一个标签
    if (isActive(tag)) {
      const prevTag = visitedViews.value[index - 1] || visitedViews.value[0]
      if (prevTag) {
        goToTag(prevTag)
      }
    }
  }
}

// 关闭其他标签
const closeOthersTags = () => {
  if (selectedTag.value) {
    visitedViews.value = visitedViews.value.filter(view => 
      view.affix || view.path === selectedTag.value!.path
    )
    goToTag(selectedTag.value)
  }
  hideContextMenu()
}

// 关闭所有标签
const closeAllTags = () => {
  visitedViews.value = visitedViews.value.filter(view => view.affix)
  const affixTag = visitedViews.value.find(view => view.affix)
  if (affixTag) {
    goToTag(affixTag)
  }
  hideContextMenu()
}

// 显示右键菜单
const showContextMenu = (tag: TagView, event: MouseEvent) => {
  selectedTag.value = tag
  contextMenuLeft.value = event.clientX
  contextMenuTop.value = event.clientY
  contextMenuVisible.value = true
}

// 隐藏右键菜单
const hideContextMenu = () => {
  contextMenuVisible.value = false
}

// 监听路由变化
watch(() => route.path, () => {
  addTag()
})

// 初始化时添加仪表盘标签
addTag()

// 点击其他地方隐藏右键菜单
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (!target.closest('.context-menu')) {
    hideContextMenu()
  }
}

// 添加事件监听
nextTick(() => {
  document.addEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.tags-view-container {
  height: 34px;
  background: white;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  padding: 0 10px;
  position: relative;
}

.tags-wrapper {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  flex: 1;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: #f4f4f5;
  border: 1px solid #e9e9eb;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
  white-space: nowrap;
  user-select: none;
}

.tag-item:hover {
  background: #e9e9eb;
}

.tag-item.active {
  background: #409eff;
  color: white;
  border-color: #409eff;
}

.tag-title {
  font-size: 12px;
}

.tag-close {
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.3s;
}

.tag-close:hover {
  opacity: 1;
}

.context-menu {
  position: fixed;
  background: white;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  z-index: 9999;
  padding: 4px 0;
  min-width: 120px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.menu-item:hover {
  background: #f5f7fa;
}

.tags-wrapper::-webkit-scrollbar {
  height: 4px;
}

.tags-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.tags-wrapper::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 2px;
}
</style>