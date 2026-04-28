<template>
  <div class="export-page">
    <div class="page-header">
      <h1 class="page-title">数据导出</h1>
      <p class="page-subtitle">导出您的花卉数据和养护记录</p>
    </div>

    <div class="export-cards">
      <div class="export-card card">
        <div class="export-icon">🌺</div>
        <h3 class="export-title">花卉清单</h3>
        <p class="export-desc">导出所有花卉的详细信息，包括名称、品种、生长习性等。</p>
        <button class="btn btn-primary" @click="exportFlowers" :disabled="exporting.flowers">
          {{ exporting.flowers ? '导出中...' : '导出 Excel' }}
        </button>
      </div>

      <div class="export-card card">
        <div class="export-icon">📋</div>
        <h3 class="export-title">养护记录</h3>
        <p class="export-desc">导出养护任务记录，可以选择时间范围进行筛选。</p>
        <div class="export-filters">
          <div class="form-group">
            <label class="form-label">开始日期</label>
            <input type="date" v-model="filters.start_date" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label">结束日期</label>
            <input type="date" v-model="filters.end_date" class="form-input" />
          </div>
        </div>
        <button class="btn btn-primary" @click="exportTasks" :disabled="exporting.tasks">
          {{ exporting.tasks ? '导出中...' : '导出 Excel' }}
        </button>
      </div>
    </div>

    <div class="help-card card">
      <h3 class="help-title">📖 导出说明</h3>
      <div class="help-content">
        <p><strong>花卉清单</strong>：包含您所有花卉的详细信息，包括：</p>
        <ul>
          <li>花卉名称和品种</li>
          <li>生长习性和摆放位置</li>
          <li>购买日期和备注信息</li>
        </ul>
        <p><strong>养护记录</strong>：包含所有养护任务的执行记录，包括：</p>
        <ul>
          <li>任务类型和描述</li>
          <li>计划日期和实际完成时间</li>
          <li>执行备注信息</li>
        </ul>
        <p class="help-note">提示：所有数据将以 Excel 格式导出，可使用 Microsoft Excel、WPS 或其他表格软件打开。</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { exportApi } from '@/utils/api'

const exporting = ref({
  flowers: false,
  tasks: false
})

const filters = ref({
  start_date: '',
  end_date: ''
})

const downloadFile = (blob, filename) => {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

const exportFlowers = async () => {
  exporting.value.flowers = true
  try {
    const response = await exportApi.exportFlowers()
    downloadFile(response.data, `花卉清单_${new Date().toISOString().split('T')[0]}.xlsx`)
  } catch (error) {
    console.error('导出失败:', error)
    alert('导出失败，请重试')
  } finally {
    exporting.value.flowers = false
  }
}

const exportTasks = async () => {
  exporting.value.tasks = true
  try {
    const params = {}
    if (filters.value.start_date) {
      params.start_date = filters.value.start_date
    }
    if (filters.value.end_date) {
      params.end_date = filters.value.end_date
    }
    
    const response = await exportApi.exportTasks(params)
    downloadFile(response.data, `养护记录_${new Date().toISOString().split('T')[0]}.xlsx`)
  } catch (error) {
    console.error('导出失败:', error)
    alert('导出失败，请重试')
  } finally {
    exporting.value.tasks = false
  }
}
</script>

<style scoped>
.export-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 32px;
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

.export-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.export-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
}

.export-icon {
  font-size: 48px;
  text-align: center;
  margin-bottom: 16px;
}

.export-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  text-align: center;
  margin-bottom: 8px;
}

.export-desc {
  font-size: 14px;
  color: var(--text-secondary);
  text-align: center;
  margin-bottom: 20px;
  line-height: 1.6;
}

.export-filters {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.export-filters .form-group {
  flex: 1;
}

.export-filters .form-label {
  font-size: 12px;
  margin-bottom: 4px;
}

.export-card .btn {
  width: 100%;
  margin-top: auto;
}

.help-card {
  padding: 24px;
}

.help-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
}

.help-content {
  color: var(--text-secondary);
  line-height: 1.8;
}

.help-content p {
  margin-bottom: 8px;
}

.help-content ul {
  margin-left: 24px;
  margin-bottom: 16px;
}

.help-content li {
  margin-bottom: 4px;
}

.help-note {
  margin-top: 16px;
  padding: 12px;
  background: var(--primary-light);
  border-radius: var(--radius);
  color: var(--primary-dark);
  font-size: 13px;
}
</style>
