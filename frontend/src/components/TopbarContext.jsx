import { createContext, useContext, useMemo, useState } from 'react'

const defaultConfig = {
  eyebrow: 'Inventory Overview',
  title: 'Dashboard',
  showSearch: true,
  searchPlaceholder: 'Search products, suppliers, invoices',
  actions: null,
}

const TopbarContext = createContext({
  config: defaultConfig,
  setConfig: () => {},
})

function TopbarProvider({ children }) {
  const [config, setConfig] = useState(defaultConfig)
  const value = useMemo(() => ({ config, setConfig }), [config])

  return <TopbarContext.Provider value={value}>{children}</TopbarContext.Provider>
}

function useTopbar() {
  return useContext(TopbarContext)
}

export { TopbarProvider, useTopbar }
