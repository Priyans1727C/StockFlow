import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import { TopbarProvider } from './components/TopbarContext.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Products from './pages/Products.jsx'
import Categories from './pages/Categories.jsx'
import Suppliers from './pages/Suppliers.jsx'
import Purchases from './pages/Purchases.jsx'
import Sales from './pages/Sales.jsx'
import Users from './pages/Users.jsx'
import Reports from './pages/Reports.jsx'
import Settings from './pages/Settings.jsx'
import UserAuth from './pages/auth/UserAuth.jsx'

function App() {
  return (
    <BrowserRouter>
      <TopbarProvider>
        <div className="min-h-screen bg-slate-50 text-slate-900">
          <div className="mx-auto flex max-w-[1600px]">
            <Sidebar />

            <main className="flex-1 px-6 py-6 lg:px-10">
              <Topbar />

              <div className="mt-6">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/products" element={<Products />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/suppliers" element={<Suppliers />} />
                  <Route path="/purchases" element={<Purchases />} />
                  <Route path="/sales" element={<Sales />} />
                  <Route path="/users" element={<Users />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/auth" element={<UserAuth />} />
                  <Route path="/login" element={<Navigate to="/auth" replace />} />
                </Routes>
              </div>
            </main>
          </div>
        </div>
      </TopbarProvider>
    </BrowserRouter>
  )
}

export default App
