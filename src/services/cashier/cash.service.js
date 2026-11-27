import api from '../../api/axios'

export async function getMyBalance() {
  const { data } = await api.get('/cashier/my-balance')
  return data
}

export async function getMyTransactions() {
  const { data } = await api.get('/cashier/my-transactions')
  return data
}
