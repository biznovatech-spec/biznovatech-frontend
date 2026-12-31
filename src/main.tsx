import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './contexts/AuthContext'
import App from './App'
import './styles.css'

const queries = new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: false } } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queries}><AuthProvider><App /></AuthProvider></QueryClientProvider>
      </MotionConfig>
    </BrowserRouter>
  </StrictMode>,
)
