import { createContext, useContext, useState, useCallback } from 'react'

const USERS = {
  utsav: {
    id: 'utsav',
    name: 'Utsav',
    initial: 'U',
    color: '#E65C00',
    bg: '#FFF3E0',
    accent: '#FF6D00',
  },
  aanchal: {
    id: 'aanchal',
    name: 'Aanchal',
    initial: 'A',
    color: '#1565C0',
    bg: '#E3F2FD',
    accent: '#1976D2',
  },
}

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)

  const selectUser = useCallback((userId) => {
    setCurrentUser(USERS[userId] || null)
  }, [])

  const logout = useCallback(() => {
    setCurrentUser(null)
  }, [])

  return (
    <AppContext.Provider value={{ currentUser, selectUser, logout, USERS }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
