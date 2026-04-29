<template>
  <div class="flowers-page">
    <div class="page-header flex-between">
      <div>
        <h1 class="page-title">花卉档案</h1>
        <p class="page-subtitle">管理您的所有花卉信息</p>
      </div>
      <button class="btn btn-primary" @click="showAddModal = true">
        + 添加花卉
      </button>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
    </div>

    <div v-else-if="flowers.length === 0" class="empty-state">
      <div class="empty-state-icon">🌱</div>
      <div class="empty-state-text">暂无花卉数据，点击上方按钮添加</div>
    </div>

    <div v-else class="flowers-grid">
      <div v-for="flower in flowers" :key="flower.id" class="flower-card">
        <div class="flower-photo" @click="goToDetail(flower.id)">
          <img v-if="flower.photo" :src="getPhotoUrl(flower.photo)" :alt="flower.name" />
          <span v-else class="flower-placeholder">🌺</span>
        </div>
        <div class="flower-info" @click="goToDetail(flower.id)">
          <h3 class="flower-name">{{ flower.name }}</h3>
          <p class="flower-variety" v-if="flower.variety">{{ flower.variety }}</p>
          <p class="flower-location" v-if="flower.location">
            📍 {{ flower.location }}
          </p>
          <p class="flower-date" v-if="flower.purchase_date">
            购买日期: {{ flower.purchase_date }}
          </p>
        </div>
        <div class="flower-actions">
          <button class="btn btn-secondary btn-sm" @click="editFlower(flower)">编辑</button>
          <button class="btn btn-danger btn-sm" @click="confirmDelete(flower)">删除</button>
        </div>
      </div>
    </div>

    <div v-if="showAddModal || showEditModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ showEditModal ? '编辑花卉' : '添加花卉' }}</h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="form-group">
            <label class="form-label">花卉名称 *</label>
            <input type="text" v-model="form.name" class="form-input" placeholder="请输入花卉名称" required />
          </div>
          <div class="form-group">
            <label class="form-label">品种</label>
            <input type="text" v-model="form.variety" class="form-input" placeholder="请输入品种" />
          </div>
          <div class="form-group">
            <label class="form-label">照片</label>
            <input type="file" ref="fileInput" @change="handleFileChange" accept="image/*" class="form-input" />
            <div v-if="previewPhoto" class="photo-preview">
              <img :src="previewPhoto" alt="预览" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">生长习性</label>
            <textarea v-model="form.growth_habit" class="form-input" rows="3" placeholder="描述生长习性"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">购买日期</label>
            <input type="date" v-model="form.purchase_date" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label">选择花盆 *</label>
            <select v-model="form.pot_id" class="form-input" required>
              <option value="">请选择花盆</option>
              <option v-for="pot in getAvailablePots" :key="pot.id" :value="pot.id">
                {{ pot.name || `${pot.material} ${pot.size}cm` }} ({{ pot.material }}, {{ pot.size }}cm)
              </option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">摆放位置</label>
            <select v-model="form.location_id" class="form-input">
              <option value="">请选择位置</option>
              <option v-for="loc in locations" :key="loc.id" :value="loc.id">
                {{ loc.name }} ({{ loc.type }})
              </option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea v-model="form.notes" class="form-input" rows="2" placeholder="其他备注信息"></textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              {{ submitting ? '保存中...' : '保存' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="showDeleteConfirm = false">
      <div class="modal small-modal">
        <div class="modal-header">
          <h3>确认删除</h3>
          <button class="modal-close" @click="showDeleteConfirm = false">&times;</button>
        </div>
        <div class="modal-body text-center">
          <p>确定要删除花卉 <strong>"{{ deletingFlower?.name }}"</strong> 吗？</p>
          <p class="text-light">此操作不可撤销</p>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="showDeleteConfirm = false">取消</button>
          <button class="btn btn-danger" @click="deleteFlower" :disabled="deleting">
            {{ deleting ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { flowerApi, potApi, locationApi } from '@/utils/api'

const router = useRouter()

const loading = ref(true)
const submitting = ref(false)
const deleting = ref(false)
const flowers = ref([])
const pots = ref([])
const locations = ref([])
const showAddModal = ref(false)
const showEditModal = ref(false)
const showDeleteConfirm = ref(false)
const deletingFlower = ref(null)
const previewPhoto = ref('')
const fileInput = ref(null)

const defaultForm = {
  name: '',
  variety: '',
  growth_habit: '',
  purchase_date: '',
  location: '',
  location_id: '',
  pot_id: '',
  notes: ''
}

const form = ref({ ...defaultForm })
const editingId = ref(null)
const selectedFile = ref(null)

const getPhotoUrl = (photo) => {
  if (!photo) return ''
  if (photo.startsWith('http')) return photo
  return `http://localhost:3000${photo}`
}

const goToDetail = (id) => {
  router.push(`/flowers/${id}`)
}

const editFlower = (flower) => {
  editingId.value = flower.id
  form.value = {
    name: flower.name,
    variety: flower.variety || '',
    growth_habit: flower.growth_habit || '',
    purchase_date: flower.purchase_date || '',
    location: flower.location || '',
    location_id: flower.location_id || '',
    pot_id: flower.pot_id || '',
    notes: flower.notes || ''
  }
  previewPhoto.value = flower.photo ? getPhotoUrl(flower.photo) : ''
  showEditModal.value = true
}

const fetchPots = async () => {
  try {
    const response = await potApi.getAll()
    pots.value = response.data
  } catch (error) {
    console.error('获取花盆列表失败:', error)
  }
}

const fetchLocations = async () => {
  try {
    const response = await locationApi.getAll()
    locations.value = response.data
  } catch (error) {
    console.error('获取位置列表失败:', error)
  }
}

const getAvailablePots = computed(() => {
  return pots.value.filter(pot => {
    if (showEditModal.value && form.value.pot_id) {
      return !pot.is_used || pot.id === parseInt(form.value.pot_id)
    }
    return !pot.is_used
  })
})

const confirmDelete = (flower) => {
  deletingFlower.value = flower
  showDeleteConfirm.value = true
}

const closeModal = () => {
  showAddModal.value = false
  showEditModal.value = false
  editingId.value = null
  form.value = { ...defaultForm }
  previewPhoto.value = ''
  selectedFile.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const handleFileChange = (e) => {
  const file = e.target.files[0]
  if (file) {
    selectedFile.value = file
    const reader = new FileReader()
    reader.onload = (e) => {
      previewPhoto.value = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const handleSubmit = async () => {
  submitting.value = true
  
  const formData = new FormData()
  Object.keys(form.value).forEach(key => {
    if (form.value[key]) {
      formData.append(key, form.value[key])
    }
  })
  if (selectedFile.value) {
    formData.append('photo', selectedFile.value)
  }

  try {
    if (showEditModal.value) {
      await flowerApi.update(editingId.value, formData)
    } else {
      await flowerApi.create(formData)
    }
    closeModal()
    fetchFlowers()
  } catch (error) {
    console.error('保存失败:', error)
    alert('保存失败，请重试')
  } finally {
    submitting.value = false
  }
}

const deleteFlower = async () => {
  deleting.value = true
  try {
    await flowerApi.delete(deletingFlower.value.id)
    showDeleteConfirm.value = false
    fetchFlowers()
  } catch (error) {
    console.error('删除失败:', error)
    alert('删除失败，请重试')
  } finally {
    deleting.value = false
  }
}

const fetchFlowers = async () => {
  loading.value = true
  try {
    const response = await flowerApi.getAll()
    flowers.value = response.data
  } catch (error) {
    console.error('获取花卉列表失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchFlowers()
  fetchPots()
  fetchLocations()
})
</script>

<style scoped>
.flowers-page {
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

.flowers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.flower-card {
  background: var(--bg-white);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--shadow);
}

.flower-photo {
  height: 180px;
  background: var(--bg-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.flower-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.flower-placeholder {
  font-size: 64px;
}

.flower-info {
  padding: 16px;
  cursor: pointer;
}

.flower-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.flower-variety,
.flower-location,
.flower-date {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.flower-actions {
  padding: 12px 16px;
  border-top: 1px solid var(--border-color);
  display: flex;
  gap: 8px;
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
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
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

.photo-preview {
  margin-top: 12px;
  width: 100px;
  height: 100px;
  border-radius: var(--radius);
  overflow: hidden;
}

.photo-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.text-light {
  color: var(--text-light);
  margin-top: 8px;
}
</style>
