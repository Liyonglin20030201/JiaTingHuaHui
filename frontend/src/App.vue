<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { statsApi, wateringApi } from '@/utils/api'

const router = useRouter()
let notificationTimer = null
const notifiedTasks = ref(new Set())
const notifiedWatering = ref(new Set())

const getTaskTypeName = (type) => {
  const types = {
    water: '浇水',
    fertilize: '施肥',
    prune: '修剪',
    repot: '换盆'
  }
  return types[type] || type
}

const requestNotificationPermission = () => {
  if (!('Notification' in window)) {
    return false
  }
  if (Notification.permission === 'granted') {
    return true
  }
  if (Notification.permission !== 'denied') {
    Notification.requestPermission()
  }
  return Notification.permission === 'granted'
}

const sendTaskNotification = (task) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return null
  }

  const notification = new Notification('🌸 花卉养护提醒', {
    icon: '/favicon.svg',
    body: `${task.flower_name} - ${getTaskTypeName(task.task_type)}${task.description ? ': ' + task.description : ''}`,
    requireInteraction: true
  })

  notification.onclick = () => {
    notification.close()
    window.focus()
    router.push(`/tasks/${task.id}`)
  }

  return notification
}

const sendWateringNotification = (suggestion) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return null
  }

  const notification = new Notification('💧 智能浇水提醒', {
    icon: '/favicon.svg',
    body: `${suggestion.flower_name} - 建议浇水 (${suggestion.suggested_amount})${suggestion.reason ? ': ' + suggestion.reason : ''}`,
    requireInteraction: true
  })

  notification.onclick = () => {
    notification.close()
    window.focus()
    router.push('/watering')
  }

  return notification
}

const checkTasks = async () => {
  const token = localStorage.getItem('token')
  if (!token) {
    return
  }

  try {
    const response = await statsApi.getTodayPendingTasks()
    const tasks = response.data

    tasks.forEach(task => {
      if (!notifiedTasks.value.has(task.id)) {
        notifiedTasks.value.add(task.id)
        sendTaskNotification(task)
      }
    })
  } catch (error) {
    console.error('检查任务失败:', error)
  }
}

const checkWateringSuggestions = async () => {
  const token = localStorage.getItem('token')
  if (!token) {
    return
  }

  try {
    const response = await wateringApi.getPending()
    const suggestions = response.data

    suggestions.forEach(suggestion => {
      if (!notifiedWatering.value.has(suggestion.id) && suggestion.confidence_score >= 60) {
        notifiedWatering.value.add(suggestion.id)
        sendWateringNotification(suggestion)
      }
    })
  } catch (error) {
    console.error('检查浇水建议失败:', error)
  }
}

const checkAllNotifications = async () => {
  await checkTasks()
  await checkWateringSuggestions()
}

const startNotificationTimer = () => {
  checkAllNotifications()
  notificationTimer = setInterval(() => {
    checkAllNotifications()
  }, 60 * 60 * 1000)
}

const stopNotificationTimer = () => {
  if (notificationTimer) {
    clearInterval(notificationTimer)
    notificationTimer = null
  }
}

onMounted(() => {
  requestNotificationPermission()
  startNotificationTimer()
})

onUnmounted(() => {
  stopNotificationTimer()
})
</script>

<style>
#app {
  width: 100%;
  min-height: 100vh;
}
</style>
