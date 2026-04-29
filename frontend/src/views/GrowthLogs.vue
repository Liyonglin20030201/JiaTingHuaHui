<template>
  <div class="growth-logs-page">
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">生长日志</h1>
        <p class="page-subtitle">记录花卉生长数据，查看生长趋势</p>
      </div>
      <button class="btn btn-primary" @click="showAddModal = true">
        ✏️ 添加记录
      </button>
    </div>

    <div class="tabs">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'list' }"
        @click="activeTab = 'list'"
      >
        生长记录
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'trend' }"
        @click="activeTab = 'trend'"
      >
        趋势分析
      </button>
    </div>

    <div v-if="activeTab === 'list'" class="tab-content">
      <div class="filter-section">
        <div class="form-group">
          <label class="form-label">选择花卉</label>
          <select v-model="selectedFlower" class="form-input" @change="fetchLogs">
            <option value="">全部花卉</option>
            <option v-for="flower in flowers" :key="flower.id" :value="flower.id">
              {{ flower.name }}
            </option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="logs.length === 0" class="empty-state">
        <div class="empty-state-icon">📝</div>
        <div class="empty-state-text">暂无生长记录，点击上方按钮开始记录</div>
      </div>

      <div v-else class="logs-list">
        <div 
          v-for="log in logs" 
          :key="log.id" 
          class="log-card card"
        >
          <div class="log-photo" v-if="log.photo">
            <img :src="getPhotoUrl(log.photo)" alt="生长照片" />
          </div>
          <div class="log-content">
            <div class="log-header">
              <span class="log-flower">{{ log.flower_name }}</span>
              <span class="log-date">{{ formatDate(log.record_date) }}</span>
            </div>
            <div class="log-metrics">
              <div class="metric-item" v-if="log.plant_height !== null">
                <span class="metric-label">株高</span>
                <span class="metric-value">{{ log.plant_height }}cm</span>
              </div>
              <div class="metric-item" v-if="log.leaf_count !== null">
                <span class="metric-label">叶片</span>
                <span class="metric-value">{{ log.leaf_count }}片</span>
              </div>
              <div class="metric-item" v-if="log.bud_count !== null">
                <span class="metric-label">花苞</span>
                <span class="metric-value">{{ log.bud_count }}个</span>
              </div>
              <div class="metric-item" v-if="log.flower_count !== null">
                <span class="metric-label">开花</span>
                <span class="metric-value">{{ log.flower_count }}朵</span>
              </div>
              <div class="metric-item">
                <span class="metric-label">状态</span>
                <span class="metric-value status-badge" :class="log.flowering_status">
                  {{ getFloweringStatusName(log.flowering_status) }}
                </span>
              </div>
            </div>
            <div class="log-notes" v-if="log.notes">
              {{ log.notes }}
            </div>
            <div class="log-actions">
              <button class="btn btn-sm btn-secondary" @click="editLog(log)">编辑</button>
              <button class="btn btn-sm btn-danger" @click="confirmDelete(log)">删除</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'trend'" class="tab-content">
      <div class="filter-section">
        <div class="form-group">
          <label class="form-label">选择花卉 *</label>
          <select v-model="trendFlower" class="form-input" @change="fetchTrendData">
            <option value="">请选择花卉</option>
            <option v-for="flower in flowers" :key="flower.id" :value="flower.id">
              {{ flower.name }}
            </option>
          </select>
        </div>
        <div class="form-group" v-if="availableMetrics.length > 0">
          <label class="form-label">显示指标</label>
          <div class="checkbox-group">
            <label v-for="metric in availableMetrics" :key="metric" class="checkbox-item">
              <input 
                type="checkbox" 
                :checked="selectedMetrics.includes(metric)" 
                @change="toggleMetric(metric)"
              />
              {{ getMetricName(metric) }}
            </label>
          </div>
        </div>
      </div>

      <div v-if="loadingTrend" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="!trendFlower" class="empty-state">
        <div class="empty-state-icon">📈</div>
        <div class="empty-state-text">请选择花卉查看生长趋势</div>
      </div>

      <div v-else-if="trendData.logs.length === 0" class="empty-state">
        <div class="empty-state-icon">📊</div>
        <div class="empty-state-text">该花卉暂无生长记录</div>
      </div>

      <div v-else class="trend-content">
        <div class="trend-summary card">
          <h3 class="summary-title">数据概览</h3>
          <div class="summary-stats">
            <div class="stat-item">
              <span class="stat-label">总记录数</span>
              <span class="stat-value">{{ trendData.summary.total_records }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">首次记录</span>
              <span class="stat-value">{{ formatDate(trendData.summary.first_record) }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">最新记录</span>
              <span class="stat-value">{{ formatDate(trendData.summary.last_record) }}</span>
            </div>
            <div class="stat-item" v-if="trendData.summary.avg_growth_rate !== null">
              <span class="stat-label">周平均生长</span>
              <span class="stat-value" :class="trendData.summary.avg_growth_rate >= 0 ? 'positive' : 'negative'">
                {{ trendData.summary.avg_growth_rate > 0 ? '+' : '' }}{{ trendData.summary.avg_growth_rate }}cm/周
              </span>
            </div>
          </div>
        </div>

        <div class="chart-card card">
          <h3 class="chart-title">生长趋势图</h3>
          <div ref="chartRef" class="chart-container"></div>
        </div>

        <div v-if="trendData.tasks.length > 0" class="tasks-card card">
          <h3 class="tasks-title">养护任务记录（图表中标注）</h3>
          <div class="tasks-list">
            <div v-for="task in trendData.tasks" :key="task.id" class="task-item">
              <span class="task-type" :class="task.task_type">{{ getTaskTypeName(task.task_type) }}</span>
              <span class="task-date">{{ formatDate(task.date) }}</span>
              <span class="task-desc">{{ task.description || '无描述' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showAddModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editingLog ? '编辑生长记录' : '添加生长记录' }}</h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="form-group">
            <label class="form-label">选择花卉 *</label>
            <select v-model="form.flower_id" class="form-input" required>
              <option value="">请选择</option>
              <option v-for="flower in flowers" :key="flower.id" :value="flower.id">
                {{ flower.name }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">记录日期</label>
            <input v-model="form.record_date" type="date" class="form-input" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">株高 (cm)</label>
              <input v-model.number="form.plant_height" type="number" step="0.1" class="form-input" placeholder="请输入" />
            </div>
            <div class="form-group">
              <label class="form-label">叶片数量</label>
              <input v-model.number="form.leaf_count" type="number" class="form-input" placeholder="请输入" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">花苞数量</label>
              <input v-model.number="form.bud_count" type="number" class="form-input" placeholder="请输入" />
            </div>
            <div class="form-group">
              <label class="form-label">开花数量</label>
              <input v-model.number="form.flower_count" type="number" class="form-input" placeholder="请输入" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">开花状态</label>
            <select v-model="form.flowering_status" class="form-input">
              <option value="not_budding">未孕蕾</option>
              <option value="budding">孕蕾中</option>
              <option value="flowering">开花中</option>
              <option value="fading">花谢中</option>
              <option value="dormant">休眠期</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">照片</label>
            <div 
              class="upload-area" 
              :class="{ 'has-image': form.preview }"
              @click="triggerPhotoInput"
            >
              <img v-if="form.preview" :src="form.preview" class="preview-image" />
              <div v-else class="upload-placeholder">
                <span class="upload-icon">📷</span>
                <span class="upload-text">点击上传照片</span>
              </div>
            </div>
            <input 
              type="file" 
              ref="photoInput" 
              @change="handlePhotoChange" 
              accept="image/*"
              style="display: none"
            />
          </div>

          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea v-model="form.notes" class="form-input" rows="3" placeholder="输入备注信息"></textarea>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '提交中...' : (editingLog ? '保存' : '添加') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch, nextTick } from 'vue'
import { growthLogApi, flowerApi } from '@/utils/api'
import * as echarts from 'echarts'

const activeTab = ref('list')
const loading = ref(false)
const loadingTrend = ref(false)
const logs = ref([])
const flowers = ref([])
const selectedFlower = ref('')
const trendFlower = ref('')
const selectedMetrics = ref(['plant_height', 'leaf_count'])
const availableMetrics = ref([])
const trendData = ref({ logs: [], tasks: [], summary: {} })
const showAddModal = ref(false)
const editingLog = ref(null)
const submitting = ref(false)
const chartRef = ref(null)
let chartInstance = null

const photoInput = ref(null)

const form = reactive({
  flower_id: '',
  record_date: new Date().toISOString().split('T')[0],
  plant_height: '',
  leaf_count: '',
  bud_count: '',
  flower_count: '',
  flowering_status: 'not_budding',
  notes: '',
  photo: null,
  preview: ''
})

const getPhotoUrl = (photo) => {
  if (!photo) return ''
  if (photo.startsWith('http')) return photo
  return `http://localhost:3000${photo}`
}

const formatDate = (date) => {
  if (!date) return '-'
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const getFloweringStatusName = (status) => {
  const names = {
    not_budding: '未孕蕾',
    budding: '孕蕾中',
    flowering: '开花中',
    fading: '花谢中',
    dormant: '休眠期'
  }
  return names[status] || status
}

const getMetricName = (metric) => {
  const names = {
    plant_height: '株高 (cm)',
    leaf_count: '叶片数量',
    bud_count: '花苞数量',
    flower_count: '开花数量'
  }
  return names[metric] || metric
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

const toggleMetric = (metric) => {
  const index = selectedMetrics.value.indexOf(metric)
  if (index > -1) {
    if (selectedMetrics.value.length > 1) {
      selectedMetrics.value.splice(index, 1)
    }
  } else {
    selectedMetrics.value.push(metric)
  }
  nextTick(() => {
    renderChart()
  })
}

const fetchFlowers = async () => {
  try {
    const response = await flowerApi.getAll()
    flowers.value = response.data
  } catch (error) {
    console.error('获取花卉列表失败:', error)
  }
}

const fetchLogs = async () => {
  loading.value = true
  try {
    const params = {}
    if (selectedFlower.value) {
      params.flower_id = selectedFlower.value
    }
    const response = await growthLogApi.getAll(params)
    logs.value = response.data
  } catch (error) {
    console.error('获取生长日志失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchTrendData = async () => {
  if (!trendFlower.value) {
    trendData.value = { logs: [], tasks: [], summary: {} }
    availableMetrics.value = []
    return
  }

  loadingTrend.value = true
  try {
    const response = await growthLogApi.getTrend({ flower_id: trendFlower.value })
    trendData.value = response.data
    availableMetrics.value = response.data.available_metrics || []
    
    if (selectedMetrics.value.length === 0 && availableMetrics.value.length > 0) {
      selectedMetrics.value = [availableMetrics.value[0]]
    }
    
    nextTick(() => {
      renderChart()
    })
  } catch (error) {
    console.error('获取趋势数据失败:', error)
  } finally {
    loadingTrend.value = false
  }
}

const renderChart = () => {
  if (!chartRef.value || trendData.value.logs.length === 0) return

  if (chartInstance) {
    chartInstance.dispose()
  }

  chartInstance = echarts.init(chartRef.value)

  const logs = trendData.value.logs
  const dates = logs.map(l => formatDate(l.record_date))
  
  const series = selectedMetrics.value.map(metric => {
    const colorMap = {
      plant_height: '#4CAF50',
      leaf_count: '#2196F3',
      bud_count: '#FF9800',
      flower_count: '#E91E63'
    }
    return {
      name: getMetricName(metric),
      type: 'line',
      data: logs.map(l => l[metric]),
      smooth: true,
      itemStyle: {
        color: colorMap[metric] || '#666'
      },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: colorMap[metric] || '#666' },
          { offset: 1, color: 'rgba(255,255,255,0.1)' }
        ])
      }
    }
  })

  const markPoints = []
  trendData.value.tasks.forEach(task => {
    const taskDate = formatDate(task.date)
    const dateIndex = dates.indexOf(taskDate)
    if (dateIndex !== -1) {
      markPoints.push({
        name: getTaskTypeName(task.task_type),
        xAxis: dateIndex,
        yAxis: 'max',
        itemStyle: {
          color: '#FF5722'
        },
        label: {
          show: true,
          formatter: getTaskTypeName(task.task_type)
        }
      })
    }
  })

  if (markPoints.length > 0 && series.length > 0) {
    series[0].markPoint = {
      data: markPoints,
      symbol: 'pin',
      symbolSize: 50
    }
  }

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        let result = params[0].axisValue + '<br/>'
        params.forEach(param => {
          result += `${param.marker} ${param.seriesName}: ${param.value}<br/>`
        })
        return result
      }
    },
    legend: {
      data: selectedMetrics.value.map(m => getMetricName(m))
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: dates,
      boundaryGap: false
    },
    yAxis: {
      type: 'value'
    },
    series: series
  }

  chartInstance.setOption(option)

  window.addEventListener('resize', () => {
    chartInstance?.resize()
  })
}

const triggerPhotoInput = () => {
  photoInput.value?.click()
}

const handlePhotoChange = (e) => {
  const file = e.target.files[0]
  if (file) {
    form.photo = file
    const reader = new FileReader()
    reader.onload = (e) => {
      form.preview = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const editLog = (log) => {
  editingLog.value = log
  form.flower_id = log.flower_id
  form.record_date = log.record_date
  form.plant_height = log.plant_height ?? ''
  form.leaf_count = log.leaf_count ?? ''
  form.bud_count = log.bud_count ?? ''
  form.flower_count = log.flower_count ?? ''
  form.flowering_status = log.flowering_status
  form.notes = log.notes ?? ''
  form.preview = log.photo ? getPhotoUrl(log.photo) : ''
  form.photo = null
  showAddModal.value = true
}

const resetForm = () => {
  editingLog.value = null
  form.flower_id = ''
  form.record_date = new Date().toISOString().split('T')[0]
  form.plant_height = ''
  form.leaf_count = ''
  form.bud_count = ''
  form.flower_count = ''
  form.flowering_status = 'not_budding'
  form.notes = ''
  form.photo = null
  form.preview = ''
}

const closeModal = () => {
  showAddModal.value = false
  resetForm()
}

const handleSubmit = async () => {
  if (!form.flower_id) {
    alert('请选择花卉')
    return
  }

  submitting.value = true
  try {
    const formData = new FormData()
    formData.append('flower_id', form.flower_id)
    formData.append('record_date', form.record_date)
    if (form.plant_height !== '') formData.append('plant_height', form.plant_height)
    if (form.leaf_count !== '') formData.append('leaf_count', form.leaf_count)
    if (form.bud_count !== '') formData.append('bud_count', form.bud_count)
    if (form.flower_count !== '') formData.append('flower_count', form.flower_count)
    formData.append('flowering_status', form.flowering_status)
    if (form.notes) formData.append('notes', form.notes)
    if (form.photo) {
      formData.append('photo', form.photo)
    }

    if (editingLog.value) {
      await growthLogApi.update(editingLog.value.id, formData)
    } else {
      await growthLogApi.create(formData)
    }

    closeModal()
    fetchLogs()
    if (activeTab.value === 'trend') {
      fetchTrendData()
    }
  } catch (error) {
    console.error('保存失败:', error)
    alert(error.response?.data?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

const confirmDelete = (log) => {
  if (confirm('确定要删除这条记录吗？')) {
    deleteLog(log.id)
  }
}

const deleteLog = async (id) => {
  try {
    await growthLogApi.delete(id)
    fetchLogs()
  } catch (error) {
    console.error('删除失败:', error)
    alert('删除失败')
  }
}

onMounted(() => {
  fetchFlowers()
  fetchLogs()
})

watch(activeTab, (newTab) => {
  if (newTab === 'list') {
    fetchLogs()
  }
})
</script>

<style scoped>
.growth-logs-page {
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

.filter-section {
  display: flex;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 200px;
}

.form-label {
  font-size: 14px;
  color: var(--text-secondary);
  font-weight: 500;
}

.form-input {
  padding: 10px 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  background: var(--bg-white);
  color: var(--text-primary);
  font-size: 14px;
  transition: var(--transition);
}

.form-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 60px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-state-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state-text {
  color: var(--text-secondary);
  font-size: 16px;
}

.logs-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(450px, 1fr));
  gap: 20px;
}

.log-card {
  display: flex;
  gap: 16px;
}

.log-photo {
  width: 120px;
  height: 120px;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg-primary);
  flex-shrink: 0;
}

.log-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.log-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.log-flower {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.log-date {
  font-size: 13px;
  color: var(--text-secondary);
}

.log-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
}

.metric-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 12px;
  background: var(--bg-primary);
  border-radius: var(--radius);
  min-width: 70px;
}

.metric-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.metric-value {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.metric-value.status-badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  display: inline-block;
  width: fit-content;
}

.status-badge.not_budding {
  background: #E3F2FD;
  color: #1565C0;
}

.status-badge.budding {
  background: #FFF3E0;
  color: #E65100;
}

.status-badge.flowering {
  background: #FCE4EC;
  color: #C2185B;
}

.status-badge.fading {
  background: #E0F2F1;
  color: #00695C;
}

.status-badge.dormant {
  background: #ECEFF1;
  color: #37474F;
}

.log-notes {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
  line-height: 1.5;
}

.log-actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: var(--transition);
}

.btn-sm {
  padding: 6px 12px;
  font-size: 12px;
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover {
  background: var(--primary-dark);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.btn-secondary:hover {
  background: var(--bg-primary);
}

.btn-danger {
  background: #FEE;
  color: #C62828;
}

.btn-danger:hover {
  background: #FFCDD2;
}

.trend-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.trend-summary,
.chart-card,
.tasks-card {
  padding: 20px;
}

.summary-title,
.chart-title,
.tasks-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.summary-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.stat-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.stat-value.positive {
  color: #2E7D32;
}

.stat-value.negative {
  color: #C62828;
}

.chart-container {
  width: 100%;
  height: 400px;
}

.tasks-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.task-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.task-type {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.task-type.water {
  background: #E3F2FD;
  color: #1565C0;
}

.task-type.fertilize {
  background: #FFF8E1;
  color: #F57F17;
}

.task-type.prune {
  background: #E8F5E9;
  color: #2E7D32;
}

.task-type.repot {
  background: #F3E5F5;
  color: #7B1FA2;
}

.task-date {
  font-size: 13px;
  color: var(--text-secondary);
}

.task-desc {
  font-size: 13px;
  color: var(--text-primary);
  margin-left: auto;
}

.checkbox-group {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.checkbox-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--text-primary);
  cursor: pointer;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  padding: 20px;
}

.modal {
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  background: var(--bg-white);
  border-radius: var(--radius-lg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid var(--border-color);
}

.modal-header h3 {
  font-size: 18px;
  color: var(--text-primary);
}

.modal-close {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  font-size: 24px;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: var(--transition);
}

.modal-close:hover {
  background: var(--bg-primary);
  color: var(--text-primary);
}

.modal-body {
  padding: 20px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.upload-area {
  border: 2px dashed var(--border-color);
  border-radius: var(--radius);
  padding: 24px;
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
  max-height: 200px;
  object-fit: contain;
  border-radius: var(--radius);
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.upload-icon {
  font-size: 36px;
}

.upload-text {
  font-size: 14px;
  color: var(--text-secondary);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

textarea.form-input {
  resize: vertical;
  min-height: 80px;
}
</style>
