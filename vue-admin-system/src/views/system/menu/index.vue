<template>
  <div class="menu-container">
    <el-card class="action-card">
      <el-button type="primary" @click="openAdd">
        <el-icon><Plus /></el-icon>
        新增菜单
      </el-button>
    </el-card>

    <el-card>
      <el-tree
        :data="treeData"
        node-key="id"
        default-expand-all
        :props="{ label: 'name', children: 'children' }"
      >
        <template #default="{ data }">
          <span class="node-text">{{ data.name }}<small class="path">{{ data.path }}</small></span>
          <span class="node-actions">
            <el-button link type="primary" size="small" @click="openEdit(data)">
              <el-icon><Edit /></el-icon>编辑
            </el-button>
            <el-button link type="danger" size="small" @click="remove(data)">
              <el-icon><Delete /></el-icon>删除
            </el-button>
          </span>
        </template>
      </el-tree>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="路径"><el-input v-model="form.path" /></el-form-item>
        <el-form-item label="父ID"><el-input v-model.number="form.parentId" type="number" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible=false">取消</el-button>
        <el-button type="primary" @click="submit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

interface MenuItem { id: number; name: string; path: string; parentId: number }

const list = ref<MenuItem[]>([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const submitLoading = ref(false)
const editingId = ref<number | null>(null)
const form = ref<MenuItem>({ id: 0, name: '', path: '', parentId: 0 })

const treeData = computed(() => {
  const map = new Map<number, any>()
  list.value.forEach(item => map.set(item.id, { ...item, children: [] }))
  const roots: any[] = []
  map.forEach(node => {
    if (node.parentId && map.get(node.parentId)) {
      map.get(node.parentId).children.push(node)
    } else {
      roots.push(node)
    }
  })
  return roots
})

const fetchList = async () => {
  try {
    const res = await request.get('/menus')
    list.value = res.data
  } catch {
    ElMessage.error('获取菜单失败')
  }
}

const openAdd = () => {
  dialogTitle.value = '新增菜单'
  editingId.value = null
  form.value = { id: 0, name: '', path: '', parentId: 0 }
  dialogVisible.value = true
}

const openEdit = (row: MenuItem) => {
  dialogTitle.value = '编辑菜单'
  editingId.value = row.id
  form.value = { ...row }
  dialogVisible.value = true
}

const submit = async () => {
  submitLoading.value = true
  try {
    if (editingId.value == null) {
      await request.post('/menus', { name: form.value.name, path: form.value.path, parentId: form.value.parentId })
      ElMessage.success('新增成功')
    } else {
      await request.put(`/menus/${editingId.value}`, { name: form.value.name, path: form.value.path, parentId: form.value.parentId })
      ElMessage.success('编辑成功')
    }
    dialogVisible.value = false
    fetchList()
  } catch {
    ElMessage.error('提交失败')
  } finally {
    submitLoading.value = false
  }
}

const remove = (row: MenuItem) => {
  ElMessageBox.confirm(`确定删除菜单“${row.name}”吗？`, '提示', { type: 'warning' }).then(async () => {
    await request.delete(`/menus/${row.id}`)
    ElMessage.success('删除成功')
    fetchList()
  })
}

onMounted(fetchList)
</script>

<style scoped>
.menu-container { padding: 0; }
.action-card { margin-bottom: 16px; }
.node-text { margin-right: 12px; }
.path { margin-left: 8px; color: #909399; }
.node-actions { margin-left: 12px; }
</style>