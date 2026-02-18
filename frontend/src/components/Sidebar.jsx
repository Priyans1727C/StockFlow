import { Link, useLocation, useNavigate } from 'react-router-dom'

const navItems = [
  { label: 'Dashboard', path: '/' },
  { label: 'Products', path: '/products' },
  { label: 'Categories', path: '/categories' },
  { label: 'Suppliers', path: '/suppliers' },
  { label: 'Purchases', path: '/purchases' },
  { label: 'Sales', path: '/sales' },
  { label: 'Users', path: '/users' },
  { label: 'Reports', path: '/reports' },
  { label: 'Settings', path: '/settings' },
]

const quickActions = [
  { label: 'Add Product', path: '/products' },
  { label: 'Record Purchase', path: '/purchases' },
  { label: 'Create Sale', path: '/sales' },
]

function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(localStorage.getItem('access'));

  const handleLogout = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    navigate('/auth');
  };

  return (
    <aside className="hidden h-screen w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
          WI
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">Web Inventory</p>
          <p className="text-xs text-slate-500">Admin Console</p>
        </div>
      </div>

      <nav className="mt-10 flex flex-1 flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Menu
        </p>
        <div className="space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.path}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                location.pathname === item.path
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="mt-6">
          {isAuthenticated ? (
            <button
              onClick={handleLogout}
              className="w-full rounded-xl px-3 py-2 text-sm font-semibold text-red-600 bg-slate-100 hover:bg-red-50 border border-transparent hover:border-red-200 transition"
            >
              Logout
            </button>
          ) : (
            <button
              onClick={() => navigate('/auth')}
              className="w-full rounded-xl px-3 py-2 text-sm font-semibold text-blue-600 bg-slate-100 hover:bg-blue-50 border border-transparent hover:border-blue-200 transition"
            >
              Login
            </button>
          )}
        </div>
      </nav>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Quick Actions
        </p>
        <div className="mt-3 space-y-2">
          {quickActions.map((action) => (
            <Link
              key={action.label}
              to={action.path}
              className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            >
              {action.label}
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar
