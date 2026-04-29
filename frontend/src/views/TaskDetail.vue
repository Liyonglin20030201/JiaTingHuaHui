<template>
  <div class="task-detail">
    <div class="page-header">
      <button class="btn btn-secondary btn-sm" @click="goBack">← 返回</button>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else-if="!task" class="empty-state">
      <div class="empty-state-icon">❓</div>
      <div class="empty-state-text">任务不存在</div>
    </div>

    <div v-else class="task-content">
      <div class="task-main card">
        <div class="task-header">
          <div class="task-type-badge" :class="task.task_type">
            {{ getTaskTypeName(task.task_type) }}
          </div>
          <div class="task-status" :class="task.status">
            {{ getTaskStatusName(task.status) }}
          </div>
        </div>
        <h1 class="task-flower">{{ task.flower_name }}</h1>
        <p class="task-desc" v-if="task.description">{{ task.description }}</p>
        
        <div class="task-info-grid">
          <div class="info-item">
            <span class="info-label">计划日期</span>
            <span class="info-value">{{ formatDate(task.scheduled_date) }}</span>
          </div>
          <div class="info-item" v-if="task.completed_at">
            <span class="info-label">完成时间</span>
            <span class="info-value">{{ formatDateTime(task.completed_at) }}</span>
          </div>
          <div class="info-item" v-if="task.is_recurring">
            <span class="info-label">重复周期</span>
            <span class="info-value">每 {{ task.recurrence_days }} 天</span>
          </div>
        </div>

        <div class="task-actions" v-if="task.status === 'pending'">
          <button class="btn btn-primary" @click="showCompleteModal = true">
            ✅ 标记完成
          </button>
        </div>
      </div>

      <div class="task-logs card" v-if="task.logs && task.logs.length > 0">
        <div class="card-header">
          <h3 class="card-title">执行日志</h3>
        </div>
        <div class="log-list">
          <div v-for="log in task.logs" :key="log.id" class="log-item">
            <div class="log-time">{{ formatDateTime(log.executed_at) }}</div>
            <div class="log-notes" v-if="log.notes">{{ log.notes }}</div>
          </div>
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
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { taskApi } from '@/utils/api'

const router = useRouter()
const route = useRoute()

const loading = ref(true)
const submitting = ref(false)
const task = ref(null)
const showCompleteModal = ref(false)

const completeForm = ref({
  notes: ''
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
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const formatDateTime = (dateTime) => {
  const d = new Date(dateTime)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const goBack = () => {
  router.back()
}

const handleComplete = async () => {
  submitting.value = true
  try {
    await taskApi.complete(route.params.id, completeForm.value)
    showCompleteModal.value = false
    fetchTask()
  } catch (error) {
    console.error('完成任务失败:', error)
    alert('操作失败，请重试')
  } finally {
    submitting.value = false
  }
}

const fetchTask = async () => {
  loading.value = true
  try {
    const response = await taskApi.getById(route.params.id)
    task.value = response.data
  } catch (error) {
    console.error('获取任务详情失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchTask()
})
</script>

<style scoped>
.task-detail {
  max-width: 800px;
  margin: 0 auto;
}

.task-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.task-main {
  padding: 24px;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.task-type-badge {
  padding: 6px 16px;
  border-radius: 16px;
  font-size: 14px;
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
  padding: 6px 16px;
  border-radius: 16px;
  font-size: 14px;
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
  font-size: 24px;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.task-desc {
  font-size: 16px;
  color: var(--text-secondary);
  margin-bottom: 24px;
}

.task-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
  padding: 16px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.info-value {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.task-actions {
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.log-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.log-item {
  padding: 12px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.log-time {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.log-notes {
  font-size: 14px;
  color: var(--text-primary);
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
