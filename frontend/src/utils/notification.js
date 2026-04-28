export function requestNotificationPermission() {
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

export function sendNotification(title, options = {}) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return null
  }

  return new Notification(title, {
    icon: '/favicon.svg',
    ...options
  })
}

export function checkPendingTasks(tasks) {
  const today = new Date().toISOString().split('T')[0]
  const pendingTasks = tasks.filter(task => {
    return task.status === 'pending' && task.scheduled_date === today
  })

  return pendingTasks
}
