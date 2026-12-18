import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useForm } from 'react-hook-form'
import { joiResolver } from '@hookform/resolvers/joi'
import { loginSchema } from '../validators/login'
import { login } from '../store/auth.slice'
import { api } from '../config/api.config'
import { getErrorMessage } from '../config/errors'
import ErrorAlert from '../components/ErrorAlert'
import FormField from '../components/FormField'

export default function Login() {
  const dispatch = useDispatch()
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isValid, isSubmitting } } = useForm({
    mode: 'onChange',
    resolver: joiResolver(loginSchema),
  })

  function submit(credentials) {
    setServerError('')
    return api.post('/auth/login', credentials)
      .then(({ data }) => dispatch(login(data)))
      .catch((error) => setServerError(getErrorMessage(error)))
  }

  return (
    <section className="admin-login">
      <p className="admin-brand">Pedacito de Pueblo</p>
      <div className="admin-panel">
        <p className="eyebrow">Administración</p>
        <h1>Iniciá sesión</h1>
        <form onSubmit={handleSubmit(submit)} noValidate>
          <FormField label="Email" type="email" autoComplete="username"
            registration={register('email')} error={errors.email?.message} />
          <FormField label="Contraseña" type="password" autoComplete="current-password"
            registration={register('password')} error={errors.password?.message} />
          <ErrorAlert message={serverError} />
          <button disabled={!isValid || isSubmitting}>{isSubmitting ? 'Ingresando…' : 'Ingresar'}</button>
        </form>
      </div>
    </section>
  )
}
