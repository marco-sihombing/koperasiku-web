import api from '../../api/axios'

export const getMembers = async () => {
  const response = await api.get('/admin/members')
  return response.data
}

export const getMemberById = async (id) => {
  const response = await api.get(`/admin/members/${id}`)
  return response.data
}
