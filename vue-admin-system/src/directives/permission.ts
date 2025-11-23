import type { App, DirectiveBinding } from 'vue'
import { useAuthStore } from '@/stores/auth'

function check(value: string | string[]) {
  const store = useAuthStore()
  if (Array.isArray(value)) return value.some(v => store.hasPermission(v))
  return store.hasPermission(value)
}

export function setupPermissionDirective(app: App) {
  app.directive('permission', {
    mounted(el: HTMLElement, binding: DirectiveBinding) {
      const allowed = check(binding.value)
      if (!allowed && el.parentNode) el.parentNode.removeChild(el)
    },
    updated(el: HTMLElement, binding: DirectiveBinding) {
      const allowed = check(binding.value)
      if (!allowed && el.parentNode) el.parentNode.removeChild(el)
    }
  })
}