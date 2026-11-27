import { defineStore } from 'pinia'
import { login as loginService } from '../services/auth.service'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: sessionStorage.getItem('accessToken') || null,
    user: JSON.parse(sessionStorage.getItem('user') || 'null'),
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),

    roles: (state) => state.user?.roles || [],

    isAdmin: (state) => state.user?.roles?.includes('ROLE_ADMIN') || false,
  },

  actions: {
    async login(credentials) {
      const result = await loginService(credentials)

      if (!result.accessToken) {
        throw new Error('Backend tidak mengembalikan accessToken.')
      }

      const user = {
        username: result.username,
        roles: result.roles || [],
        expiresIn: result.expiresIn,
      }

      this.token = result.accessToken
      this.user = user

      sessionStorage.setItem('accessToken', result.accessToken)
      sessionStorage.setItem('user', JSON.stringify(user))

      return user
    },

    logout() {
      this.token = null
      this.user = null

      sessionStorage.removeItem('accessToken')
      sessionStorage.removeItem('user')
    },
  },
})
