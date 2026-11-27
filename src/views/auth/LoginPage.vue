<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="login-container">
        <!-- Bagian Branding -->
        <div class="brand-section">
          <div class="brand-icon">
            <ion-icon :icon="walletOutline" />
          </div>

          <h1>Koperasiku</h1>
          <p>Sistem Informasi Manajemen Koperasi</p>
        </div>

        <!-- Form Login -->
        <div class="login-card">
          <div class="form-heading">
            <h2>Selamat Datang</h2>
            <p>Silakan masuk ke akun Anda.</p>
          </div>

          <form @submit.prevent="handleLogin">
            <!-- Username -->
            <div class="input-group">
              <ion-label>Username</ion-label>

              <ion-input
                v-model="username"
                type="text"
                placeholder="Masukkan username"
                fill="outline"
                required
              >
                <ion-icon slot="start" :icon="personOutline" aria-hidden="true" />
              </ion-input>
            </div>

            <!-- Password -->
            <div class="input-group">
              <ion-label>Password</ion-label>

              <ion-input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Masukkan password"
                fill="outline"
                required
              >
                <ion-icon slot="start" :icon="lockClosedOutline" aria-hidden="true" />

                <ion-button
                  slot="end"
                  fill="clear"
                  type="button"
                  @click="showPassword = !showPassword"
                  aria-label="Tampilkan atau sembunyikan password"
                >
                  <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" />
                </ion-button>
              </ion-input>
            </div>

            <!-- Tombol Login -->
            <ion-button type="submit" expand="block" class="login-button" :disabled="isLoading">
              {{ isLoading ? 'Memproses...' : 'Masuk' }}

              <ion-icon v-if="!isLoading" slot="end" :icon="arrowForwardOutline" />
            </ion-button>

            <p v-if="errorMessage" class="error-message">
              {{ errorMessage }}
            </p>
          </form>

          <div class="login-footer">
            <p>Gunakan akun yang telah diberikan administrator.</p>
          </div>
        </div>

        <!-- Copyright -->
        <div class="copyright">© 2026 Koperasiku. All rights reserved.</div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { login } from '../../services/auth.service'

import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'

import { IonPage, IonContent, IonIcon, IonInput, IonLabel, IonButton } from '@ionic/vue'

import {
  walletOutline,
  personOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
  arrowForwardOutline,
} from 'ionicons/icons'

const isLoading = ref(false)
const errorMessage = ref('')

const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const showPassword = ref(false)

async function handleLogin() {
  errorMessage.value = ''
  isLoading.value = true

  try {
    const user = await authStore.login({
      username: username.value,
      password: password.value,
    })

    if (user.roles.includes('ROLE_ADMIN')) {
      await router.replace('/admin/dashboard')
    } else if (user.roles.includes('ROLE_KASIR')) {
      await router.replace('/cashier/dashboard')
    } else if (user.roles.includes('ROLE_PEGAWAI')) {
      await router.replace('/employee/dashboard')
    } else {
      authStore.logout()
      errorMessage.value = 'Role akun tidak dikenali.'
    }
  } catch (error) {
    errorMessage.value =
      error.response?.data?.message ||
      error.message ||
      'Login gagal. Periksa username dan password.'
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 40px 20px;
  background: #f5f8f6;
}

.error-message {
  margin-top: 14px;
  color: #dc2626;
  font-size: 13px;
  text-align: center;
}

.brand-section {
  text-align: center;
  margin-bottom: 32px;
}

.brand-icon {
  width: 64px;
  height: 64px;
  margin: 0 auto 14px;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 18px;
  background: #16a34a;
  color: white;
  font-size: 32px;
}

.brand-section h1 {
  margin: 0;
  color: #166534;
  font-size: 28px;
  font-weight: 750;
}

.brand-section p {
  margin-top: 8px;
  color: #64748b;
  font-size: 14px;
}

.login-card {
  width: 100%;
  max-width: 430px;
  padding: 32px;
  background: white;
  border-radius: 18px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.05);
}

.form-heading {
  margin-bottom: 28px;
}

.form-heading h2 {
  margin: 0 0 8px;
  color: #1e293b;
  font-size: 23px;
  font-weight: 700;
}

.form-heading p {
  margin: 0;
  color: #64748b;
  font-size: 14px;
}

.input-group {
  margin-bottom: 22px;
}

.input-group ion-label {
  display: block;
  margin-bottom: 9px;
  color: #334155;
  font-size: 14px;
  font-weight: 600;
}

.input-group ion-input {
  --border-radius: 10px;
  --border-color: #dbe3dd;
  --highlight-color-focused: #16a34a;
  --padding-start: 12px;
  min-height: 50px;
}

.input-group ion-icon {
  color: #64748b;
}

.login-button {
  --background: #16a34a;
  --background-hover: #15803d;
  --border-radius: 10px;
  --box-shadow: none;
  height: 50px;
  margin-top: 12px;
  font-weight: 700;
}

.login-footer {
  margin-top: 22px;
  text-align: center;
}

.login-footer p {
  color: #94a3b8;
  font-size: 12px;
  line-height: 1.6;
}

.copyright {
  margin-top: 30px;
  color: #94a3b8;
  font-size: 12px;
  text-align: center;
}

@media (max-width: 480px) {
  .login-container {
    padding: 24px 18px;
  }

  .login-card {
    padding: 25px 20px;
  }
}
</style>
