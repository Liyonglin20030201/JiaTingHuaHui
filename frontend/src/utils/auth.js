import { reactive } from 'vue'

const authState = reactive({
  isAuthenticated: !!localStorage.getItem('token'),
  user: JSON.parse(localStorage.getItem('user') || 'null')
})

export function useAuth() {
  const login = (token, user) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    authState.isAuthenticated = true
    authState.user = user
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    authState.isAuthenticated = false
    authState.user = null
  }

  const updateUser = (user) => {
    localStorage.setItem('user', JSON.stringify(user))
    authState.user = user
  }

  return {
    authState,
    login,
    logout,
    updateUser
  }
}
