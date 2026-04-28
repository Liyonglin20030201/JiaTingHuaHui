<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { statsApi } from '@/utils/api'

const router = useRouter()
let notificationTimer = null
const notifiedTasks = ref(new Set())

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

const sendNotification = (task) => {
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
        sendNotification(task)
      }
    })
  } catch (error) {
    console.error('检查任务失败:', error)
  }
}

const startNotificationTimer = () => {
  checkTasks()
  notificationTimer = setInterval(() => {
    checkTasks()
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
