<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Koperasiku</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h1>Selamat Datang!</h1>
      <p>Frontend Koperasiku berhasil dijalankan.</p>

      <ion-button expand="block" @click="showMessage"> Coba Ionic </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton } from '@ionic/vue'

function showMessage() {
  alert('Ionic Vue berhasil berjalan!')
}
</script>
