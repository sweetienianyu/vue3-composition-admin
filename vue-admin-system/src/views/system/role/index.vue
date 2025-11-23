<template>
  <div class="role-container">
    <el-card class="action-card">
      <el-button type="primary" @click="openAdd" v-permission="'role:add'">
        <el-icon><Plus /></el-icon>
        新增角色
      </el-button>
    </el-card>

    <el-card>
      <el-table :data="roles" border stripe v-loading="loading">
        <el-table-column type="index" width="60" />
        <el-table-column prop="name" label="名称" min-width="160" />
        <el-table-column prop="key" label="标识" width="160" />
        <el-table-column prop="desc" label="描述" min-width="200" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openEdit(row)" v-permission="'role:edit'">
              <el-icon><Edit /></el-icon>编辑
            </el-button>
            <el-button type="danger" link @click="remove(row)" v-permission="'role:delete'">
              <el-icon><Delete /></el-icon>删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="名称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="标识">
          <el-input v-model="form.key" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.desc" type="textarea" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible=false">取消</el-button>
        <el-button type="primary" @click="submit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

interface Role { id: number; name: string; key: string; desc?: string }

const roles = ref<Role[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const submitLoading = ref(false)
const editingId = ref<number | null>(null)
const form = ref<Role>({ id: 0, name: '', key: '', desc: '' })

const fetchList = async () => {
  loading.value = true
  try {
    const res = await request.get('/roles')
    roles.value = res.data
  } catch {
    ElMessage.error('获取角色失败')
  } finally {
    loading.value = false
  }
}

const openAdd = () => {
  dialogTitle.value = '新增角色'
  editingId.value = null
  form.value = { id: 0, name: '', key: '', desc: '' }
  dialogVisible.value = true
}

const openEdit = (row: Role) => {
  dialogTitle.value = '编辑角色'
  editingId.value = row.id
  form.value = { ...row }
  dialogVisible.value = true
}

const submit = async () => {
  submitLoading.value = true
  try {
    if (editingId.value == null) {
      await request.post('/roles', { name: form.value.name, key: form.value.key, desc: form.value.desc })
      ElMessage.success('新增成功')
    } else {
      await request.put(`/roles/${editingId.value}`, { name: form.value.name, key: form.value.key, desc: form.value.desc })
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

const remove = (row: Role) => {
  ElMessageBox.confirm(`确定删除角色“${row.name}”吗？`, '提示', { type: 'warning' }).then(async () => {
    await request.delete(`/roles/${row.id}`)
    ElMessage.success('删除成功')
    fetchList()
  })
}

onMounted(fetchList)
</script>

<style scoped>
.role-container { padding: 0; }
.action-card { margin-bottom: 16px; }
</style>