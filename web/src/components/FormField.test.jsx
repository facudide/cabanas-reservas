import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { joiResolver } from '@hookform/resolvers/joi'
import Joi from 'joi'
import FormField from './FormField'

const schema = Joi.object({
  nombre: Joi.string().min(2).required().messages({
    'string.min': 'Ingresá al menos dos caracteres',
  }),
})

function TestForm() {
  const { register, formState: { errors, isValid } } = useForm({
    resolver: joiResolver(schema),
    mode: 'onChange',
  })

  return (
    <form>
      <FormField label="Nombre" registration={register('nombre')} error={errors.nombre?.message} />
      <button disabled={!isValid}>Enviar</button>
    </form>
  )
}

afterEach(cleanup)

it('asocia el mensaje de Joi al campo y lo quita al corregirlo', async () => {
  render(<TestForm />)
  const field = screen.getByLabelText('Nombre')
  fireEvent.change(field, { target: { value: 'A' } })

  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toBe('Ingresá al menos dos caracteres')
  expect(field.getAttribute('aria-describedby')).toBe(alert.id)
  expect(screen.getByRole('button').disabled).toBe(true)

  fireEvent.change(field, { target: { value: 'Ana' } })
  await waitFor(() => expect(screen.getByRole('button').disabled).toBe(false))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(field.getAttribute('aria-invalid')).toBe('false')
})
