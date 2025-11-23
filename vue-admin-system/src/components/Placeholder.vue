<template>
  <div class="placeholder-container">
    <el-icon size="64" color="#909399">
      <Setting />
    </el-icon>
    <h3>{{ title }}</h3>
    <p>功能开发中...</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
}>()
</script>

<style scoped>
.placeholder-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400px;
  gap: 20px;
  color: #909399;
}

.placeholder-container h3 {
  margin: 0;
  font-size: 18px;
  color: #606266;
}

.placeholder-container p {
  margin: 0;
  font-size: 14px;
}
</style>