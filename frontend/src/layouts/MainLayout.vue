<template>
  <div class="main-layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <span class="logo">🌸 花卉管理</span>
      </div>
      <nav class="sidebar-nav">
        <router-link 
          v-for="item in menuItems" 
          :key="item.path"
          :to="item.path" 
          class="nav-item"
          :class="{ active: isActive(item.path) }"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          <span class="nav-text">{{ item.name }}</span>
        </router-link>
      </nav>
      <div class="sidebar-footer">
        <div class="user-info">
          <span class="user-name">{{ authState.user?.username }}</span>
        </div>
        <button class="btn btn-secondary btn-sm" @click="handleLogout">
          退出登录
        </button>
      </div>
    </aside>
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '@/utils/auth'

const router = useRouter()
const route = useRoute()
const { authState, logout } = useAuth()

const menuItems = [
  { path: '/', name: '仪表盘', icon: '📊' },
  { path: '/flowers', name: '花卉档案', icon: '🌺' },
  { path: '/growth-logs', name: '生长日志', icon: '📝' },
  { path: '/tasks', name: '养护任务', icon: '📋' },
  { path: '/pest-diseases', name: '病虫害识别', icon: '🔬' },
  { path: '/watering', name: '智能浇水', icon: '💧' },
  { path: '/locations', name: '位置管理', icon: '📍' },
  { path: '/pots', name: '花盆管理', icon: '🪴' },
  { path: '/sensors', name: '环境监测', icon: '🌡️' },
  { path: '/stats', name: '统计分析', icon: '📈' },
  { path: '/export', name: '数据导出', icon: '📥' }
]

const isActive = (path) => {
  if (path === '/') {
    return route.path === '/'
  }
  return route.path.startsWith(path)
}

const handleLogout = () => {
  logout()
  router.push('/login')
}
</script>

<style scoped>
.main-layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 240px;
  background: linear-gradient(180deg, var(--primary-dark) 0%, var(--primary-color) 100%);
  color: white;
  display: flex;
  flex-direction: column;
  position: fixed;
  height: 100vh;
}

.sidebar-header {
  padding: 24px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo {
  font-size: 18px;
  font-weight: 600;
}

.sidebar-nav {
  flex: 1;
  padding: 20px 0;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  color: rgba(255, 255, 255, 0.8);
  transition: var(--transition);
}

.nav-item:hover {
  background-color: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-item.active {
  background-color: rgba(255, 255, 255, 0.15);
  color: white;
  border-right: 3px solid white;
}

.nav-icon {
  margin-right: 12px;
  font-size: 18px;
}

.sidebar-footer {
  padding: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.user-info {
  margin-bottom: 12px;
}

.user-name {
  font-weight: 500;
}

.main-content {
  flex: 1;
  margin-left: 240px;
  padding: 24px;
  background-color: var(--bg-primary);
  min-height: 100vh;
}
</style>
