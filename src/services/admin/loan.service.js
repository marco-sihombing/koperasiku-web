import api from '../../api/axios'

export async function getLoans() {
  const { data } = await api.get('/admin/loans')
  return data
}

export async function getLoan(id) {
  const { data } = await api.get(`/admin/loans/${id}`)
  return data
}
