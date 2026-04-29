<template>
  <div class="pest-diseases-page">
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">病虫害识别</h1>
        <p class="page-subtitle">上传图片识别病虫害并查看防治历史</p>
      </div>
      <button class="btn btn-primary" @click="showIdentifyModal = true">
        🔍 识别病虫害
      </button>
    </div>

    <div class="tabs">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'history' }"
        @click="activeTab = 'history'"
      >
        识别历史
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'stats' }"
        @click="activeTab = 'stats'"
      >
        统计分析
      </button>
    </div>

    <div v-if="activeTab === 'history'">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="records.length === 0" class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <div class="empty-state-text">暂无识别记录，点击上方按钮开始识别</div>
      </div>

      <div v-else class="records-list">
        <div 
          v-for="record in records" 
          :key="record.id" 
          class="record-card card"
          @click="goToDetail(record.id)"
        >
          <div class="record-photo">
            <img v-if="record.photo" :src="getPhotoUrl(record.photo)" :alt="record.detected_type" />
            <span v-else class="photo-placeholder">🖼️</span>
          </div>
          <div class="record-info">
            <div class="record-type">
              <span class="type-name">{{ record.detected_type }}</span>
              <span class="confidence" :class="getConfidenceClass(record.confidence)">
                置信度: {{ record.confidence }}%
              </span>
            </div>
            <div class="record-meta">
              <span class="severity-badge" :class="record.severity">
                {{ getSeverityName(record.severity) }}
              </span>
              <span class="status-badge" :class="record.status">
                {{ getStatusName(record.status) }}
              </span>
              <span class="flower-name" v-if="record.flower_name">
                🌺 {{ record.flower_name }}
              </span>
            </div>
            <div class="record-time">
              识别时间: {{ formatDateTime(record.identified_at) }}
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
            <div class="stat-value">{{ statistics?.this_month_count || 0 }}</div>
            <div class="stat-label">本月识别次数</div>
          </div>
        </div>

        <div v-if="statistics?.by_type && statistics.by_type.length > 0" class="stats-section">
          <h3 class="stats-title">常见病虫害类型</h3>
          <div class="type-list">
            <div v-for="(item, index) in statistics.by_type" :key="item.detected_type" class="type-item">
              <span class="type-rank">{{ index + 1 }}</span>
              <span class="type-name">{{ item.detected_type }}</span>
              <span class="type-count">{{ item.count }} 次</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showIdentifyModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>识别病虫害</h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleIdentify" class="modal-body">
          <div class="form-group">
            <label class="form-label">选择花卉（可选）</label>
            <select v-model="identifyForm.flower_id" class="form-input">
              <option value="">不关联花卉</option>
              <option v-for="flower in flowers" :key="flower.id" :value="flower.id">
                {{ flower.name }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">上传图片 *</label>
            <div 
              class="upload-area" 
              :class="{ 'has-image': previewImage }"
              @click="triggerFileInput"
            >
              <img v-if="previewImage" :src="previewImage" class="preview-image" />
              <div v-else class="upload-placeholder">
                <span class="upload-icon">📷</span>
                <span class="upload-text">点击或拖拽图片到此处</span>
                <span class="upload-hint">支持 JPG、PNG、GIF 格式</span>
              </div>
            </div>
            <input 
              type="file" 
              ref="fileInput" 
              @change="handleFileChange" 
              accept="image/*"
              style="display: none"
            />
          </div>

          <div v-if="identifyError" class="error-section">
            <div class="error-message">
              ❌ {{ identifyError }}
            </div>
          </div>

          <div v-if="identifyResult" class="result-section">
            <div class="result-header">
              <h4>识别结果</h4>
              <span class="result-confidence" :class="getConfidenceClass(identifyResult.confidence)">
                置信度: {{ identifyResult.confidence }}%
              </span>
            </div>
            <div class="result-type">
              <span class="severity-badge" :class="identifyResult.severity">
                {{ getSeverityName(identifyResult.severity) }}
              </span>
              <span class="type-name">{{ identifyResult.detected_type }}</span>
            </div>
            
            <div v-if="identifyResult.symptoms" class="result-detail">
              <h5>症状表现</h5>
              <p>{{ identifyResult.symptoms }}</p>
            </div>

            <div v-if="identifyResult.prevention_methods" class="result-detail">
              <h5>预防措施</h5>
              <p>{{ identifyResult.prevention_methods }}</p>
            </div>

            <div v-if="identifyResult.treatment_methods" class="result-detail">
              <h5>治疗方法</h5>
              <p>{{ identifyResult.treatment_methods }}</p>
            </div>

            <div v-if="identifyResult.is_simulation" class="simulation-note">
              ⚠️ 当前为模拟识别模式，请配置百度AI API密钥以使用真实识别功能
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">取消</button>
            <button 
              v-if="!identifyResult" 
              type="button" 
              class="btn btn-primary" 
              :disabled="!selectedFile || identifying"
              @click="identify"
            >
              {{ identifying ? '识别中...' : '开始识别' }}
            </button>
            <button 
              v-if="identifyResult" 
              type="button" 
              class="btn btn-secondary" 
              @click="resetIdentify"
            >
              重新识别
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { pestDiseaseApi, flowerApi } from '@/utils/api'

const router = useRouter()

const activeTab = ref('history')
const loading = ref(false)
const loadingStats = ref(false)
const records = ref([])
const flowers = ref([])
const statistics = ref(null)
const showIdentifyModal = ref(false)
const identifying = ref(false)
const fileInput = ref(null)
const selectedFile = ref(null)
const previewImage = ref('')
const identifyResult = ref(null)

const identifyForm = ref({
  flower_id: ''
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

const goToDetail = (id) => {
  router.push(`/pest-diseases/${id}`)
}

const triggerFileInput = () => {
  fileInput.value?.click()
}

const handleFileChange = (e) => {
  const file = e.target.files[0]
  if (file) {
    selectedFile.value = file
    const reader = new FileReader()
    reader.onload = (e) => {
      previewImage.value = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const identifyError = ref('')

const identify = async () => {
  if (!selectedFile.value) return

  identifying.value = true
  identifyResult.value = null
  identifyError.value = ''

  try {
    const formData = new FormData()
    formData.append('image', selectedFile.value)
    if (identifyForm.value.flower_id) {
      formData.append('flower_id', identifyForm.value.flower_id)
    }

    const response = await pestDiseaseApi.identify(formData)
    if (response.data && response.data.success) {
      identifyResult.value = response.data.result
    } else {
      identifyError.value = response.data?.message || '识别失败，请重试'
    }
  } catch (error) {
    console.error('识别失败:', error)
    identifyError.value = error.response?.data?.message || '识别失败，请重试'
  } finally {
    identifying.value = false
  }
}

const resetIdentify = () => {
  selectedFile.value = null
  previewImage.value = ''
  identifyResult.value = null
  identifyError.value = ''
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const closeModal = () => {
  showIdentifyModal.value = false
  resetIdentify()
  fetchRecords()
}

const fetchRecords = async () => {
  loading.value = true
  try {
    const response = await pestDiseaseApi.getAll()
    records.value = response.data
  } catch (error) {
    console.error('获取记录失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchFlowers = async () => {
  try {
    const response = await flowerApi.getAll()
    flowers.value = response.data
  } catch (error) {
    console.error('获取花卉列表失败:', error)
  }
}

const fetchStatistics = async () => {
  loadingStats.value = true
  try {
    const response = await pestDiseaseApi.getStatistics()
    statistics.value = response.data
  } catch (error) {
    console.error('获取统计失败:', error)
  } finally {
    loadingStats.value = false
  }
}

onMounted(() => {
  fetchRecords()
  fetchFlowers()
  fetchStatistics()
})
</script>

<style scoped>
.pest-diseases-page {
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

.records-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 20px;
}

.record-card {
  display: flex;
  gap: 16px;
  cursor: pointer;
  transition: var(--transition);
}

.record-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.record-photo {
  width: 100px;
  height: 100px;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg-primary);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.record-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-placeholder {
  font-size: 36px;
}

.record-info {
  flex: 1;
}

.record-type {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.type-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.confidence {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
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

.record-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.severity-badge,
.status-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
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

.flower-name {
  font-size: 12px;
  color: var(--text-secondary);
}

.record-time {
  font-size: 12px;
  color: var(--text-light);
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

.type-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.type-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: var(--bg-white);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.type-rank {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--primary-color);
  color: white;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 600;
  margin-right: 16px;
}

.type-name {
  flex: 1;
  font-weight: 500;
  color: var(--text-primary);
}

.type-count {
  color: var(--text-secondary);
  font-size: 14px;
}

.modal {
  max-width: 600px;
}

.upload-area {
  border: 2px dashed var(--border-color);
  border-radius: var(--radius);
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: var(--transition);
}

.upload-area:hover {
  border-color: var(--primary-color);
  background: var(--primary-light);
}

.upload-area.has-image {
  padding: 0;
  border: none;
}

.preview-image {
  width: 100%;
  max-height: 300px;
  object-fit: contain;
  border-radius: var(--radius);
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.upload-icon {
  font-size: 48px;
}

.upload-text {
  font-size: 16px;
  color: var(--text-primary);
}

.upload-hint {
  font-size: 12px;
  color: var(--text-light);
}

.result-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.result-header h4 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.result-confidence {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
}

.result-type {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.result-type .type-name {
  font-size: 18px;
  font-weight: 600;
}

.result-detail {
  margin-bottom: 16px;
}

.result-detail h5 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.result-detail p {
  color: var(--text-secondary);
  line-height: 1.6;
}

.simulation-note {
  margin-top: 16px;
  padding: 12px;
  background: #FFF3E0;
  color: #E65100;
  border-radius: var(--radius);
  font-size: 13px;
}

.error-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.error-message {
  padding: 16px;
  background: #FFEBEE;
  color: #C62828;
  border-radius: var(--radius);
  font-size: 14px;
  line-height: 1.6;
}
</style>
