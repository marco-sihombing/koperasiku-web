import api from '../../api/axios'

export async function getLoans() {
  const { data } = await api.get('/cashier/loans')
  return data
}

export async function getLoan(id) {
  const { data } = await api.get(`/cashier/loans/${id}`)
  return data
}

export async function payInstallment(loanId, installmentId) {
  const { data } = await api.post(`/cashier/loans/${loanId}/installments/${installmentId}/pay`)
  return data
}
