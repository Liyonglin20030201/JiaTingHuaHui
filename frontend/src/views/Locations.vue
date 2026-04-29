<template>
  <div class="locations-page">
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">位置管理</h1>
        <p class="page-subtitle">管理花卉摆放位置，分析环境对生长的影响</p>
      </div>
      <button class="btn btn-primary" @click="showAddModal = true">
        ➕ 添加位置
      </button>
    </div>

    <div class="tabs">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'list' }"
        @click="activeTab = 'list'"
      >
        位置列表
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'analysis' }"
        @click="activeTab = 'analysis'"
      >
        位置对比分析
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'history' }"
        @click="activeTab = 'history'"
      >
        移动历史
      </button>
    </div>

    <div v-if="activeTab === 'list'" class="tab-content">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="locations.length === 0" class="empty-state">
        <div class="empty-state-icon">🏠</div>
        <div class="empty-state-text">暂无位置信息，点击上方按钮添加</div>
      </div>

      <div v-else class="locations-grid">
        <div 
          v-for="location in locations" 
          :key="location.id" 
          class="location-card card"
        >
          <div class="location-header">
            <div class="location-title">
              <span class="location-icon">{{ getLocationIcon(location.type) }}</span>
              <span class="location-name">{{ location.name }}</span>
            </div>
            <div class="location-actions">
              <button class="btn btn-sm btn-secondary" @click="editLocation(location)">编辑</button>
              <button class="btn btn-sm btn-danger" @click="confirmDelete(location)">删除</button>
            </div>
          </div>
          
          <div class="location-info">
            <div class="info-item">
              <span class="info-label">类型</span>
              <span class="info-value">{{ location.type_name }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">光照</span>
              <span class="info-value">{{ location.light_condition_name }}</span>
            </div>
            <div class="info-item" v-if="location.window_direction !== 'none'">
              <span class="info-label">朝向</span>
              <span class="info-value">{{ location.window_direction_name }}</span>
            </div>
          </div>

          <div class="location-stats" v-if="location.flower_count > 0">
            <div class="stat-item">
              <span class="stat-icon">🌺</span>
              <span class="stat-text">{{ location.flower_count }} 盆花卉</span>
            </div>
            <button class="btn btn-sm btn-text" @click="viewLocationDetail(location)">
              查看详情 →
            </button>
          </div>

          <div class="location-stats" v-else>
            <span class="text-secondary">暂无花卉</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'analysis'" class="tab-content">
      <div v-if="loadingAnalysis" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="analysisData.locations.length < 2" class="empty-state">
        <div class="empty-state-icon">📊</div>
        <div class="empty-state-text">需要至少2个位置才能进行对比分析</div>
      </div>

      <div v-else class="analysis-content">
        <div class="summary-card card">
          <h3 class="summary-title">环境数据总览</h3>
          <div class="summary-stats">
            <div class="stat-item">
              <span class="stat-label">位置总数</span>
              <span class="stat-value">{{ analysisData.summary.total_locations }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">花卉总数</span>
              <span class="stat-value">{{ analysisData.summary.total_flowers }}</span>
            </div>
            <div class="stat-item" v-if="analysisData.summary.avg_temp_all">
              <span class="stat-label">平均温度</span>
              <span class="stat-value">{{ analysisData.summary.avg_temp_all.toFixed(1) }}°C</span>
            </div>
            <div class="stat-item" v-if="analysisData.summary.avg_humidity_all">
              <span class="stat-label">平均湿度</span>
              <span class="stat-value">{{ analysisData.summary.avg_humidity_all.toFixed(1) }}%</span>
            </div>
          </div>
        </div>

        <div class="chart-card card">
          <h3 class="chart-title">各位置花卉数量对比</h3>
          <div ref="flowerCountChart" class="chart-container"></div>
        </div>

        <div class="chart-row">
          <div class="chart-card card">
            <h3 class="chart-title">平均温度对比</h3>
            <div ref="tempChart" class="chart-container small"></div>
          </div>
          <div class="chart-card card">
            <h3 class="chart-title">平均湿度对比</h3>
            <div ref="humidityChart" class="chart-container small"></div>
          </div>
        </div>

        <div v-if="hasGrowthData" class="chart-card card">
          <h3 class="chart-title">各位置生长指标对比</h3>
          <div ref="growthChart" class="chart-container"></div>
        </div>

        <div v-if="hasMoveGrowthData" class="chart-card card">
          <h3 class="chart-title">移动前后生长变化对比</h3>
          <div class="move-growth-select" v-if="moveGrowthList.length > 0">
            <select v-model="selectedMoveFlower" class="form-input">
              <option value="">选择查看的花卉</option>
              <option v-for="item in moveGrowthList" :key="item.flower_id" :value="item.flower_id">
                {{ item.flower_name }} ({{ item.from_location_name }} → {{ item.to_location_name }})
              </option>
            </select>
          </div>
          <div ref="moveGrowthChart" class="chart-container" v-if="selectedMoveData"></div>
          <div v-else-if="moveGrowthList.length > 0" class="empty-state small">
            <div class="empty-state-text">请选择要查看的花卉</div>
          </div>
        </div>

        <div class="detail-card card">
          <h3 class="detail-title">位置详情对比</h3>
          <div class="locations-compare">
            <div v-for="loc in analysisData.locations" :key="loc.id" class="location-detail">
              <div class="detail-header">
                <span class="detail-icon">{{ getLocationIcon(loc.type) }}</span>
                <span class="detail-name">{{ loc.name }}</span>
              </div>
              <div class="detail-info">
                <div class="detail-row">
                  <span class="detail-label">类型</span>
                  <span class="detail-value">{{ loc.type_name }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">光照</span>
                  <span class="detail-value">{{ loc.light_condition_name }}</span>
                </div>
                <div class="detail-row" v-if="loc.environment?.avg_temp">
                  <span class="detail-label">平均温度</span>
                  <span class="detail-value">{{ loc.environment.avg_temp.toFixed(1) }}°C</span>
                </div>
                <div class="detail-row" v-if="loc.environment?.avg_humidity">
                  <span class="detail-label">平均湿度</span>
                  <span class="detail-value">{{ loc.environment.avg_humidity.toFixed(1) }}%</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">花卉数量</span>
                  <span class="detail-value">{{ loc.flower_count }} 盆</span>
                </div>
                <div class="detail-row" v-if="loc.growth_metrics?.avg_height">
                  <span class="detail-label">平均株高</span>
                  <span class="detail-value">{{ loc.growth_metrics.avg_height.toFixed(1) }}cm</span>
                </div>
                <div class="detail-row" v-if="loc.growth_metrics?.avg_leaf_count">
                  <span class="detail-label">平均叶片</span>
                  <span class="detail-value">{{ loc.growth_metrics.avg_leaf_count.toFixed(0) }} 片</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'history'" class="tab-content">
      <div v-if="loadingHistory" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="moveHistory.length === 0" class="empty-state">
        <div class="empty-state-icon">📋</div>
        <div class="empty-state-text">暂无移动历史记录</div>
      </div>

      <div v-else class="history-list">
        <div v-for="record in moveHistory" :key="record.id" class="history-card card">
          <div class="history-header">
            <span class="history-flower">{{ record.flower_name }}</span>
            <span class="history-time">{{ formatDateTime(record.move_date) }}</span>
          </div>
          <div class="history-path">
            <span class="location-badge">{{ record.from_location_name || '未知位置' }}</span>
            <span class="arrow">→</span>
            <span class="location-badge to">{{ record.to_location_name }}</span>
          </div>
          <div class="history-env" v-if="record.avg_temperature || record.avg_humidity">
            <span v-if="record.avg_temperature">🌡️ {{ record.avg_temperature }}°C</span>
            <span v-if="record.avg_humidity">💧 {{ record.avg_humidity }}%</span>
          </div>
          <div class="history-notes" v-if="record.reason || record.notes">
            <div v-if="record.reason" class="note-item">
              <span class="note-label">原因:</span>
              <span>{{ record.reason }}</span>
            </div>
            <div v-if="record.notes" class="note-item">
              <span class="note-label">备注:</span>
              <span>{{ record.notes }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showAddModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editingLocation ? '编辑位置' : '添加位置' }}</h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="form-group">
            <label class="form-label">位置名称 *</label>
            <input v-model="form.name" type="text" class="form-input" placeholder="如：阳台、客厅" required />
          </div>

          <div class="form-group">
            <label class="form-label">位置类型</label>
            <select v-model="form.type" class="form-input">
              <option value="balcony">阳台</option>
              <option value="living_room">客厅</option>
              <option value="bedroom">卧室</option>
              <option value="study">书房</option>
              <option value="kitchen">厨房</option>
              <option value="bathroom">卫生间</option>
              <option value="other">其他</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">光照条件</label>
            <select v-model="form.light_condition" class="form-input">
              <option value="full_sun">全日照</option>
              <option value="partial_sun">半日照</option>
              <option value="partial_shade">半阴</option>
              <option value="full_shade">全阴</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">窗户朝向</label>
            <select v-model="form.window_direction" class="form-input">
              <option value="none">无</option>
              <option value="east">东向</option>
              <option value="south">南向</option>
              <option value="west">西向</option>
              <option value="north">北向</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">描述</label>
            <textarea v-model="form.description" class="form-input" rows="3" placeholder="位置描述"></textarea>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '提交中...' : (editingLocation ? '保存' : '添加') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showMoveModal" class="modal-overlay" @click.self="closeMoveModal">
      <div class="modal">
        <div class="modal-header">
          <h3>移动花卉</h3>
          <button class="modal-close" @click="closeMoveModal">&times;</button>
        </div>
        <form @submit.prevent="handleMoveFlower" class="modal-body">
          <div class="form-group">
            <label class="form-label">选择花卉 *</label>
            <select v-model="moveForm.flower_id" class="form-input" required>
              <option value="">请选择</option>
              <option v-for="flower in flowers" :key="flower.id" :value="flower.id">
                {{ flower.name }} (当前: {{ flower.location || '未设置' }})
              </option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">目标位置 *</label>
            <select v-model="moveForm.to_location_id" class="form-input" required>
              <option value="">请选择</option>
              <option v-for="loc in locations" :key="loc.id" :value="loc.id">
                {{ loc.name }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">移动原因</label>
            <input v-model="moveForm.reason" type="text" class="form-input" placeholder="如：调整光照、改善通风" />
          </div>

          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea v-model="moveForm.notes" class="form-input" rows="2" placeholder="备注信息"></textarea>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeMoveModal">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submittingMove">
              {{ submittingMove ? '提交中...' : '确认移动' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showDetailModal" class="modal-overlay large" @click.self="closeDetailModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ selectedLocation?.name }} - 详情</h3>
          <button class="modal-close" @click="closeDetailModal">&times;</button>
        </div>
        <div class="modal-body detail-modal-body">
          <div v-if="locationDetail?.flowers?.length > 0" class="flowers-in-location">
            <h4>当前花卉 ({{ locationDetail.flowers.length }} 盆)</h4>
            <div class="flowers-list">
              <div v-for="flower in locationDetail.flowers" :key="flower.id" class="flower-item">
                <div class="flower-photo" v-if="flower.photo">
                  <img :src="getPhotoUrl(flower.photo)" :alt="flower.name" />
                </div>
                <div class="flower-info">
                  <span class="flower-name">{{ flower.name }}</span>
                  <span class="flower-variety" v-if="flower.variety">{{ flower.variety }}</span>
                  <span class="flower-status" :class="flower.status">{{ getStatusName(flower.status) }}</span>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="empty-state small">
            <div class="empty-state-text">该位置暂无花卉</div>
          </div>

          <div class="quick-action">
            <button class="btn btn-primary" @click="startMoveFromLocation">
              移动该位置的花卉
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { locationApi, flowerApi } from '@/utils/api'
import * as echarts from 'echarts'

const activeTab = ref('list')
const loading = ref(false)
const loadingAnalysis = ref(false)
const loadingHistory = ref(false)
const locations = ref([])
const flowers = ref([])
const moveHistory = ref([])
const analysisData = ref({ locations: [], summary: {}, move_growth_analysis: [] })
const showAddModal = ref(false)
const showMoveModal = ref(false)
const showDetailModal = ref(false)
const editingLocation = ref(null)
const selectedLocation = ref(null)
const locationDetail = ref(null)
const submitting = ref(false)
const submittingMove = ref(false)

const flowerCountChart = ref(null)
const tempChart = ref(null)
const humidityChart = ref(null)
const growthChart = ref(null)
const moveGrowthChart = ref(null)
const selectedMoveFlower = ref('')

let flowerCountChartInstance = null
let tempChartInstance = null
let humidityChartInstance = null
let growthChartInstance = null
let moveGrowthChartInstance = null

const form = reactive({
  name: '',
  type: 'other',
  light_condition: 'partial_sun',
  window_direction: 'none',
  description: ''
})

const moveForm = reactive({
  flower_id: '',
  to_location_id: '',
  reason: '',
  notes: ''
})

const hasGrowthData = ref(false)

const getLocationIcon = (type) => {
  const icons = {
    balcony: '🌞',
    living_room: '🛋️',
    bedroom: '🛏️',
    study: '📚',
    kitchen: '🍳',
    bathroom: '🚿',
    other: '📍'
  }
  return icons[type] || '📍'
}

const getStatusName = (status) => {
  const names = {
    growing: '生长中',
    flowering: '开花中',
    dormant: '休眠中',
    sick: '生病',
    healthy: '健康'
  }
  return names[status] || status
}

const getPhotoUrl = (photo) => {
  if (!photo) return ''
  if (photo.startsWith('http')) return photo
  return `http://localhost:3000${photo}`
}

const formatDateTime = (dateTime) => {
  if (!dateTime) return '-'
  const d = new Date(dateTime)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const hasMoveGrowthData = computed(() => {
  const moveGrowth = analysisData.value.move_growth_analysis || []
  return moveGrowth.length > 0
})

const moveGrowthList = computed(() => {
  return analysisData.value.move_growth_analysis || []
})

const selectedMoveData = computed(() => {
  if (!selectedMoveFlower.value) return null
  return moveGrowthList.value.find(m => m.flower_id === parseInt(selectedMoveFlower.value))
})

const fetchLocations = async () => {
  loading.value = true
  try {
    const response = await locationApi.getAll()
    locations.value = response.data
  } catch (error) {
    console.error('获取位置列表失败:', error)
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

const fetchMoveHistory = async () => {
  loadingHistory.value = true
  try {
    const response = await locationApi.getMoveHistory({ limit: 50 })
    moveHistory.value = response.data
  } catch (error) {
    console.error('获取移动历史失败:', error)
  } finally {
    loadingHistory.value = false
  }
}

const fetchAnalysis = async () => {
  loadingAnalysis.value = true
  try {
    const response = await locationApi.getAnalysis()
    analysisData.value = response.data
    
    hasGrowthData.value = response.data.locations.some(loc => 
      loc.growth_metrics && (loc.growth_metrics.avg_height || loc.growth_metrics.avg_leaf_count)
    )

    nextTick(() => {
      renderAnalysisCharts()
    })
  } catch (error) {
    console.error('获取分析数据失败:', error)
  } finally {
    loadingAnalysis.value = false
  }
}

const renderAnalysisCharts = () => {
  const locations = analysisData.value.locations
  if (locations.length === 0) return

  if (flowerCountChart.value) {
    if (flowerCountChartInstance) flowerCountChartInstance.dispose()
    flowerCountChartInstance = echarts.init(flowerCountChart.value)
    
    const option = {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: {
        type: 'category',
        data: locations.map(l => l.name),
        axisLabel: { rotate: 30 }
      },
      yAxis: { type: 'value', name: '花卉数量' },
      series: [{
        type: 'bar',
        data: locations.map(l => l.flower_count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#83bff6' },
            { offset: 1, color: '#188df0' }
          ])
        }
      }]
    }
    flowerCountChartInstance.setOption(option)
  }

  const locWithEnvData = locations.filter(l => l.environment && (l.environment.avg_temp || l.environment.avg_humidity))
  
  if (locWithEnvData.length > 0) {
    if (tempChart.value) {
      if (tempChartInstance) tempChartInstance.dispose()
      tempChartInstance = echarts.init(tempChart.value)
      
      const tempOption = {
        tooltip: { trigger: 'item' },
        series: [{
          type: 'pie',
          radius: '60%',
          data: locWithEnvData.filter(l => l.environment.avg_temp).map(l => ({
            name: l.name,
            value: l.environment.avg_temp
          })),
          label: {
            formatter: '{b}: {c}°C'
          }
        }],
        color: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7']
      }
      tempChartInstance.setOption(tempOption)
    }

    if (humidityChart.value) {
      if (humidityChartInstance) humidityChartInstance.dispose()
      humidityChartInstance = echarts.init(humidityChart.value)
      
      const humidityOption = {
        tooltip: { trigger: 'item' },
        series: [{
          type: 'pie',
          radius: '60%',
          data: locWithEnvData.filter(l => l.environment.avg_humidity).map(l => ({
            name: l.name,
            value: l.environment.avg_humidity
          })),
          label: {
            formatter: '{b}: {c}%'
          }
        }],
        color: ['#A8E6CF', '#DCEDC1', '#FFD3B6', '#FFAAA5', '#D9D2E9']
      }
      humidityChartInstance.setOption(humidityOption)
    }
  }

  const locWithGrowthData = locations.filter(l => 
    l.growth_metrics && (l.growth_metrics.avg_height || l.growth_metrics.avg_leaf_count)
  )

  if (locWithGrowthData.length > 0 && growthChart.value) {
    if (growthChartInstance) growthChartInstance.dispose()
    growthChartInstance = echarts.init(growthChart.value)

    const series = []
    if (locWithGrowthData.some(l => l.growth_metrics.avg_height)) {
      series.push({
        name: '平均株高(cm)',
        type: 'bar',
        data: locWithGrowthData.map(l => l.growth_metrics.avg_height || 0)
      })
    }
    if (locWithGrowthData.some(l => l.growth_metrics.avg_leaf_count)) {
      series.push({
        name: '平均叶片数',
        type: 'bar',
        data: locWithGrowthData.map(l => l.growth_metrics.avg_leaf_count || 0)
      })
    }

    const growthOption = {
      tooltip: { trigger: 'axis' },
      legend: { data: series.map(s => s.name) },
      xAxis: {
        type: 'category',
        data: locWithGrowthData.map(l => l.name),
        axisLabel: { rotate: 30 }
      },
      yAxis: { type: 'value' },
      series: series
    }
    growthChartInstance.setOption(growthOption)
  }

  if (selectedMoveData.value && moveGrowthChart.value) {
    renderMoveGrowthChart()
  }
}

const renderMoveGrowthChart = () => {
  if (!selectedMoveData.value || !moveGrowthChart.value) return
  
  const data = selectedMoveData.value
  
  if (moveGrowthChartInstance) moveGrowthChartInstance.dispose()
  moveGrowthChartInstance = echarts.init(moveGrowthChart.value)

  const categories = ['移动前', '移动后']
  const series = []

  if (data.before_metrics?.avg_height !== null || data.after_metrics?.avg_height !== null) {
    series.push({
      name: '株高(cm)',
      type: 'line',
      data: [data.before_metrics?.avg_height ?? null, data.after_metrics?.avg_height ?? null],
      smooth: true,
      lineStyle: { width: 3 },
      symbol: 'circle',
      symbolSize: 10,
      markPoint: {
        data: [
          { type: 'max', name: '最大值' },
          { type: 'min', name: '最小值' }
        ]
      }
    })
  }

  if (data.before_metrics?.avg_leaf_count !== null || data.after_metrics?.avg_leaf_count !== null) {
    series.push({
      name: '叶片数',
      type: 'line',
      data: [data.before_metrics?.avg_leaf_count ?? null, data.after_metrics?.avg_leaf_count ?? null],
      smooth: true,
      lineStyle: { width: 3 },
      symbol: 'circle',
      symbolSize: 10
    })
  }

  if (data.before_metrics?.avg_bud_count !== null || data.after_metrics?.avg_bud_count !== null) {
    series.push({
      name: '花苞数',
      type: 'line',
      data: [data.before_metrics?.avg_bud_count ?? null, data.after_metrics?.avg_bud_count ?? null],
      smooth: true,
      lineStyle: { width: 3 },
      symbol: 'circle',
      symbolSize: 10
    })
  }

  const titleStr = `${data.flower_name}：${data.from_location_name} → ${data.to_location_name}`

  const option = {
    title: {
      text: titleStr,
      left: 'center',
      textStyle: { fontSize: 14, color: '#333' }
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        let result = params[0].axisValue + '<br/>'
        params.forEach(p => {
          result += `${p.seriesName}: ${p.value != null ? p.value : '无数据'}<br/>`
        })
        if (data.height_change != null) {
          result += `<br/>株高变化: ${data.height_change >= 0 ? '+' : ''}${data.height_change.toFixed(1)}cm`
        }
        if (data.leaf_change != null) {
          result += `<br/>叶片数变化: ${data.leaf_change >= 0 ? '+' : ''}${data.leaf_change.toFixed(0)}片`
        }
        return result
      }
    },
    legend: {
      data: series.map(s => s.name),
      top: 40
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 80,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: { fontSize: 14, fontWeight: 'bold' }
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { type: 'dashed' } }
    },
    series: series
  }

  moveGrowthChartInstance.setOption(option)
}

watch(selectedMoveFlower, () => {
  if (selectedMoveFlower.value && activeTab.value === 'analysis') {
    nextTick(() => {
      renderMoveGrowthChart()
    })
  }
})

const editLocation = (location) => {
  editingLocation.value = location
  form.name = location.name
  form.type = location.type
  form.light_condition = location.light_condition
  form.window_direction = location.window_direction
  form.description = location.description || ''
  showAddModal.value = true
}

const resetForm = () => {
  editingLocation.value = null
  form.name = ''
  form.type = 'other'
  form.light_condition = 'partial_sun'
  form.window_direction = 'none'
  form.description = ''
}

const closeModal = () => {
  showAddModal.value = false
  resetForm()
}

const handleSubmit = async () => {
  if (!form.name) {
    alert('请输入位置名称')
    return
  }

  submitting.value = true
  try {
    const data = {
      name: form.name,
      type: form.type,
      light_condition: form.light_condition,
      window_direction: form.window_direction,
      description: form.description
    }

    if (editingLocation.value) {
      await locationApi.update(editingLocation.value.id, data)
    } else {
      await locationApi.create(data)
    }

    closeModal()
    fetchLocations()
    if (activeTab.value === 'analysis') {
      fetchAnalysis()
    }
  } catch (error) {
    console.error('保存失败:', error)
    alert(error.response?.data?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

const confirmDelete = (location) => {
  if (location.flower_count > 0) {
    alert(`该位置下还有 ${location.flower_count} 盆花卉，请先移动这些花卉`)
    return
  }
  if (confirm('确定要删除这个位置吗？')) {
    deleteLocation(location.id)
  }
}

const deleteLocation = async (id) => {
  try {
    await locationApi.delete(id)
    fetchLocations()
  } catch (error) {
    console.error('删除失败:', error)
    alert(error.response?.data?.message || '删除失败')
  }
}

const viewLocationDetail = async (location) => {
  selectedLocation.value = location
  try {
    const response = await locationApi.getById(location.id)
    locationDetail.value = response.data
    showDetailModal.value = true
  } catch (error) {
    console.error('获取位置详情失败:', error)
    alert('获取详情失败')
  }
}

const closeDetailModal = () => {
  showDetailModal.value = false
  locationDetail.value = null
  selectedLocation.value = null
}

const startMoveFromLocation = () => {
  closeDetailModal()
  showMoveModal.value = true
}

const closeMoveModal = () => {
  showMoveModal.value = false
  moveForm.flower_id = ''
  moveForm.to_location_id = ''
  moveForm.reason = ''
  moveForm.notes = ''
}

const handleMoveFlower = async () => {
  if (!moveForm.flower_id || !moveForm.to_location_id) {
    alert('请选择花卉和目标位置')
    return
  }

  submittingMove.value = true
  try {
    await locationApi.moveFlower({
      flower_id: moveForm.flower_id,
      to_location_id: moveForm.to_location_id,
      reason: moveForm.reason,
      notes: moveForm.notes
    })

    closeMoveModal()
    fetchLocations()
    fetchFlowers()
    fetchMoveHistory()
    if (activeTab.value === 'analysis') {
      fetchAnalysis()
    }
  } catch (error) {
    console.error('移动花卉失败:', error)
    alert(error.response?.data?.message || '移动失败')
  } finally {
    submittingMove.value = false
  }
}

onMounted(() => {
  fetchLocations()
  fetchFlowers()
})

watch(activeTab, (newTab) => {
  if (newTab === 'list') {
    fetchLocations()
  } else if (newTab === 'analysis') {
    fetchAnalysis()
  } else if (newTab === 'history') {
    fetchMoveHistory()
  }
})
</script>

<style scoped>
.locations-page {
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

.empty-state.small {
  padding: 30px 20px;
}

.empty-state-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state-text {
  color: var(--text-secondary);
  font-size: 16px;
}

.locations-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.location-card {
  padding: 20px;
}

.location-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.location-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.location-icon {
  font-size: 28px;
}

.location-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.location-actions {
  display: flex;
  gap: 8px;
}

.location-info {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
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

.location-stats {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stat-icon {
  font-size: 18px;
}

.stat-text {
  font-size: 14px;
  color: var(--text-primary);
}

.text-secondary {
  color: var(--text-secondary);
  font-size: 13px;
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

.btn-text {
  background: transparent;
  color: var(--primary-color);
  padding: 4px 8px;
}

.btn-text:hover {
  background: var(--primary-light);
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

.analysis-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.summary-card,
.chart-card,
.detail-card {
  padding: 20px;
}

.summary-title,
.chart-title,
.detail-title {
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

.chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.chart-container {
  width: 100%;
  height: 300px;
}

.chart-container.small {
  height: 250px;
}

.locations-compare {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
}

.location-detail {
  padding: 16px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.detail-icon {
  font-size: 24px;
}

.detail-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.detail-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px dashed var(--border-color);
}

.detail-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.detail-value {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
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

.history-flower {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.history-time {
  font-size: 13px;
  color: var(--text-secondary);
}

.history-path {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.location-badge {
  padding: 6px 12px;
  background: #E3F2FD;
  color: #1565C0;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
}

.location-badge.to {
  background: #E8F5E9;
  color: #2E7D32;
}

.arrow {
  font-size: 18px;
  color: var(--text-secondary);
}

.history-env {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  font-size: 13px;
  color: var(--text-secondary);
}

.history-notes {
  padding: 12px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.note-item {
  display: flex;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.note-label {
  font-weight: 500;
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

.modal-overlay.large .modal {
  max-width: 700px;
}

.modal {
  width: 100%;
  max-width: 500px;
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

.detail-modal-body {
  max-height: 500px;
  overflow-y: auto;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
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

textarea.form-input {
  resize: vertical;
  min-height: 80px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

.move-growth-select {
  margin-bottom: 16px;
}

.move-growth-select .form-input {
  max-width: 400px;
}

.flowers-in-location {
  margin-bottom: 20px;
}

.flowers-in-location h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.flowers-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.flower-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.flower-photo {
  width: 50px;
  height: 50px;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg-secondary);
  flex-shrink: 0;
}

.flower-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.flower-info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.flower-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.flower-variety {
  font-size: 12px;
  color: var(--text-secondary);
}

.flower-status {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.flower-status.growing { background: #E3F2FD; color: #1565C0; }
.flower-status.flowering { background: #FCE4EC; color: #C2185B; }
.flower-status.dormant { background: #ECEFF1; color: #37474F; }
.flower-status.sick { background: #FFEBEE; color: #C62828; }
.flower-status.healthy { background: #E8F5E9; color: #2E7D32; }

.quick-action {
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}
</style>
