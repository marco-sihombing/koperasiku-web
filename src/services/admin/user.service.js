import api from '../../api/axios'

export const getUsers = async () => {
  const response = await api.get('/admin/users')
  return response.data
}

export const createUser = async (userData) => {
  const response = await api.post('/admin/users', {
    username: userData.username,
    password: userData.password,
    fullName: userData.fullName,
    roleCode: userData.roleCode,
  })

  return response.data
}

export const deleteUser = async (userId) => {
  const response = await api.delete(`/admin/users/${userId}`)
  return response.data
}

export const updateUserStatus = async (userId, active) => {
  const response = await api.patch(`/admin/users/${userId}/status`, null, {
    params: { active },
  })

  return response.data
}

export const getRoles = async () => {
  const response = await api.get('/admin/roles')
  return response.data
}

export const createRole = async (roleData) => {
  const response = await api.post('/admin/roles', {
    code: roleData.code,
    name: roleData.name,
  })

  return response.data
}
