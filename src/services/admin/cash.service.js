import api from '../../api/axios'

export const getCashAccounts = async () => {
  const response = await api.get('/admin/cash-accounts')
  return response.data
}

export const createCashTransfer = async (transferData) => {
  const response = await api.post('/admin/cash-transfers', {
    cashierUserId: transferData.cashierUserId,
    amount: transferData.amount,
    referenceNo: transferData.referenceNo,
    description: transferData.description,
  })

  return response.data
}
