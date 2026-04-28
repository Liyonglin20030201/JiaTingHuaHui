<template>
  <div class="tasks-page">
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">养护任务</h1>
        <p class="page-subtitle">管理您的花卉养护任务</p>
      </div>
    </div>

    <div class="filter-bar">
      <select v-model="filters.status" class="form-input" style="width: 120px">
        <option value="">全部状态</option>
        <option value="pending">待执行</option>
        <option value="completed">已完成</option>
        <option value="cancelled">已取消</option>
      </select>
      <select v-model="filters.task_type" class="form-input" style="width: 120px">
        <option value="">全部类型</option>
        <option value="water">浇水</option>
        <option value="fertilize">施肥</option>
        <option value="prune">修剪</option>
        <option value="repot">换盆</option>
      </select>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else-if="tasks.length === 0" class="empty-state">
      <div class="empty-state-icon">📋</div>
      <div class="empty-state-text">暂无养护任务</div>
    </div>

    <div v-else class="task-list">
      <div 
        v-for="task in filteredTasks" :key="task.id" 
        class="task-card card"
        :class="{ overdue: isOverdue(task) }"
        @click="goToDetail(task.id)"
      >
        <div class="task-header">
        <div class="task-type-badge" :class="task.task_type">
          {{ getTaskTypeName(task.task_type) }}
        </div>
        <div class="task-status" :class="task.status">
          {{ getTaskStatusName(task.status) }}
        </div>
      </div>
      <div class="task-body">
        <h3 class="task-flower">{{ task.flower_name }}</h3>
        <p class="task-desc" v-if="task.description">{{ task.description }}</p>
        <div class="task-meta">
          <span>📅 计划日期: {{ formatDate(task.scheduled_date) }}</span>
          <span v-if="task.is_recurring">🔄 每 {{ task.recurrence_days }} 天重复</span>
        </div>
      </div>
      <div v-if="task.status === 'pending'" class="task-actions" @click.stop>
        <button class="btn btn-primary btn-sm" @click="completeTask(task)">
          标记完成
        </button>
      </div>
    </div>
    </div>

    <div v-if="showCompleteModal" class="modal-overlay" @click.self="showCompleteModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>完成任务</h3>
          <button class="modal-close" @click="showCompleteModal = false">&times;</button>
        </div>
        <form @submit.prevent="handleComplete" class="modal-body">
          <div class="form-group">
            <label class="form-label">执行备注</label>
            <textarea v-model="completeForm.notes" class="form-input" rows="3" placeholder="记录养护情况..."></textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="showCompleteModal = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '保存中...' : '确认完成' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { taskApi } from '@/utils/api'

const router = useRouter()

const loading = ref(true)
const submitting = ref(false)
const tasks = ref([])
const filters = ref({
  status: '',
  task_type: ''
})

const showCompleteModal = ref(false)
const completingTask = ref(null)
const completeForm = ref({
  notes: ''
})

const filteredTasks = computed(() => {
  let result = [...tasks.value]
  
  if (filters.value.status) {
    result = result.filter(t => t.status === filters.value.status)
  }
  if (filters.value.task_type) {
    result = result.filter(t => t.task_type === filters.value.task_type)
  }
  
  return result.sort((a, b) => new Date(b.scheduled_date) - new Date(a.scheduled_date))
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

const getTaskStatusName = (status) => {
  const statuses = {
    pending: '待执行',
    completed: '已完成',
    cancelled: '已取消'
  }
  return statuses[status] || status
}

const formatDate = (date) => {
  const d = new Date(date)
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const dateStr = d.toDateString()
  if (dateStr === today.toDateString()) return '今天'
  if (dateStr === tomorrow.toDateString()) return '明天'
  if (dateStr === yesterday.toDateString()) return '昨天'

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const isOverdue = (task) => {
  return task.status === 'pending' && new Date(task.scheduled_date) < new Date(new Date().toDateString())
}

const goToDetail = (id) => {
  router.push(`/tasks/${id}`)
}

const completeTask = (task) => {
  completingTask.value = task
  completeForm.value.notes = ''
  showCompleteModal.value = true
}

const handleComplete = async () => {
  submitting.value = true
  try {
    await taskApi.complete(completingTask.value.id, completeForm.value)
    showCompleteModal.value = false
    fetchTasks()
  } catch (error) {
    console.error('完成任务失败:', error)
    alert('操作失败，请重试')
  } finally {
    submitting.value = false
  }
}

const fetchTasks = async () => {
  loading.value = true
  try {
    const response = await taskApi.getAll()
    tasks.value = response.data
  } catch (error) {
    console.error('获取任务列表失败:', error)
  } finally {
    loading.value = false
  }
}

watch([() => filters.value.status, () => filters.value.task_type], () => {})

onMounted(() => {
  fetchTasks()
})
</script>

<style scoped>
.tasks-page {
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

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.task-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
}

.task-card {
  cursor: pointer;
  transition: var(--transition);
}

.task-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.task-card.overdue {
  border-left: 4px solid var(--danger-color);
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.task-type-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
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

.task-status {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.task-status.pending {
  background: #FFF3E0;
  color: #E65100;
}

.task-status.completed {
  background: #E8F5E9;
  color: #2E7D32;
}

.task-status.cancelled {
  background: var(--bg-primary);
  color: var(--text-secondary);
}

.task-flower {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.task-desc {
  color: var(--text-secondary);
  font-size: 14px;
  margin-bottom: 12px;
}

.task-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  color: var(--text-light);
  font-size: 13px;
}

.task-actions {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: var(--bg-white);
  border-radius: var(--radius);
  width: 90%;
  max-width: 450px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  border-bottom: 1px solid var(--border-color);
}

.modal-header h3 {
  font-size: 18px;
  color: var(--text-primary);
}

.modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: var(--text-light);
  cursor: pointer;
  line-height: 1;
}

.modal-body {
  padding: 20px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}
</style>
