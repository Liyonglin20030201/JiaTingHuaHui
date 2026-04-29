<template>
  <div class="pots-page">
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">花盆管理</h1>
        <p class="page-subtitle">管理您的花盆，跟踪使用情况</p>
      </div>
      <button class="btn btn-primary" @click="showAddModal = true">
        ➕ 添加花盆
      </button>
    </div>

    <div class="tabs">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'all' }"
        @click="activeTab = 'all'"
      >
        全部 ({{ pots.length }})
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'available' }"
        @click="activeTab = 'available'"
      >
        可用 ({{ availableCount }})
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'used' }"
        @click="activeTab = 'used'"
      >
        已使用 ({{ usedCount }})
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'stats' }"
        @click="activeTab = 'stats'"
      >
        统计分析
      </button>
    </div>

    <div v-if="activeTab === 'stats'" class="tab-content">
      <div v-if="loadingStats" class="loading">
        <div class="spinner"></div>
      </div>
      <div v-else class="stats-content">
        <div class="summary-cards">
          <div class="summary-card card">
            <div class="summary-value">{{ potStats.total || 0 }}</div>
            <div class="summary-label">花盆总数</div>
          </div>
          <div class="summary-card card">
            <div class="summary-value status-badge in-use">{{ potStats.in_use || 0 }}</div>
            <div class="summary-label">使用中</div>
          </div>
          <div class="summary-card card">
            <div class="summary-value status-badge available">{{ potStats.available || 0 }}</div>
            <div class="summary-label">可用</div>
          </div>
        </div>

        <div class="charts-row">
          <div class="chart-card card">
            <h3 class="chart-title">材质分布</h3>
            <div ref="materialChart" class="chart-container"></div>
          </div>
          <div class="chart-card card">
            <h3 class="chart-title">尺寸分布</h3>
            <div ref="sizeChart" class="chart-container"></div>
          </div>
        </div>

        <div v-if="potStats.drainage_stats?.length > 0" class="chart-card card">
          <h3 class="chart-title">排水孔情况</h3>
          <div class="drainage-stats">
            <div 
              v-for="item in potStats.drainage_stats" 
              :key="item.has_drainage"
              class="drainage-item"
            >
              <span class="drainage-icon">{{ item.has_drainage ? '✅' : '❌' }}</span>
              <span class="drainage-label">{{ item.has_drainage ? '有排水孔' : '无排水孔' }}</span>
              <span class="drainage-count">{{ item.count }} 个</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="tab-content">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
      </div>

      <div v-else-if="filteredPots.length === 0" class="empty-state">
        <div class="empty-state-icon">🪴</div>
        <div class="empty-state-text">暂无花盆信息，点击上方按钮添加</div>
      </div>

      <div v-else class="pots-grid">
        <div 
          v-for="pot in filteredPots" 
          :key="pot.id" 
          class="pot-card card"
          :class="{ 'in-use': pot.is_used }"
        >
          <div class="pot-header">
            <div class="pot-title">
              <span class="pot-icon">{{ getMaterialIcon(pot.material) }}</span>
              <span class="pot-name">{{ pot.name || `${pot.material_name}花盆` }}</span>
            </div>
            <div class="pot-status">
              <span class="status-badge" :class="pot.is_used ? 'in-use' : 'available'">
                {{ pot.is_used ? '使用中' : '可用' }}
              </span>
            </div>
          </div>

          <div class="pot-info">
            <div class="info-row">
              <span class="info-label">材质</span>
              <span class="info-value">{{ pot.material_name }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">尺寸</span>
              <span class="info-value">{{ pot.size_type_name }}</span>
            </div>
            <div class="info-row" v-if="pot.diameter">
              <span class="info-label">口径</span>
              <span class="info-value">{{ pot.diameter }}cm</span>
            </div>
            <div class="info-row" v-if="pot.height">
              <span class="info-label">高度</span>
              <span class="info-value">{{ pot.height }}cm</span>
            </div>
            <div class="info-row" v-if="pot.color">
              <span class="info-label">颜色</span>
              <span class="info-value">{{ pot.color }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">排水孔</span>
              <span class="info-value">{{ pot.has_drainage ? '✅ 有' : '❌ 无' }}</span>
            </div>
          </div>

          <div class="pot-current" v-if="pot.is_used && pot.current_flower">
            <div class="current-label">当前花卉</div>
            <div class="current-flower">{{ pot.current_flower }}</div>
          </div>

          <div class="pot-actions">
            <button class="btn btn-sm btn-secondary" @click="editPot(pot)">编辑</button>
            <button class="btn btn-sm btn-danger" @click="confirmDelete(pot)">删除</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showAddModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editingPot ? '编辑花盆' : '添加花盆' }}</h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="form-group">
            <label class="form-label">花盆名称/编号</label>
            <input v-model="form.name" type="text" class="form-input" placeholder="如：陶盆1号、红色花盆" />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">材质</label>
              <select v-model="form.material" class="form-input">
                <option value="ceramic">陶瓷</option>
                <option value="plastic">塑料</option>
                <option value="clay">红陶</option>
                <option value="wood">木质</option>
                <option value="metal">金属</option>
                <option value="glass">玻璃</option>
                <option value="other">其他</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">尺寸</label>
              <select v-model="form.size_type" class="form-input">
                <option value="small">小号</option>
                <option value="medium">中号</option>
                <option value="large">大号</option>
                <option value="extra_large">特大号</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">口径 (cm)</label>
              <input v-model.number="form.diameter" type="number" step="0.1" class="form-input" placeholder="如：15" />
            </div>
            <div class="form-group">
              <label class="form-label">高度 (cm)</label>
              <input v-model.number="form.height" type="number" step="0.1" class="form-input" placeholder="如：12" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">颜色</label>
              <input v-model="form.color" type="text" class="form-input" placeholder="如：白色、棕色" />
            </div>
            <div class="form-group">
              <label class="form-label">排水孔</label>
              <select v-model="form.has_drainage" class="form-input">
                <option :value="true">有排水孔</option>
                <option :value="false">无排水孔</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea v-model="form.description" class="form-input" rows="2" placeholder="备注信息"></textarea>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '提交中...' : (editingPot ? '保存' : '添加') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { potApi } from '@/utils/api'
import * as echarts from 'echarts'

const activeTab = ref('all')
const loading = ref(false)
const loadingStats = ref(false)
const pots = ref([])
const potStats = ref({})
const showAddModal = ref(false)
const editingPot = ref(null)
const submitting = ref(false)

const materialChart = ref(null)
const sizeChart = ref(null)

let materialChartInstance = null
let sizeChartInstance = null

const form = reactive({
  name: '',
  material: 'ceramic',
  size_type: 'medium',
  diameter: '',
  height: '',
  color: '',
  has_drainage: true,
  description: ''
})

const availableCount = computed(() => pots.value.filter(p => !p.is_used).length)
const usedCount = computed(() => pots.value.filter(p => p.is_used).length)

const filteredPots = computed(() => {
  if (activeTab.value === 'available') {
    return pots.value.filter(p => !p.is_used)
  }
  if (activeTab.value === 'used') {
    return pots.value.filter(p => p.is_used)
  }
  return pots.value
})

const getMaterialIcon = (material) => {
  const icons = {
    ceramic: '🏺',
    plastic: '🪣',
    clay: '🫖',
    wood: '🪵',
    metal: '🔩',
    glass: '🫙',
    other: '🪴'
  }
  return icons[material] || '🪴'
}

const fetchPots = async () => {
  loading.value = true
  try {
    const response = await potApi.getAll()
    pots.value = response.data
  } catch (error) {
    console.error('获取花盆列表失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchStats = async () => {
  loadingStats.value = true
  try {
    const response = await potApi.getStats()
    potStats.value = response.data
    
    nextTick(() => {
      renderCharts()
    })
  } catch (error) {
    console.error('获取统计数据失败:', error)
  } finally {
    loadingStats.value = false
  }
}

const renderCharts = () => {
  if (potStats.value.by_material && potStats.value.by_material.length > 0 && materialChart.value) {
    if (materialChartInstance) materialChartInstance.dispose()
    materialChartInstance = echarts.init(materialChart.value)
    
    const option = {
      tooltip: { trigger: 'item' },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        data: potStats.value.by_material.map(m => ({
          name: m.material_name,
          value: m.count
        })),
        label: {
          formatter: '{b}: {c}'
        }
      }],
      color: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#D9D2E9', '#F8B500']
    }
    materialChartInstance.setOption(option)
  }

  if (potStats.value.by_size && potStats.value.by_size.length > 0 && sizeChart.value) {
    if (sizeChartInstance) sizeChartInstance.dispose()
    sizeChartInstance = echarts.init(sizeChart.value)
    
    const option = {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: {
        type: 'category',
        data: potStats.value.by_size.map(s => s.size_type_name)
      },
      yAxis: { type: 'value' },
      series: [{
        type: 'bar',
        data: potStats.value.by_size.map(s => s.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#83bff6' },
            { offset: 1, color: '#188df0' }
          ])
        }
      }]
    }
    sizeChartInstance.setOption(option)
  }
}

const editPot = (pot) => {
  editingPot.value = pot
  form.name = pot.name || ''
  form.material = pot.material
  form.size_type = pot.size_type
  form.diameter = pot.diameter || ''
  form.height = pot.height || ''
  form.color = pot.color || ''
  form.has_drainage = pot.has_drainage
  form.description = pot.description || ''
  showAddModal.value = true
}

const resetForm = () => {
  editingPot.value = null
  form.name = ''
  form.material = 'ceramic'
  form.size_type = 'medium'
  form.diameter = ''
  form.height = ''
  form.color = ''
  form.has_drainage = true
  form.description = ''
}

const closeModal = () => {
  showAddModal.value = false
  resetForm()
}

const handleSubmit = async () => {
  submitting.value = true
  try {
    const data = {
      name: form.name || null,
      material: form.material,
      size_type: form.size_type,
      diameter: form.diameter || null,
      height: form.height || null,
      color: form.color || null,
      has_drainage: form.has_drainage,
      description: form.description || null
    }

    if (editingPot.value) {
      await potApi.update(editingPot.value.id, data)
    } else {
      await potApi.create(data)
    }

    closeModal()
    fetchPots()
    if (activeTab.value === 'stats') {
      fetchStats()
    }
  } catch (error) {
    console.error('保存失败:', error)
    alert(error.response?.data?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

const confirmDelete = (pot) => {
  if (pot.is_used) {
    alert(`该花盆正在被使用，请先移出花卉`)
    return
  }
  if (confirm('确定要删除这个花盆吗？')) {
    deletePot(pot.id)
  }
}

const deletePot = async (id) => {
  try {
    await potApi.delete(id)
    fetchPots()
  } catch (error) {
    console.error('删除失败:', error)
    alert(error.response?.data?.message || '删除失败')
  }
}

onMounted(() => {
  fetchPots()
})

watch(activeTab, (newTab) => {
  if (newTab === 'stats') {
    fetchStats()
  } else {
    fetchPots()
  }
})
</script>

<style scoped>
.pots-page {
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
  flex-wrap: wrap;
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

.empty-state-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-state-text {
  color: var(--text-secondary);
  font-size: 16px;
}

.pots-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.pot-card {
  padding: 20px;
  transition: var(--transition);
}

.pot-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.pot-card.in-use {
  border-left: 4px solid var(--primary-color);
}

.pot-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.pot-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pot-icon {
  font-size: 24px;
}

.pot-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.status-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-badge.available {
  background: #E8F5E9;
  color: #2E7D32;
}

.status-badge.in-use {
  background: #E3F2FD;
  color: #1565C0;
}

.pot-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 16px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  border-bottom: 1px dashed var(--border-color);
}

.info-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.info-value {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.pot-current {
  padding: 12px;
  background: var(--primary-light);
  border-radius: var(--radius);
  margin-bottom: 12px;
}

.current-label {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.current-flower {
  font-size: 14px;
  font-weight: 600;
  color: var(--primary-color);
}

.pot-actions {
  display: flex;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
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

.stats-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.summary-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
}

.summary-card {
  text-align: center;
  padding: 24px;
}

.summary-value {
  font-size: 36px;
  font-weight: 600;
  color: var(--primary-color);
  margin-bottom: 8px;
}

.summary-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.charts-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.chart-card {
  padding: 20px;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.chart-container {
  width: 100%;
  height: 300px;
}

.drainage-stats {
  display: flex;
  gap: 24px;
}

.drainage-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 24px;
  background: var(--bg-primary);
  border-radius: var(--radius);
}

.drainage-icon {
  font-size: 24px;
}

.drainage-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.drainage-count {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-left: auto;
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

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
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
  min-height: 60px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}
</style>
