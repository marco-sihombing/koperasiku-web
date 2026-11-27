import api from '../api/axios'

export const login = async (credentials) => {
  const response = await api.post('/auth/login', {
    username: credentials.username,
    password: credentials.password,
  })

  return response.data
}
