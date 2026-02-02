import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { unitsAPI } from '../../services'

export const fetchUnits = createAsyncThunk(
  'units/fetchUnits',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await unitsAPI.getAll(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

const initialState = {
  items: [],
  loading: false,
  error: null,
}

const unitsSlice = createSlice({
  name: 'units',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUnits.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchUnits.fulfilled, (state, action) => {
        state.loading = false
        state.items = Array.isArray(action.payload) ? action.payload : action.payload.results || []
        state.error = null
      })
      .addCase(fetchUnits.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { clearError } = unitsSlice.actions
export default unitsSlice.reducer
