import { useNavigate } from 'react-router-dom'

function AuthModal({ title, subtitle, children, footer, showClose = true }) {
  const navigate = useNavigate()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Inventory Access
            </p>
            <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
            {subtitle ? (
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            ) : null}
          </div>
          {showClose ? (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-slate-400 hover:text-slate-900"
              aria-label="Close"
            >
              x
            </button>
          ) : null}
        </div>

        <div className="space-y-4">{children}</div>

        {footer ? <div className="mt-6">{footer}</div> : null}
      </div>
    </div>
  )
}

export default AuthModal
