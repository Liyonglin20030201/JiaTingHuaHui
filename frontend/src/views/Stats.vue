<template>
  <div class="stats-page">
    <div class="page-header">
      <h1 class="page-title">统计分析</h1>
      <p class="page-subtitle">查看养护数据统计分析</p>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else class="stats-content">
      <div class="overview-stats">
        <div class="stat-card card" v-for="stat in overviewList" :key="stat.label">
          <div class="stat-icon">{{ stat.icon }}</div>
          <div class="stat-info">
            <div class="stat-value">{{ stat.value }}</div>
            <div class="stat-label">{{ stat.label }}</div>
          </div>
        </div>
      </div>

      <div class="chart-card card full-width">
        <div class="card-header">
          <h3 class="card-title">月度任务完成率</h3>
          <select v-model="selectedYear" class="form-input" style="width: 100px">
            <option :value="year" v-for="year in availableYears" :key="year">{{ year }}年</option>
          </select>
        </div>
        <div ref="completionChartRef" class="chart-container bar-chart"></div>
      </div>

      <div class="charts-grid">
        <div class="chart-card card">
          <div class="card-header">
            <h3 class="card-title">任务类型分布</h3>
          </div>
          <div ref="distributionChartRef" class="chart-container"></div>
        </div>

        <div class="chart-card card">
          <div class="card-header">
            <h3 class="card-title">花卉状态分布</h3>
          </div>
          <div ref="flowerStatusChartRef" class="chart-container"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import * as echarts from 'echarts'
import { statsApi } from '@/utils/api'

const loading = ref(true)
const overviewStats = ref(null)
const monthlyData = ref([])
const distributionData = ref([])
const flowerStatusData = ref([])
const selectedYear = ref(new Date().getFullYear())
const completionChartRef = ref(null)
const distributionChartRef = ref(null)
const flowerStatusChartRef = ref(null)

let completionChart = null
let distributionChart = null
let flowerStatusChart = null

const availableYears = computed(() => {
  const currentYear = new Date().getFullYear()
  return [currentYear, currentYear - 1, currentYear - 2]
})

const overviewList = computed(() => {
  if (!overviewStats.value) {
    return [
      { icon: '🌺', value: 0, label: '花卉总数' },
      { icon: '📋', value: 0, label: '总任务数' },
      { icon: '✅', value: 0, label: '已完成' },
      { icon: '⏰', value: 0, label: '待处理' }
    ]
  }
  return [
    { icon: '🌺', value: overviewStats.value.total_flowers, label: '花卉总数' },
    { icon: '📋', value: overviewStats.value.total_tasks, label: '总任务数' },
    { icon: '✅', value: overviewStats.value.completed_tasks, label: '已完成' },
    { icon: '⏰', value: overviewStats.value.pending_tasks, label: '待处理' }
  ]
})

const initCharts = () => {
  if (completionChartRef.value) {
    completionChart = echarts.init(completionChartRef.value)
    const option = {
      tooltip: {
        trigger: 'axis'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
      },
      yAxis: {
        type: 'value',
        name: '完成率(%)',
        max: 100,
        axisLabel: {
          formatter: '{value}%'
        }
      },
      series: [{
        type: 'bar',
        data: [],
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#4CAF50' },
            { offset: 1, color: '#8BC34A' }
          ]),
          borderRadius: [4, 4, 0, 0]
        },
        label: {
          show: true,
          position: 'top',
          formatter: '{c}%'
        }
      }]
    }
    completionChart.setOption(option)
  }

  if (distributionChartRef.value) {
    distributionChart = echarts.init(distributionChartRef.value)
    const option = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        right: '5%',
        top: 'center'
      },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: []
      }],
      color: ['#2196F3', '#FF9800', '#9C27B0', '#4CAF50']
    }
    distributionChart.setOption(option)
  }

  if (flowerStatusChartRef.value) {
    flowerStatusChart = echarts.init(flowerStatusChartRef.value)
    const option = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        right: '5%',
        top: 'center'
      },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: []
      }],
      color: ['#4CAF50', '#E91E63', '#9E9E9E', '#FF5722', '#FFC107']
    }
    flowerStatusChart.setOption(option)
  }

  const handleResize = () => {
    completionChart?.resize()
    distributionChart?.resize()
    flowerStatusChart?.resize()
  }
  window.addEventListener('resize', handleResize)
}

const updateCompletionChart = () => {
  if (!completionChart || monthlyData.value.length === 0) return
  
  const completionRates = monthlyData.value.map(d => d.completion_rate)
  completionChart.setOption({
    series: [{
      data: completionRates
    }]
  })
}

const updateDistributionChart = () => {
  if (!distributionChart || distributionData.value.length === 0) return
  
  const pieData = distributionData.value.map(d => ({
    name: d.name,
    value: d.count
  }))
  distributionChart.setOption({
    series: [{
      data: pieData
    }]
  })
}

const updateFlowerStatusChart = () => {
  if (!flowerStatusChart || flowerStatusData.value.length === 0) return
  
  const pieData = flowerStatusData.value.map(d => ({
    name: d.name,
    value: d.count
  }))
  flowerStatusChart.setOption({
    series: [{
      data: pieData
    }]
  })
}

const fetchStats = async () => {
  loading.value = true
  try {
    const [overviewRes, monthlyRes, distributionRes, flowerStatusRes] = await Promise.all([
      statsApi.getOverview(),
      statsApi.getMonthlyCompletion({ year: selectedYear.value }),
      statsApi.getTaskTypeDistribution(),
      statsApi.getFlowerStatusDistribution()
    ])
    
    overviewStats.value = overviewRes.data
    monthlyData.value = monthlyRes.data
    distributionData.value = distributionRes.data
    flowerStatusData.value = flowerStatusRes.data
    
    await nextTick()
    updateCompletionChart()
    updateDistributionChart()
    updateFlowerStatusChart()
  } catch (error) {
    console.error('获取统计数据失败:', error)
  } finally {
    loading.value = false
  }
}

watch(selectedYear, () => {
  fetchStats()
})

onMounted(() => {
  nextTick(() => {
    initCharts()
    fetchStats()
  })
})

onUnmounted(() => {
  completionChart?.dispose()
  distributionChart?.dispose()
  flowerStatusChart?.dispose()
})
</script>

<style scoped>
.stats-page {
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

.overview-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  padding: 20px;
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

.full-width {
  grid-column: 1 / -1;
}

.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

@media (max-width: 1024px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}

.chart-card {
  padding: 20px;
}

.chart-container {
  width: 100%;
  height: 350px;
  margin-top: 20px;
}

.bar-chart {
  height: 300px;
}
</style>
