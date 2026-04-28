<template>
  <div class="dashboard">
    <div class="page-header">
      <h1 class="page-title">仪表盘</h1>
      <p class="page-subtitle">查看您的花卉养护概览</p>
    </div>

    <div class="stats-grid">
      <div class="stat-card" v-for="stat in stats" :key="stat.label">
        <div class="stat-icon">{{ stat.icon }}</div>
        <div class="stat-content">
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">待处理任务</h3>
          <router-link to="/tasks" class="btn btn-secondary btn-sm">查看全部</router-link>
        </div>
        <div v-if="loading.tasks" class="loading">
          <div class="spinner"></div>
        </div>
        <div v-else-if="pendingTasks.length === 0" class="empty-state">
          <div class="empty-state-icon">🎉</div>
          <div class="empty-state-text">暂无待处理任务</div>
        </div>
        <div v-else class="task-list">
          <div 
            v-for="task in pendingTasks.slice(0, 5)" 
            :key="task.id" 
            class="task-item"
            @click="goToTask(task.id)"
          >
            <div class="task-type-badge" :class="task.task_type">
              {{ getTaskTypeName(task.task_type) }}
            </div>
            <div class="task-info">
              <div class="task-name">{{ task.flower_name }}</div>
              <div class="task-desc">{{ task.description || '执行养护任务' }}</div>
            </div>
            <div class="task-date" :class="isOverdue(task) ? 'overdue' : ''">
              {{ formatDate(task.scheduled_date) }}
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">最近添加的花卉</h3>
          <router-link to="/flowers" class="btn btn-secondary btn-sm">查看全部</router-link>
        </div>
        <div v-if="loading.flowers" class="loading">
          <div class="spinner"></div>
        </div>
        <div v-else-if="recentFlowers.length === 0" class="empty-state">
          <div class="empty-state-icon">🌱</div>
          <div class="empty-state-text">暂无花卉数据</div>
        </div>
        <div v-else class="flower-grid">
          <div 
            v-for="flower in recentFlowers.slice(0, 4)" 
            :key="flower.id" 
            class="flower-card"
            @click="goToFlower(flower.id)"
          >
            <div class="flower-photo">
              <img v-if="flower.photo" :src="getPhotoUrl(flower.photo)" :alt="flower.name" />
              <span v-else class="flower-placeholder">🌺</span>
            </div>
            <div class="flower-name">{{ flower.name }}</div>
            <div class="flower-variety">{{ flower.variety || '未设置品种' }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { statsApi, taskApi, flowerApi } from '@/utils/api'

const router = useRouter()

const loading = ref({
  stats: true,
  tasks: true,
  flowers: true
})

const overviewStats = ref(null)
const pendingTasks = ref([])
const recentFlowers = ref([])

const stats = computed(() => {
  if (!overviewStats.value) {
    return [
      { icon: '🌺', value: 0, label: '花卉总数' },
      { icon: '📋', value: 0, label: '总任务数' },
      { icon: '✅', value: 0, label: '已完成任务' },
      { icon: '⏰', value: 0, label: '待处理任务' }
    ]
  }
  return [
    { icon: '🌺', value: overviewStats.value.total_flowers, label: '花卉总数' },
    { icon: '📋', value: overviewStats.value.total_tasks, label: '总任务数' },
    { icon: '✅', value: overviewStats.value.completed_tasks, label: '已完成任务' },
    { icon: '⏰', value: overviewStats.value.pending_tasks, label: '待处理任务' }
  ]
})

const getTaskTypeName = (type) => {
  const types = {
    water: '浇水',
    fertilize: '施肥',
    prune: '修剪',
    repot: '换盆'
  }
  return types[type] || type
}

const formatDate = (date) => {
  const d = new Date(date)
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const dateStr = d.toDateString()
  if (dateStr === today.toDateString()) return '今天'
  if (dateStr === tomorrow.toDateString()) return '明天'

  return `${d.getMonth() + 1}月${d.getDate()}日`
}

const isOverdue = (task) => {
  return task.status === 'pending' && new Date(task.scheduled_date) < new Date(new Date().toDateString())
}

const getPhotoUrl = (photo) => {
  if (!photo) return ''
  if (photo.startsWith('http')) return photo
  return `http://localhost:3000${photo}`
}

const goToTask = (id) => {
  router.push(`/tasks/${id}`)
}

const goToFlower = (id) => {
  router.push(`/flowers/${id}`)
}

const fetchDashboardData = async () => {
  try {
    const [statsRes, tasksRes, flowersRes] = await Promise.all([
      statsApi.getOverview(),
      taskApi.getAll({ status: 'pending' }),
      flowerApi.getAll()
    ])

    overviewStats.value = statsRes.data
    pendingTasks.value = tasksRes.data
    recentFlowers.value = flowersRes.data
  } catch (error) {
    console.error('获取仪表盘数据失败:', error)
  } finally {
    loading.value = { stats: false, tasks: false, flowers: false }
  }
}

onMounted(() => {
  fetchDashboardData()
})
</script>

<style scoped>
.dashboard {
  max-width: 100%;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 24px;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.page-subtitle {
  color: var(--text-secondary);
  font-size: 14px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  background: var(--bg-white);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  align-items: center;
  box-shadow: var(--shadow);
}

.stat-icon {
  font-size: 36px;
  margin-right: 16px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1;
}

.stat-label {
  font-size: 14px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

@media (max-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border-radius: var(--radius);
  background: var(--bg-primary);
  cursor: pointer;
  transition: var(--transition);
}

.task-item:hover {
  background: var(--primary-light);
}

.task-type-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  margin-right: 12px;
}

.task-type-badge.water {
  background: #E3F2FD;
  color: #1565C0;
}

.task-type-badge.fertilize {
  background: #FFF3E0;
  color: #E65100;
}

.task-type-badge.prune {
  background: #F3E5F5;
  color: #7B1FA2;
}

.task-type-badge.repot {
  background: #E8F5E9;
  color: #2E7D32;
}

.task-info {
  flex: 1;
}

.task-name {
  font-weight: 500;
  color: var(--text-primary);
}

.task-desc {
  font-size: 12px;
  color: var(--text-secondary);
}

.task-date {
  font-size: 13px;
  color: var(--text-secondary);
}

.task-date.overdue {
  color: var(--danger-color);
  font-weight: 500;
}

.flower-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.flower-card {
  text-align: center;
  padding: 16px;
  border-radius: var(--radius);
  background: var(--bg-primary);
  cursor: pointer;
  transition: var(--transition);
}

.flower-card:hover {
  background: var(--primary-light);
}

.flower-photo {
  width: 60px;
  height: 60px;
  margin: 0 auto 12px;
  border-radius: 50%;
  overflow: hidden;
  background: var(--bg-white);
  display: flex;
  align-items: center;
  justify-content: center;
}

.flower-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.flower-placeholder {
  font-size: 32px;
}

.flower-name {
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.flower-variety {
  font-size: 12px;
  color: var(--text-secondary);
}
</style>
