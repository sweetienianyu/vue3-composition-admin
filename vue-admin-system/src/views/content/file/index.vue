<template>
  <div class="file-container">
    <el-card class="upload-card">
      <el-upload
        action="/"
        :http-request="handleUpload"
        :show-file-list="false"
        multiple
        drag
      >
        <el-icon class="upload-icon"><UploadFilled /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <div class="el-upload__tip">支持图片、文档等常见格式</div>
      </el-upload>
    </el-card>

    <el-card class="table-card">
      <div class="table-actions">
        <el-input v-model="keyword" placeholder="搜索文件名" clearable style="max-width: 240px" />
        <div class="spacer"></div>
        <el-button @click="refresh">刷新</el-button>
        <el-button type="danger" @click="clearAll" :disabled="files.length===0">清空所有</el-button>
      </div>

      <el-table :data="pagedFiles" border stripe v-loading="loading">
        <el-table-column type="index" width="60" />
        <el-table-column label="预览" width="120">
          <template #default="{ row }">
            <img v-if="isImage(row.type)" :src="row.url" class="thumb" />
            <el-icon v-else class="file-icon"><Document /></el-icon>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="文件名" min-width="160" />
        <el-table-column label="类型" width="180">
          <template #default="{ row }">{{ row.type || '未知' }}</template>
        </el-table-column>
        <el-table-column label="大小" width="120">
          <template #default="{ row }">{{ formatSize(row.size) }}</template>
        </el-table-column>
        <el-table-column label="上传时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="preview(row)">
              <el-icon><View /></el-icon>预览
            </el-button>
            <el-button type="primary" link @click="download(row)">
              <el-icon><Download /></el-icon>下载
            </el-button>
            <el-button type="danger" link @click="remove(row)">
              <el-icon><Delete /></el-icon>删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="filteredFiles.length"
          :page-sizes="[10,20,50]"
          layout="total, sizes, prev, pager, next, jumper"
        />
      </div>
    </el-card>

    <el-dialog v-model="previewVisible" width="60%" :title="previewFile?.name">
      <div v-if="previewFile">
        <img v-if="isImage(previewFile.type)" :src="previewFile.url" class="preview-img" />
        <div v-else class="preview-doc">
          <el-empty description="该类型暂不支持在线预览" />
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { listFiles, addFile, removeFile, clearFiles, downloadFile, type StoredFile } from '@/utils/fileStore'

const files = ref<StoredFile[]>([])
const loading = ref(false)
const keyword = ref('')
const page = ref(1)
const pageSize = ref(10)
const previewVisible = ref(false)
const previewFile = ref<StoredFile | null>(null)

const isImage = (type: string) => type?.startsWith('image/')

const filteredFiles = computed(() => {
  if (!keyword.value) return files.value
  const k = keyword.value.toLowerCase()
  return files.value.filter(f => f.name.toLowerCase().includes(k))
})

const pagedFiles = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredFiles.value.slice(start, start + pageSize.value)
})

const refresh = () => {
  loading.value = true
  files.value = listFiles()
  loading.value = false
}

const handleUpload = async (options: any) => {
  try {
    const file = options.file as File
    await addFile(file)
    ElMessage.success('上传成功')
    refresh()
  } catch {
    ElMessage.error('上传失败')
  } finally {
    options.onSuccess?.({}, options.file)
  }
}

const remove = (row: StoredFile) => {
  ElMessageBox.confirm(`确定删除文件“${row.name}”吗？`, '提示', { type: 'warning' }).then(() => {
    removeFile(row.id)
    ElMessage.success('删除成功')
    refresh()
  })
}

const clearAll = () => {
  ElMessageBox.confirm('确定清空所有文件吗？', '提示', { type: 'warning' }).then(() => {
    clearFiles()
    ElMessage.success('已清空')
    refresh()
  })
}

const download = (row: StoredFile) => {
  downloadFile(row)
}

const preview = (row: StoredFile) => {
  previewFile.value = row
  previewVisible.value = true
}

const formatSize = (size: number) => {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

const formatTime = (ts: number) => {
  const d = new Date(ts)
  const pad = (n: number) => `${n}`.padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

onMounted(refresh)
</script>

<style scoped>
.file-container { padding: 0; }
.upload-card, .table-card { margin-bottom: 20px; }
.upload-icon { font-size: 48px; color: #409eff; }
.table-actions { display: flex; align-items: center; gap: 12px; }
.spacer { flex: 1; }
.thumb { width: 80px; height: 60px; object-fit: cover; border-radius: 6px; }
.file-icon { font-size: 40px; color: #909399; }
.pagination { margin-top: 16px; display: flex; justify-content: flex-end; }
.preview-img { width: 100%; max-height: 70vh; object-fit: contain; }
</style>