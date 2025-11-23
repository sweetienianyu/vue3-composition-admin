<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <h2 class="login-title">管理后台</h2>
        <p class="login-subtitle">欢迎登录系统</p>
      </div>
      
      <el-segmented v-model="mode" :options="['登录','注册','修改密码']" class="seg"></el-segmented>

      <el-form
        v-if="mode==='登录'"
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            show-password
          />
        </el-form-item>
        
        <el-form-item>
          <el-checkbox v-model="loginForm.remember">
            记住我
          </el-checkbox>
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login-button"
            :loading="loading"
            native-type="submit"
          >
            登录
          </el-button>
        </el-form-item>
      </el-form>

      <el-form v-if="mode==='注册'" ref="registerFormRef" :model="registerForm" :rules="registerRules" class="login-form" @submit.prevent="handleRegister">
        <el-form-item prop="username"><el-input v-model="registerForm.username" placeholder="请输入用户名" size="large" /></el-form-item>
        <el-form-item prop="password"><el-input v-model="registerForm.password" type="password" placeholder="请输入密码" size="large" show-password /></el-form-item>
        <el-form-item><el-button type="primary" size="large" class="login-button" :loading="loading" native-type="submit">注册</el-button></el-form-item>
      </el-form>

      <el-form v-if="mode==='修改密码'" ref="changeFormRef" :model="changeForm" :rules="changeRules" class="login-form" @submit.prevent="handleChange">
        <el-form-item prop="oldPassword"><el-input v-model="changeForm.oldPassword" type="password" placeholder="请输入旧密码" size="large" show-password /></el-form-item>
        <el-form-item prop="newPassword"><el-input v-model="changeForm.newPassword" type="password" placeholder="请输入新密码" size="large" show-password /></el-form-item>
        <el-form-item><el-button type="primary" size="large" class="login-button" :loading="loading" native-type="submit">修改密码</el-button></el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const loginFormRef = ref<FormInstance>()
const registerFormRef = ref<FormInstance>()
const changeFormRef = ref<FormInstance>()
const loading = ref(false)
const mode = ref<'登录'|'注册'|'修改密码'>('登录')

const loginForm = reactive({
  username: '',
  password: '',
  remember: false
})

const loginRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' }
  ]
}

const registerForm = reactive({ username: '', password: '' })
const registerRules: FormRules = {
  username: [ { required: true, message: '请输入用户名', trigger: 'blur' }, { min: 3, max: 20, message: '长度3-20', trigger: 'blur' } ],
  password: [ { required: true, message: '请输入密码', trigger: 'blur' }, { min: 6, max: 20, message: '长度6-20', trigger: 'blur' } ]
}

const changeForm = reactive({ oldPassword: '', newPassword: '' })
const changeRules: FormRules = {
  oldPassword: [ { required: true, message: '请输入旧密码', trigger: 'blur' } ],
  newPassword: [ { required: true, message: '请输入新密码', trigger: 'blur' }, { min: 6, max: 20, message: '长度6-20', trigger: 'blur' } ]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        // 简单的表单验证
        if (!loginForm.username.trim()) {
          throw new Error('请输入用户名')
        }
        if (!loginForm.password.trim()) {
          throw new Error('请输入密码')
        }
        
        // 调用登录方法
        await authStore.login(loginForm.username.trim(), loginForm.password.trim())
        ElMessage.success('登录成功')
        router.push('/dashboard')
      } catch (error: any) {
        ElMessage.error(error.message || '登录失败')
      } finally {
        loading.value = false
      }
    }
  })
}

const handleRegister = async () => {
  if (!registerFormRef.value) return
  await registerFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await authStore.register(registerForm.username.trim(), registerForm.password.trim())
        ElMessage.success('注册成功，请登录')
        mode.value = '登录'
      } catch (error: any) {
        ElMessage.error(error.message || '注册失败')
      } finally {
        loading.value = false
      }
    }
  })
}

const handleChange = async () => {
  if (!changeFormRef.value) return
  await changeFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await authStore.changePassword(changeForm.oldPassword.trim(), changeForm.newPassword.trim())
        ElMessage.success('修改成功')
        mode.value = '登录'
      } catch (error: any) {
        ElMessage.error(error.message || '修改失败')
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<style scoped>
.login-container {
  width: 100vw;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-box {
  width: 100%;
  max-width: 400px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  padding: 40px;
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.login-title {
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin: 0 0 10px 0;
}

.login-subtitle {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.login-form {
  margin-top: 20px;
}
.seg { margin-top: 10px; }

.login-button {
  width: 100%;
  height: 44px;
  font-size: 16px;
}

:deep(.el-input__wrapper) {
  padding: 12px 15px;
}

:deep(.el-form-item) {
  margin-bottom: 20px;
}
</style>