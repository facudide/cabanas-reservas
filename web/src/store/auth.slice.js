import { createSlice } from '@reduxjs/toolkit'

const authSlice = createSlice({
  name: 'auth',
  initialState: { token: null, user: null },
  reducers: {
    login(state, { payload }) {
      state.token = payload.token
      state.user = payload.user
    },
    logout(state) {
      state.token = null
      state.user = null
    },
    setUser(state, { payload }) {
      state.user = payload
    },
  },
})

export const { login, logout, setUser } = authSlice.actions
export default authSlice.reducer
