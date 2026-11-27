import Swal, { type SweetAlertIcon } from 'sweetalert2'

const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.addEventListener('mouseenter', Swal.stopTimer)
    toast.addEventListener('mouseleave', Swal.resumeTimer)
  },
})

export function useToast() {
  const fireToast = (
    options: { icon?: SweetAlertIcon; title?: string; timer?: number } | string = {
      icon: 'info',
      title: '',
      timer: 1000,
    },
  ) => {
    const { icon, title, timer } =
      typeof options === 'string' ? { icon: undefined, title: options, timer: undefined } : options

    Toast.fire({
      icon: icon || 'info',
      title: title || '',
      timer: timer || 1000,
    })
  }

  const parseOptions = (
    input: string | { icon?: SweetAlertIcon; title?: string; timer?: number },
  ) => (typeof input === 'string' ? { title: input } : input)

  const success = (options: string | { icon?: SweetAlertIcon; title?: string; timer?: number }) =>
    fireToast({ icon: 'success', ...parseOptions(options) })

  const error = (options: string | { icon?: SweetAlertIcon; title?: string; timer?: number }) =>
    fireToast({ icon: 'error', ...parseOptions(options) })

  const info = (options: string | { icon?: SweetAlertIcon; title?: string; timer?: number }) =>
    fireToast({ icon: 'info', ...parseOptions(options) })

  const warning = (options: string | { icon?: SweetAlertIcon; title?: string; timer?: number }) =>
    fireToast({ icon: 'warning', ...parseOptions(options) })

  return {
    fireToast,
    success,
    error,
    info,
    warning,
  }
}
