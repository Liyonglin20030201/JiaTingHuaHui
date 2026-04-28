<template>
  <div class="flower-detail">
    <div class="page-header">
      <button class="btn btn-secondary btn-sm" @click="goBack">← 返回</button>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else-if="!flower" class="empty-state">
      <div class="empty-state-icon">❓</div>
      <div class="empty-state-text">花卉不存在</div>
    </div>

    <div v-else class="flower-content">
      <div class="flower-header card">
        <div class="flower-main">
          <div class="flower-photo">
            <img v-if="flower.photo" :src="getPhotoUrl(flower.photo)" :alt="flower.name" />
            <span v-else class="flower-placeholder">🌺</span>
          </div>
          <div class="flower-info">
            <h1 class="flower-name">{{ flower.name }}</h1>
            <p class="flower-variety" v-if="flower.variety">{{ flower.variety }}</p>
            <div class="flower-meta">
              <span v-if="flower.location">📍 {{ flower.location }}</span>
              <span v-if="flower.purchase_date">📅 购买日期: {{ flower.purchase_date }}</span>
            </div>
            <div class="flower-actions">
              <button class="btn btn-secondary btn-sm" @click="showTaskModal = true">+ 添加任务</button>
            </div>
          </div>
        </div>
        <div v-if="flower.growth_habit" class="flower-section">
          <h3>生长习性</h3>
          <p>{{ flower.growth_habit }}</p>
        </div>
        <div v-if="flower.notes" class="flower-section">
          <h3>备注</h3>
          <p>{{ flower.notes }}</p>
        </div>
      </div>

      <div class="flower-tasks card">
        <div class="card-header">
          <h3 class="card-title">相关养护任务</h3>
        </div>
        <div v-if="tasksLoading" class="loading">
          <div class="spinner"></div>
        </div>
        <div v-else-if="tasks.length === 0" class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-text">暂无养护任务</div>
        </div>
        <div v-else class="task-list">
          <div 
            v-for="task in tasks" :key="task.id" 
            class="task-item"
            :class="{ overdue: isOverdue(task) }"
            @click="goToTask(task.id)"
          >
            <div class="task-type">{{ getTaskTypeName(task.task_type) }}</div>
            <div class="task-info">
              <div class="task-desc">{{ task.description || '执行养护任务' }}</div>
              <div class="task-date">{{ formatDate(task.scheduled_date) }}</div>
            </div>
            <div class="task-status" :class="task.status">
              {{ getTaskStatusName(task.status) }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showTaskModal" class="modal-overlay" @click.self="showTaskModal = false">
      <div class="modal">
        <div class="modal-header">
          <h3>添加养护任务</h3>
          <button class="modal-close" @click="showTaskModal = false">&times;</button>
        </div>
        <form @submit.prevent="handleAddTask" class="modal-body">
          <div class="form-group">
            <label class="form-label">任务类型 *</label>
            <select v-model="taskForm.task_type" class="form-input" required>
              <option value="water">浇水</option>
              <option value="fertilize">施肥</option>
              <option value="prune">修剪</option>
              <option value="repot">换盆</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">任务描述</label>
            <textarea v-model="taskForm.description" class="form-input" rows="2" placeholder="描述任务详情"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">计划日期 *</label>
            <input type="date" v-model="taskForm.scheduled_date" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-checkbox">
              <input type="checkbox" v-model="taskForm.is_recurring" />
              定期重复
            </label>
          </div>
          <div v-if="taskForm.is_recurring" class="form-group">
            <label class="form-label">重复周期（天）</label>
            <input type="number" v-model="taskForm.recurrence_days" class="form-input" min="1" />
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="showTaskModal = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '添加中...' : '添加' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { flowerApi, taskApi } from '@/utils/api'

const router = useRouter()
const route = useRoute()

const loading = ref(true)
const tasksLoading = ref(true)
const submitting = ref(false)
const flower = ref(null)
const tasks = ref([])
const showTaskModal = ref(false)

const taskForm = ref({
  task_type: 'water',
  description: '',
  scheduled_date: new Date().toISOString().split('T')[0],
  is_recurring: false,
  recurrence_days: 7
})

const getPhotoUrl = (photo) => {
  if (!photo) return ''
  if (photo.startsWith('http')) return photo
  return `http://localhost:3000${photo}`
}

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
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const isOverdue = (task) => {
  return task.status === 'pending' && new Date(task.scheduled_date) < new Date(new Date().toDateString())
}

const goBack = () => {
  router.back()
}

const goToTask = (id) => {
  router.push(`/tasks/${id}`)
}

const handleAddTask = async () => {
  submitting.value = true
  try {
    await taskApi.create({
      flower_id: flower.value.id,
      ...taskForm.value
    })
    showTaskModal.value = false
    fetchTasks()
  } catch (error) {
    console.error('添加任务失败:', error)
    alert('添加任务失败，请重试')
  } finally {
    submitting.value = false
  }
}

const fetchFlower = async () => {
  loading.value = true
  try {
    const response = await flowerApi.getById(route.params.id)
    flower.value = response.data
  } catch (error) {
    console.error('获取花卉详情失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchTasks = async () => {
  tasksLoading.value = true
  try {
    const response = await taskApi.getAll({ flower_id: route.params.id })
    tasks.value = response.data
  } catch (error) {
    console.error('获取任务列表失败:', error)
  } finally {
    tasksLoading.value = false
  }
}

onMounted(() => {
  fetchFlower()
  fetchTasks()
})
</script>

<style scoped>
.flower-detail {
  max-width: 100%;
}

.flower-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

@media (max-width: 1024px) {
  .flower-content {
    grid-template-columns: 1fr;
  }
}

.flower-main {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
}

.flower-photo {
  width: 200px;
  height: 200px;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.flower-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.flower-placeholder {
  font-size: 80px;
}

.flower-name {
  font-size: 28px;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.flower-variety {
  font-size: 16px;
  color: var(--text-secondary);
  margin-bottom: 16px;
}

.flower-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  color: var(--text-secondary);
  margin-bottom: 20px;
}

.flower-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.flower-section h3 {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 8px;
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

.task-item.overdue {
  background: #FFEBEE;
}

.task-type {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  margin-right: 12px;
  background: var(--primary-light);
  color: var(--primary-dark);
}

.task-info {
  flex: 1;
}

.task-desc {
  font-weight: 500;
  color: var(--text-primary);
}

.task-date {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.task-status {
  padding: 4px 10px;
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
  max-width: 500px;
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

.form-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.form-checkbox input {
  width: auto;
}
</style>
