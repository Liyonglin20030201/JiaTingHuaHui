<template>
  <div class="auth-container">
    <div class="auth-card">
      <div class="auth-header">
        <span class="logo">🌸</span>
        <h1>创建新账户</h1>
        <p>注册账户，开始管理您的花卉</p>
      </div>
      <form @submit.prevent="handleRegister" class="auth-form">
        <div class="form-group">
          <label class="form-label">用户名</label>
          <input 
            type="text" 
            v-model="form.username" 
            class="form-input"
            placeholder="请输入用户名（至少3个字符）"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">邮箱</label>
          <input 
            type="email" 
            v-model="form.email" 
            class="form-input"
            placeholder="请输入邮箱"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">密码</label>
          <input 
            type="password" 
            v-model="form.password" 
            class="form-input"
            placeholder="请输入密码（至少6个字符）"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label">确认密码</label>
          <input 
            type="password" 
            v-model="form.confirmPassword" 
            class="form-input"
            placeholder="请再次输入密码"
            required
          />
        </div>
        <div v-if="error" class="error-message">{{ error }}</div>
        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? '注册中...' : '注册' }}
        </button>
      </form>
      <div class="auth-footer">
        已有账户？<router-link to="/login">立即登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/utils/api'
import { useAuth } from '@/utils/auth'

const router = useRouter()
const { login } = useAuth()

const form = ref({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
})
const loading = ref(false)
const error = ref('')

const handleRegister = async () => {
  if (form.value.password !== form.value.confirmPassword) {
    error.value = '两次输入的密码不一致'
    return
  }

  loading.value = true
  error.value = ''
  
  try {
    const response = await authApi.register({
      username: form.value.username,
      email: form.value.email,
      password: form.value.password
    })
    login(response.data.token, response.data.user)
    router.push('/')
  } catch (err) {
    error.value = err.response?.data?.message || '注册失败，请重试'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary-light) 0%, #E8F5E9 100%);
}

.auth-card {
  width: 100%;
  max-width: 420px;
  background: var(--bg-white);
  border-radius: 16px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.1);
  padding: 40px;
}

.auth-header {
  text-align: center;
  margin-bottom: 32px;
}

.auth-header .logo {
  font-size: 48px;
  display: block;
  margin-bottom: 16px;
}

.auth-header h1 {
  font-size: 24px;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.auth-header p {
  color: var(--text-secondary);
  font-size: 14px;
}

.auth-form .btn {
  width: 100%;
  height: 48px;
  font-size: 16px;
  margin-top: 8px;
}

.auth-footer {
  text-align: center;
  margin-top: 24px;
  color: var(--text-secondary);
  font-size: 14px;
}

.error-message {
  color: var(--danger-color);
  font-size: 14px;
  margin-bottom: 16px;
  padding: 12px;
  background-color: #FFEBEE;
  border-radius: var(--radius);
}
</style>
