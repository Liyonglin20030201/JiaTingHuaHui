<template>
  <div class="watering-page">
    <div class="page-header">
      <h1 class="page-title">智能浇水建议</h1>
      <p class="page-subtitle">基于环境数据和花卉习性的智能浇水提醒</p>
    </div>

    <div class="tabs">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'pending' }"
        @click="activeTab = 'pending'"
      >
        待浇水建议
        <span v-if="pendingSuggestions.length > 0" class="badge-count">{{ pendingSuggestions.length }}</span>
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'history' }"
        @click="activeTab = 'history'"
      >
        历史记录
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'stats' }"
        @click="activeTab = 'stats'"
      >
        统计分析
      </button>
    </div>

    <div v-if="activeTab === 'pending'">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="pendingSuggestions.length === 0" class="empty-state">
        <div class="empty-state-icon">💧</div>
        <div class="empty-state-text">暂无待浇水建议</div>
        <div class="empty-state-hint">系统会根据环境数据自动生成浇水建议</div>
      </div>

      <div v-else class="suggestions-list">
        <div 
          v-for="suggestion in pendingSuggestions" 
          :key="suggestion.id" 
          class="suggestion-card card"
        >
          <div class="suggestion-header">
            <div class="suggestion-flower">
              <span class="flower-icon">🌺</span>
              <span class="flower-name">{{ suggestion.flower_name }}</span>
            </div>
            <div class="suggestion-meta">
              <span class="confidence-badge" :class="getConfidenceClass(suggestion.confidence_score)">
                置信度: {{ suggestion.confidence_score }}%
              </span>
              <span class="time-badge">
                建议时间: {{ formatDateTime(suggestion.suggested_water_time) }}
              </span>
            </div>
          </div>

          <div class="suggestion-content">
            <div class="suggestion-amount">
              <span class="label">建议浇水量:</span>
              <span class="value">{{ suggestion.suggested_amount }}</span>
            </div>
            <div class="suggestion-reason" v-if="suggestion.reason">
              <span class="label">建议原因:</span>
              <span class="value">{{ suggestion.reason }}</span>
            </div>
          </div>

          <div class="suggestion-actions">
            <button class="btn btn-primary btn-sm" @click="showExecuteModal(suggestion)">
              ✅ 已浇水
            </button>
            <button class="btn btn-secondary btn-sm" @click="handleIgnore(suggestion)">
              忽略
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'history'">
      <div v-if="loadingHistory" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="historySuggestions.length === 0" class="empty-state">
        <div class="empty-state-icon">📋</div>
        <div class="empty-state-text">暂无历史记录</div>
      </div>

      <div v-else class="history-list">
        <div 
          v-for="record in historySuggestions" 
          :key="record.id" 
          class="history-card card"
        >
          <div class="history-header">
            <span class="flower-name">🌺 {{ record.flower_name }}</span>
            <span class="status-badge" :class="record.status">
              {{ getStatusName(record.status) }}
            </span>
          </div>
          <div class="history-content">
            <div class="history-meta">
              <span>建议时间: {{ formatDateTime(record.created_at) }}</span>
              <span v-if="record.executed_at">执行时间: {{ formatDateTime(record.executed_at) }}</span>
            </div>
            <div v-if="record.executed_feedback" class="history-feedback">
              反馈: {{ getFeedbackName(record.executed_feedback) }}
            </div>
            <div v-if="record.user_notes" class="history-notes">
              备注: {{ record.user_notes }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'stats'">
      <div v-if="loadingStats" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else class="stats-content">
        <div class="stat-cards">
          <div class="stat-card card">
            <div class="stat-value">{{ statistics?.this_month_executed || 0 }}</div>
            <div class="stat-label">本月已执行浇水</div>
          </div>
        </div>

        <div v-if="statistics?.by_status && statistics.by_status.length > 0" class="stats-section">
          <h3 class="stats-title">执行状态分布</h3>
          <div class="status-list">
            <div v-for="item in statistics.by_status" :key="item.status" class="status-item">
              <span class="status-name">{{ getStatusName(item.status) }}</span>
              <span class="status-count">{{ item.count }} 次</span>
            </div>
          </div>
        </div>

        <div v-if="statistics?.by_feedback && statistics.by_feedback.length > 0" class="stats-section">
          <h3 class="stats-title">用户反馈分布</h3>
          <div class="feedback-list">
            <div v-for="item in statistics.by_feedback" :key="item.executed_feedback" class="feedback-item">
              <span class="feedback-name">{{ getFeedbackName(item.executed_feedback) }}</span>
              <span class="feedback-count">{{ item.count }} 次</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>记录浇水执行</h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleExecute" class="modal-body">
          <div class="form-group">
            <label class="form-label">花卉</label>
            <input type="text" :value="currentSuggestion?.flower_name" class="form-input" disabled />
          </div>

          <div class="form-group">
            <label class="form-label">浇水反馈</label>
            <select v-model="executeForm.feedback" class="form-input">
              <option value="just_right">水量适中</option>
              <option value="too_less">水量偏少</option>
              <option value="too_much">水量偏多</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea v-model="executeForm.notes" class="form-input" rows="3" placeholder="记录浇水情况..."></textarea>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '保存中...' : '确认记录' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { wateringApi } from '@/utils/api'

const activeTab = ref('pending')
const loading = ref(false)
const loadingHistory = ref(false)
const loadingStats = ref(false)
const submitting = ref(false)

const pendingSuggestions = ref([])
const historySuggestions = ref([])
const statistics = ref(null)

const showModal = ref(false)
const currentSuggestion = ref(null)

const executeForm = ref({
  feedback: 'just_right',
  notes: ''
})

const getConfidenceClass = (score) => {
  if (score >= 80) return 'high'
  if (score >= 60) return 'medium'
  return 'low'
}

const getStatusName = (status) => {
  const names = {
    pending: '待处理',
    notified: '已通知',
    executed: '已执行',
    ignored: '已忽略'
  }
  return names[status] || status
}

const getFeedbackName = (feedback) => {
  const names = {
    just_right: '水量适中',
    too_less: '水量偏少',
    too_much: '水量偏多'
  }
  return names[feedback] || feedback
}

const formatDateTime = (dateTime) => {
  const d = new Date(dateTime)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const showExecuteModal = (suggestion) => {
  currentSuggestion.value = suggestion
  executeForm.value = {
    feedback: 'just_right',
    notes: ''
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  currentSuggestion.value = null
}

const handleExecute = async () => {
  if (!currentSuggestion.value) return

  submitting.value = true
  try {
    await wateringApi.execute(currentSuggestion.value.id, {
      feedback: executeForm.value.feedback,
      notes: executeForm.value.notes
    })
    closeModal()
    fetchPendingSuggestions()
  } catch (error) {
    console.error('记录失败:', error)
    alert('记录失败，请重试')
  } finally {
    submitting.value = false
  }
}

const handleIgnore = async (suggestion) => {
  try {
    await wateringApi.ignore(suggestion.id)
    fetchPendingSuggestions()
  } catch (error) {
    console.error('忽略失败:', error)
    alert('操作失败，请重试')
  }
}

const fetchPendingSuggestions = async () => {
  loading.value = true
  try {
    const response = await wateringApi.getPending()
    pendingSuggestions.value = response.data
  } catch (error) {
    console.error('获取待处理建议失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchHistorySuggestions = async () => {
  loadingHistory.value = true
  try {
    const response = await wateringApi.getHistory({ limit: 50 })
    historySuggestions.value = response.data
  } catch (error) {
    console.error('获取历史记录失败:', error)
  } finally {
    loadingHistory.value = false
  }
}

const fetchStatistics = async () => {
  loadingStats.value = true
  try {
    const response = await wateringApi.getStatistics()
    statistics.value = response.data
  } catch (error) {
    console.error('获取统计失败:', error)
  } finally {
    loadingStats.value = false
  }
}

onMounted(() => {
  fetchPendingSuggestions()
  fetchHistorySuggestions()
  fetchStatistics()
})
</script>

<style scoped>
.watering-page {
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

.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--bg-white);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  color: var(--text-secondary);
  cursor: pointer;
  transition: var(--transition);
}

.tab-btn.active {
  background: var(--primary-color);
  color: white;
  border-color: var(--primary-color);
}

.tab-btn:hover:not(.active) {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.badge-count {
  background: var(--danger-color);
  color: white;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
}

.suggestions-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 20px;
}

.suggestion-card {
  position: relative;
}

.suggestion-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.suggestion-flower {
  display: flex;
  align-items: center;
  gap: 8px;
}

.flower-icon {
  font-size: 24px;
}

.flower-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.suggestion-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.confidence-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.confidence-badge.high {
  background: #E8F5E9;
  color: #2E7D32;
}

.confidence-badge.medium {
  background: #FFF3E0;
  color: #E65100;
}

.confidence-badge.low {
  background: #FFEBEE;
  color: #C62828;
}

.time-badge {
  font-size: 12px;
  color: var(--text-secondary);
}

.suggestion-content {
  margin-bottom: 16px;
  padding: 12px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.suggestion-amount,
.suggestion-reason {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.suggestion-reason {
  margin-bottom: 0;
}

.suggestion-content .label {
  font-weight: 500;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.suggestion-content .value {
  color: var(--text-primary);
}

.suggestion-actions {
  display: flex;
  gap: 12px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.history-card {
  padding: 20px;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.history-header .flower-name {
  font-size: 16px;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-badge.executed {
  background: #E8F5E9;
  color: #2E7D32;
}

.status-badge.ignored {
  background: #F5F5F5;
  color: #757575;
}

.history-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.history-feedback,
.history-notes {
  font-size: 13px;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.history-notes {
  color: var(--text-secondary);
}

.stats-content {
  max-width: 600px;
}

.stat-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.stat-cards .stat-card {
  text-align: center;
  padding: 24px;
}

.stat-cards .stat-value {
  font-size: 36px;
  font-weight: 600;
  color: var(--primary-color);
  margin-bottom: 8px;
}

.stat-cards .stat-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.stats-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.status-list,
.feedback-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.status-item,
.feedback-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--bg-white);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.status-name,
.feedback-name {
  font-weight: 500;
  color: var(--text-primary);
}

.status-count,
.feedback-count {
  color: var(--text-secondary);
  font-size: 14px;
}

.empty-state-hint {
  font-size: 13px;
  color: var(--text-light);
  margin-top: 8px;
}

.modal {
  max-width: 450px;
}
</style>
