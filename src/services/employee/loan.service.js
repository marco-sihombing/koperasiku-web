import api from '../../api/axios'

export async function getLoans() {
  const { data } = await api.get('/employee/loans')
  return data
}

export async function getLoan(id) {
  const { data } = await api.get(`/employee/loans/${id}`)
  return data
}

export async function createLoan(payload) {
  const { data } = await api.post('/employee/loans', payload)
  return data
}

export async function getInterestRates() {
  const { data } = await api.get('/employee/interest-rates')
  return data
}
