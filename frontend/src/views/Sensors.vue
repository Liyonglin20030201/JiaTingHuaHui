<template>
  <div class="sensors-page">
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">环境监测</h1>
        <p class="page-subtitle">查看温湿度实时数据和历史趋势</p>
      </div>
      <button class="btn btn-secondary btn-sm" @click="generateMockData">
        生成模拟数据
      </button>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else class="sensors-content">
      <div class="current-data">
        <div class="sensor-card card" :class="{ 'no-data': !latestData }">
          <div class="sensor-icon">🌡️</div>
          <div class="sensor-value" v-if="latestData">
            {{ latestData.temperature }}<span class="unit">°C</span>
          </div>
          <div class="sensor-value no-data" v-else>
            --
          </div>
          <div class="sensor-label">温度</div>
        </div>

        <div class="sensor-card card" :class="{ 'no-data': !latestData }">
          <div class="sensor-icon">💧</div>
          <div class="sensor-value" v-if="latestData">
            {{ latestData.humidity }}<span class="unit">%</span>
          </div>
          <div class="sensor-value no-data" v-else>
            --
          </div>
          <div class="sensor-label">湿度</div>
        </div>
      </div>

      <div v-if="latestData" class="update-time">
        最后更新: {{ formatDateTime(latestData.recorded_at) }}
      </div>

      <div class="chart-card card">
        <div class="card-header">
          <h3 class="card-title">历史趋势</h3>
          <div class="chart-controls">
            <select v-model="chartDays" class="form-input" style="width: 100px">
              <option :value="1">近1天</option>
              <option :value="7">近7天</option>
              <option :value="14">近14天</option>
              <option :value="30">近30天</option>
            </select>
          </div>
        </div>
        <div ref="chartRef" class="chart-container"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { sensorApi } from '@/utils/api'

const loading = ref(true)
const latestData = ref(null)
const historyData = ref([])
const chartDays = ref(7)
const chartRef = ref(null)
let chartInstance = null

const formatDateTime = (dateTime) => {
  const d = new Date(dateTime)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const generateMockData = async () => {
  try {
    await sensorApi.generateMock({ days: chartDays.value })
    fetchData()
  } catch (error) {
    console.error('生成模拟数据失败:', error)
  }
}

const initChart = () => {
  if (!chartRef.value) return
  
  chartInstance = echarts.init(chartRef.value)
  
  const option = {
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['温度', '湿度'],
      top: 10
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: 60,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: []
    },
    yAxis: [
      {
        type: 'value',
        name: '温度(°C)',
        position: 'left',
        axisLabel: {
          formatter: '{value}°C'
        }
      },
      {
        type: 'value',
        name: '湿度(%)',
        position: 'right',
        axisLabel: {
          formatter: '{value}%'
        }
      }
    ],
    series: [
      {
        name: '温度',
        type: 'line',
        smooth: true,
        yAxisIndex: 0,
        data: [],
        itemStyle: {
          color: '#FF6B6B'
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255, 107, 107, 0.3)' },
            { offset: 1, color: 'rgba(255, 107, 107, 0.05)' }
          ])
        }
      },
      {
        name: '湿度',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: [],
        itemStyle: {
          color: '#4ECDC4'
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(78, 205, 196, 0.3)' },
            { offset: 1, color: 'rgba(78, 205, 196, 0.05)' }
          ])
        }
      }
    ]
  }
  
  chartInstance.setOption(option)
  
  const handleResize = () => {
    chartInstance?.resize()
  }
  
  window.addEventListener('resize', handleResize)
}

const updateChart = () => {
  if (!chartInstance || historyData.value.length === 0) return
  
  const times = historyData.value.map(d => {
    const dt = new Date(d.recorded_at)
    return `${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
  })
  
  const temperatures = historyData.value.map(d => d.temperature)
  const humidities = historyData.value.map(d => d.humidity)
  
  chartInstance.setOption({
    xAxis: {
      data: times
    },
    series: [
      { data: temperatures },
      { data: humidities }
    ]
  })
}

const fetchData = async () => {
  loading.value = true
  try {
    const [latestRes, historyRes] = await Promise.all([
      sensorApi.getLatest(),
      sensorApi.getHistory({ limit: chartDays.value * 24 })
    ])
    
    latestData.value = latestRes.data
    historyData.value = historyRes.data
    
    await nextTick()
    updateChart()
  } catch (error) {
    console.error('获取传感器数据失败:', error)
  } finally {
    loading.value = false
  }
}

watch(chartDays, () => {
  fetchData()
})

onMounted(() => {
  nextTick(() => {
    initChart()
    fetchData()
  })
})

onUnmounted(() => {
  chartInstance?.dispose()
})
</script>

<style scoped>
.sensors-page {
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

.current-data {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}

.sensor-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32px;
}

.sensor-card.no-data {
  opacity: 0.6;
}

.sensor-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.sensor-value {
  font-size: 48px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1;
  margin-bottom: 8px;
}

.sensor-value.no-data {
  color: var(--text-light);
}

.sensor-value .unit {
  font-size: 24px;
  margin-left: 4px;
}

.sensor-label {
  font-size: 16px;
  color: var(--text-secondary);
}

.update-time {
  text-align: center;
  font-size: 14px;
  color: var(--text-light);
  margin-bottom: 20px;
}

.chart-card {
  padding: 20px;
}

.chart-controls {
  display: flex;
  gap: 12px;
}

.chart-container {
  width: 100%;
  height: 400px;
  margin-top: 20px;
}
</style>
