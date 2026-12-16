export function getErrorMessage(error) {
  const message = error?.response?.data?.message
  if (typeof message === 'string' && message.trim()) return message

  if (error?.request && !error.response) {
    return 'No pudimos conectar con el servidor. Revisá tu conexión.'
  }

  return 'Ocurrió un error. Volvé a intentarlo.'
}
