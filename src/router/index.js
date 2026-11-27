import { createRouter, createWebHistory } from '@ionic/vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/',
    redirect: '/login',
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/auth/LoginPage.vue'),
  },

  // Admin
  {
    path: '/admin',
    component: () => import('../layouts/AdminLayout.vue'),
    meta: {
      requiresAuth: true,
      roles: ['ROLE_ADMIN'],
    },
    children: [
      {
        path: '',
        redirect: '/admin/dashboard',
      },
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('../views/admin/AdminDashboard.vue'),
        meta: { title: 'Dashboard ADMIN' },
      },
      {
        path: 'members',
        name: 'AdminMembers',
        component: () => import('../views/admin/members/MemberList.vue'),
        meta: { title: 'Manajemen Anggota' },
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('../views/admin/users/UserList.vue'),
        meta: { title: 'Manajemen Pengguna' },
      },
      {
        path: 'cash',
        name: 'AdminCash',
        component: () => import('../views/admin/cash/CashManagement.vue'),
        meta: { title: 'Kas Operasional' },
      },
      {
        path: 'interest-rates',
        name: 'admin-interest-rates',
        component: () => import('../views/admin/loans/InterestRateManagement.vue'),
        meta: { title: 'Suku Bunga' },
      },
      {
        path: 'loans',
        name: 'admin-loans',
        component: () => import('../views/admin/loans/LoanList.vue'),
        meta: { title: 'Pinjaman' },
      },
    ],
  },

  // Cashier
  {
    path: '/cashier',
    component: () => import('../layouts/CashierLayout.vue'),
    meta: {
      requiresAuth: true,
      roles: ['ROLE_KASIR'],
    },
    children: [
      {
        path: '',
        redirect: '/cashier/dashboard',
      },
      {
        path: 'dashboard',
        name: 'CashierDashboard',
        component: () => import('../views/cashier/CashierDashboard.vue'),
        meta: { title: 'Dashboard KASIR' },
      },
      {
        path: 'loans',
        name: 'CashierLoans',
        component: () => import('../views/cashier/loans/LoanList.vue'),
        meta: { title: 'Pinjaman' },
      },
      {
        path: 'loans/:id',
        name: 'CashierLoanDetail',
        component: () => import('../views/cashier/loans/LoanDetail.vue'),
        meta: { title: 'Detail Pinjaman' },
      },
    ],
  },

  // Employee (Pegawai)
  {
    path: '/employee',
    component: () => import('../layouts/EmployeeLayout.vue'),
    meta: {
      requiresAuth: true,
      roles: ['ROLE_PEGAWAI'],
    },
    children: [
      { path: '', redirect: '/employee/dashboard' },
      {
        path: 'dashboard',
        name: 'EmployeeDashboard',
        component: () => import('../views/employee/EmployeeDashboard.vue'),
        meta: { title: 'Dashboard PEGAWAI' },
      },
      {
        path: 'members',
        name: 'EmployeeMembers',
        component: () => import('../views/employee/members/MemberList.vue'),
        meta: { title: 'Manajemen Anggota' },
      },
      {
        path: 'members/create',
        name: 'EmployeeMemberCreate',
        component: () => import('../views/employee/members/MemberForm.vue'),
        meta: { title: 'Tambah Anggota' },
      },
      {
        path: 'members/:id',
        name: 'EmployeeMemberDetail',
        component: () => import('../views/employee/members/MemberDetail.vue'),
        meta: { title: 'Detail Anggota' },
      },
      {
        path: 'members/:id/edit',
        name: 'EmployeeMemberEdit',
        component: () => import('../views/employee/members/MemberForm.vue'),
        meta: { title: 'Ubah Anggota' },
      },
      {
        path: 'loans',
        name: 'EmployeeLoans',
        component: () => import('../views/employee/loans/LoanList.vue'),
        meta: { title: 'Pinjaman' },
      },
      {
        path: 'loans/create',
        name: 'EmployeeLoanCreate',
        component: () => import('../views/employee/loans/LoanForm.vue'),
        meta: { title: 'Ajukan Pinjaman' },
      },
      {
        path: 'loans/:id',
        name: 'EmployeeLoanDetail',
        component: () => import('../views/employee/loans/LoanDetail.vue'),
        meta: { title: 'Detail Pinjaman' },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

function defaultRouteFor(auth) {
  if (auth.isAdmin) return '/admin/dashboard'
  if (auth.roles?.includes('ROLE_KASIR')) return '/cashier/dashboard'
  if (auth.roles?.includes('ROLE_PEGAWAI')) return '/employee/dashboard'
  return '/login'
}

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return '/login'
  }

  if (to.path === '/login' && auth.isAuthenticated) {
    return defaultRouteFor(auth)
  }

  const requiredRoles = to.matched
    .map((r) => r.meta?.roles)
    .filter(Boolean)
    .flat()

  if (requiredRoles.length > 0) {
    const hasAccess = requiredRoles.some((role) => auth.roles.includes(role))
    if (!hasAccess) {
      return defaultRouteFor(auth)
    }
  }

  return true
})

export default router
