import { configureStore } from '@reduxjs/toolkit'
import productsReducer from './slices/productsSlice'
import categoriesReducer from './slices/categoriesSlice'
import brandsReducer from './slices/brandsSlice'
import unitsReducer from './slices/unitsSlice'
import statsReducer from './slices/statsSlice'
import categoryStatsReducer from './slices/categoryStatsSlice'
import suppliersReducer from './slices/suppliersSlice'
import purchasesReducer from './slices/purchasesSlice'
import salesReducer from './slices/salesSlice'
import reportsReducer from './slices/reportsSlice'
import dashboardReducer from './slices/dashboardSlice'

export const store = configureStore({
  reducer: {
    products: productsReducer,
    categories: categoriesReducer,
    brands: brandsReducer,
    units: unitsReducer,
    stats: statsReducer,
    categoryStats: categoryStatsReducer,
    suppliers: suppliersReducer,
    purchases: purchasesReducer,
    sales: salesReducer,
    reports: reportsReducer,
    dashboard: dashboardReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types
        ignoredActions: ['your/action/type'],
      },
    }),
})

export default store
