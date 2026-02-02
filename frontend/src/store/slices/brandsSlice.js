import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { brandsAPI } from '../../services'

export const fetchBrands = createAsyncThunk(
  'brands/fetchBrands',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await brandsAPI.getAll(params)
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

const brandsSlice = createSlice({
  name: 'brands',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBrands.pending, (state) => {
        state.loading = true
      })
      .addCase(fetchBrands.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload.results || action.payload
      })
      .addCase(fetchBrands.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { clearError } = brandsSlice.actions
export default brandsSlice.reducer
