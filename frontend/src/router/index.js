import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '@/utils/auth'

const { authState } = useAuth()

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/Register.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue')
      },
      {
        path: 'flowers',
        name: 'Flowers',
        component: () => import('@/views/Flowers.vue')
      },
      {
        path: 'flowers/:id',
        name: 'FlowerDetail',
        component: () => import('@/views/FlowerDetail.vue')
      },
      {
        path: 'tasks',
        name: 'Tasks',
        component: () => import('@/views/Tasks.vue')
      },
      {
        path: 'tasks/:id',
        name: 'TaskDetail',
        component: () => import('@/views/TaskDetail.vue')
      },
      {
        path: 'sensors',
        name: 'Sensors',
        component: () => import('@/views/Sensors.vue')
      },
      {
        path: 'stats',
        name: 'Stats',
        component: () => import('@/views/Stats.vue')
      },
      {
        path: 'export',
        name: 'Export',
        component: () => import('@/views/Export.vue')
      },
      {
        path: 'pest-diseases',
        name: 'PestDiseases',
        component: () => import('@/views/PestDiseases.vue')
      },
      {
        path: 'pest-diseases/:id',
        name: 'PestDiseaseDetail',
        component: () => import('@/views/PestDiseaseDetail.vue')
      },
      {
        path: 'watering',
        name: 'Watering',
        component: () => import('@/views/Watering.vue')
      },
      {
        path: 'growth-logs',
        name: 'GrowthLogs',
        component: () => import('@/views/GrowthLogs.vue')
      },
      {
        path: 'locations',
        name: 'Locations',
        component: () => import('@/views/Locations.vue')
      },
      {
        path: 'pots',
        name: 'Pots',
        component: () => import('@/views/Pots.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  if (to.meta.requiresAuth && !authState.isAuthenticated) {
    next('/login')
  } else if (!to.meta.requiresAuth && authState.isAuthenticated && (to.path === '/login' || to.path === '/register')) {
    next('/')
  } else {
    next()
  }
})

export default router
