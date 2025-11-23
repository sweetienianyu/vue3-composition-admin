<template>
  <div class="article-container">
    <el-card class="action-card">
      <el-button type="primary" @click="openAdd">
        <el-icon><Plus /></el-icon>
        新建文章
      </el-button>
    </el-card>

    <el-card>
      <el-table :data="articles" border stripe v-loading="loading">
        <el-table-column type="index" width="60" />
        <el-table-column prop="title" label="标题" min-width="200" />
        <el-table-column prop="author" label="作者" width="140" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.status==='published' ? 'success':'info'">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="openEdit(row)">
              <el-icon><Edit /></el-icon>编辑
            </el-button>
            <el-button type="primary" link @click="publish(row)" :disabled="row.status==='published'">
              <el-icon><Upload /></el-icon>发布
            </el-button>
            <el-button type="danger" link @click="remove(row)">
              <el-icon><Delete /></el-icon>删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="680px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题"><el-input v-model="form.title" /></el-form-item>
        <el-form-item label="作者"><el-input v-model="form.author" /></el-form-item>
        <el-form-item label="内容"><el-input v-model="form.content" type="textarea" rows="10" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible=false">取消</el-button>
        <el-button type="primary" @click="submit" :loading="submitLoading">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

interface Article { id: number; title: string; author: string; content: string; status: 'draft'|'published'; createdAt: number }

const articles = ref<Article[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const submitLoading = ref(false)
const editingId = ref<number | null>(null)
const form = ref<Article>({ id: 0, title: '', author: '', content: '', status: 'draft', createdAt: Date.now() })

const fetchList = async () => {
  loading.value = true
  try {
    const res = await request.get('/articles')
    articles.value = res.data
  } catch {
    ElMessage.error('获取文章失败')
  } finally {
    loading.value = false
  }
}

const openAdd = () => {
  dialogTitle.value = '新建文章'
  editingId.value = null
  form.value = { id: 0, title: '', author: '', content: '', status: 'draft', createdAt: Date.now() }
  dialogVisible.value = true
}

const openEdit = (row: Article) => {
  dialogTitle.value = '编辑文章'
  editingId.value = row.id
  form.value = { ...row }
  dialogVisible.value = true
}

const submit = async () => {
  submitLoading.value = true
  try {
    if (editingId.value == null) {
      await request.post('/articles', { title: form.value.title, author: form.value.author, content: form.value.content })
      ElMessage.success('新增成功')
    } else {
      await request.put(`/articles/${editingId.value}`, { title: form.value.title, author: form.value.author, content: form.value.content })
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

const publish = async (row: Article) => {
  try {
    await request.put(`/articles/${row.id}`, { status: 'published' })
    ElMessage.success('已发布')
    fetchList()
  } catch {
    ElMessage.error('发布失败')
  }
}

const remove = (row: Article) => {
  ElMessageBox.confirm(`确定删除文章“${row.title}”吗？`, '提示', { type: 'warning' }).then(async () => {
    await request.delete(`/articles/${row.id}`)
    ElMessage.success('删除成功')
    fetchList()
  })
}

const formatTime = (ts: number) => {
  const d = new Date(ts)
  const pad = (n: number) => `${n}`.padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

onMounted(fetchList)
</script>

<style scoped>
.article-container { padding: 0; }
.action-card { margin-bottom: 16px; }
</style>