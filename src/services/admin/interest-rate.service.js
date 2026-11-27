import api from '../../api/axios'

export async function getInterestRates() {
  const { data } = await api.get('/admin/interest-rates')
  return data
}

export async function getInterestRate(id) {
  const { data } = await api.get(`/admin/interest-rates/${id}`)
  return data
}

export async function createInterestRate(payload) {
  const { data } = await api.post('/admin/interest-rates', payload)
  return data
}

export async function updateInterestRate(id, payload) {
  const { data } = await api.put(`/admin/interest-rates/${id}`, payload)
  return data
}

export async function toggleInterestRate(id, active) {
  const { data } = await api.patch(`/admin/interest-rates/${id}/toggle`, null, {
    params: { active },
  })
  return data
}

export async function deleteInterestRate(id) {
  const { data } = await api.delete(`/admin/interest-rates/${id}`)
  return data
}
