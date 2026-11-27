import api from '../../api/axios'

export async function getMembers() {
  const { data } = await api.get('/employee/members')
  return data
}

export async function getMember(id) {
  const { data } = await api.get(`/employee/members/${id}`)
  return data
}

export async function getLoansByMember(memberId) {
  const { data } = await api.get(`/employee/members/${memberId}/loans`)
  return data
}

export async function createMember(payload) {
  const { data } = await api.post('/employee/members', payload)
  return data
}

export async function updateMember(id, payload) {
  const { data } = await api.put(`/employee/members/${id}`, payload)
  return data
}

export async function deactivateMember(id) {
  const { data } = await api.patch(`/employee/members/${id}/deactivate`)
  return data
}
