import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { suppliersAPI } from '../../services'

export const fetchSuppliers = createAsyncThunk(
  'suppliers/fetchSuppliers',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await suppliersAPI.getAll(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const createSupplier = createAsyncThunk(
  'suppliers/createSupplier',
  async (data, { rejectWithValue }) => {
    try {
      const response = await suppliersAPI.create(data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const updateSupplier = createAsyncThunk(
  'suppliers/updateSupplier',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await suppliersAPI.update(id, data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const deleteSupplier = createAsyncThunk(
  'suppliers/deleteSupplier',
  async (id, { rejectWithValue }) => {
    try {
      await suppliersAPI.delete(id)
      return id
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

const suppliersSlice = createSlice({
  name: 'suppliers',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSuppliers.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchSuppliers.fulfilled, (state, action) => {
        state.loading = false
        state.items = Array.isArray(action.payload) ? action.payload : action.payload.results || []
        state.error = null
      })
      .addCase(fetchSuppliers.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(createSupplier.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(updateSupplier.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(deleteSupplier.fulfilled, (state) => {
        state.loading = false
      })
  },
})

export const { clearError } = suppliersSlice.actions
export default suppliersSlice.reducer
