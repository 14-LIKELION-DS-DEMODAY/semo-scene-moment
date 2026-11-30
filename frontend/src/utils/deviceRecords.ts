// api/client.ts의 GUEST_KEY_STORAGE와 같아야 함. 앱이 저장하는 키가 늘어나면 여기에도 추가
const APP_STORAGE_KEYS = ['guestKey']

export function clearDeviceRecords() {
  APP_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key))
}
