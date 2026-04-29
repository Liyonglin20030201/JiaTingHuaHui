<template>
  <div class="pest-disease-detail">
    <div class="page-header">
      <button class="btn btn-secondary btn-sm" @click="goBack">← 返回</button>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else-if="!record" class="empty-state">
      <div class="empty-state-icon">❓</div>
      <div class="empty-state-text">记录不存在</div>
    </div>

    <div v-else class="detail-content">
      <div class="detail-card card">
        <div class="detail-header">
          <div class="detail-photo">
            <img v-if="record.photo" :src="getPhotoUrl(record.photo)" :alt="record.detected_type" />
            <span v-else class="photo-placeholder">🖼️</span>
          </div>
          <div class="detail-info">
            <h1 class="detail-title">{{ record.detected_type }}</h1>
            <div class="detail-meta">
              <span class="confidence" :class="getConfidenceClass(record.confidence)">
                置信度: {{ record.confidence }}%
              </span>
              <span class="severity-badge" :class="record.severity">
                {{ getSeverityName(record.severity) }}
              </span>
              <span class="status-badge" :class="record.status">
                {{ getStatusName(record.status) }}
              </span>
            </div>
            <div class="detail-meta" v-if="record.flower_name">
              <span>🌺 相关花卉: {{ record.flower_name }}</span>
            </div>
            <div class="detail-time">
              识别时间: {{ formatDateTime(record.identified_at) }}
            </div>
          </div>
        </div>
      </div>

      <div class="details-grid">
        <div v-if="record.symptoms" class="detail-section card">
          <h3 class="section-title">🔍 症状表现</h3>
          <p class="section-content">{{ record.symptoms }}</p>
        </div>

        <div v-if="record.prevention_methods" class="detail-section card">
          <h3 class="section-title">🛡️ 预防措施</h3>
          <p class="section-content">{{ record.prevention_methods }}</p>
        </div>

        <div v-if="record.treatment_methods" class="detail-section card">
          <h3 class="section-title">💊 治疗方法</h3>
          <p class="section-content">{{ record.treatment_methods }}</p>
        </div>
      </div>

      <div class="action-card card">
        <h3 class="section-title">📝 更新状态</h3>
        <div class="action-form">
          <div class="form-group">
            <label class="form-label">当前状态</label>
            <select v-model="updateForm.status" class="form-input">
              <option value="identified">已识别</option>
              <option value="treating">治疗中</option>
              <option value="recovered">已恢复</option>
              <option value="persistent">持续中</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">严重程度</label>
            <select v-model="updateForm.severity" class="form-input">
              <option value="mild">轻度</option>
              <option value="moderate">中度</option>
              <option value="severe">严重</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea v-model="updateForm.notes" class="form-input" rows="3" placeholder="记录治疗过程和观察..."></textarea>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" @click="handleUpdate" :disabled="updating">
              {{ updating ? '保存中...' : '保存更新' }}
            </button>
            <button class="btn btn-danger" @click="confirmDelete">
              删除记录
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="showDeleteConfirm = false">
      <div class="modal small-modal">
        <div class="modal-header">
          <h3>确认删除</h3>
          <button class="modal-close" @click="showDeleteConfirm = false">&times;</button>
        </div>
        <div class="modal-body text-center">
          <p>确定要删除这条识别记录吗？</p>
          <p class="text-light">此操作不可撤销</p>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="showDeleteConfirm = false">取消</button>
          <button class="btn btn-danger" @click="handleDelete" :disabled="deleting">
            {{ deleting ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { pestDiseaseApi } from '@/utils/api'

const router = useRouter()
const route = useRoute()

const loading = ref(true)
const updating = ref(false)
const deleting = ref(false)
const record = ref(null)
const showDeleteConfirm = ref(false)

const updateForm = ref({
  status: '',
  severity: '',
  notes: ''
})

const getPhotoUrl = (photo) => {
  if (!photo) return ''
  if (photo.startsWith('http')) return photo
  return `http://localhost:3000${photo}`
}

const getSeverityName = (severity) => {
  const names = {
    mild: '轻度',
    moderate: '中度',
    severe: '严重'
  }
  return names[severity] || severity
}

const getStatusName = (status) => {
  const names = {
    identified: '已识别',
    treating: '治疗中',
    recovered: '已恢复',
    persistent: '持续中'
  }
  return names[status] || status
}

const getConfidenceClass = (confidence) => {
  if (confidence >= 80) return 'high'
  if (confidence >= 60) return 'medium'
  return 'low'
}

const formatDateTime = (dateTime) => {
  const d = new Date(dateTime)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const goBack = () => {
  router.back()
}

const confirmDelete = () => {
  showDeleteConfirm.value = true
}

const handleUpdate = async () => {
  updating.value = true
  try {
    await pestDiseaseApi.update(route.params.id, updateForm.value)
    fetchRecord()
  } catch (error) {
    console.error('更新失败:', error)
    alert('更新失败，请重试')
  } finally {
    updating.value = false
  }
}

const handleDelete = async () => {
  deleting.value = true
  try {
    await pestDiseaseApi.delete(route.params.id)
    router.push('/pest-diseases')
  } catch (error) {
    console.error('删除失败:', error)
    alert('删除失败，请重试')
  } finally {
    deleting.value = false
    showDeleteConfirm.value = false
  }
}

const fetchRecord = async () => {
  loading.value = true
  try {
    const response = await pestDiseaseApi.getById(route.params.id)
    record.value = response.data
    updateForm.value = {
      status: record.value.status || '',
      severity: record.value.severity || '',
      notes: record.value.notes || ''
    }
  } catch (error) {
    console.error('获取记录失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchRecord()
})
</script>

<style scoped>
.pest-disease-detail {
  max-width: 900px;
  margin: 0 auto;
}

.detail-card {
  margin-bottom: 24px;
}

.detail-header {
  display: flex;
  gap: 24px;
}

@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
  }
}

.detail-photo {
  width: 200px;
  height: 200px;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg-primary);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-placeholder {
  font-size: 64px;
}

.detail-info {
  flex: 1;
}

.detail-title {
  font-size: 28px;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 8px;
}

.confidence {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
}

.confidence.high {
  background: #E8F5E9;
  color: #2E7D32;
}

.confidence.medium {
  background: #FFF3E0;
  color: #E65100;
}

.confidence.low {
  background: #FFEBEE;
  color: #C62828;
}

.severity-badge,
.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
}

.severity-badge.mild {
  background: #E3F2FD;
  color: #1565C0;
}

.severity-badge.moderate {
  background: #FFF3E0;
  color: #E65100;
}

.severity-badge.severe {
  background: #FFEBEE;
  color: #C62828;
}

.status-badge.identified {
  background: #E3F2FD;
  color: #1565C0;
}

.status-badge.treating {
  background: #FFF3E0;
  color: #E65100;
}

.status-badge.recovered {
  background: #E8F5E9;
  color: #2E7D32;
}

.status-badge.persistent {
  background: #FFEBEE;
  color: #C62828;
}

.detail-time {
  font-size: 14px;
  color: var(--text-light);
  margin-top: 8px;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.detail-section {
  padding: 20px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.section-content {
  color: var(--text-secondary);
  line-height: 1.8;
}

.action-card {
  padding: 24px;
}

.action-form {
  max-width: 500px;
}

.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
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
  max-width: 400px;
}

.small-modal {
  max-width: 400px;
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

.text-center {
  text-align: center;
}

.text-light {
  color: var(--text-light);
  margin-top: 8px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 0 20px 20px;
}
</style>
