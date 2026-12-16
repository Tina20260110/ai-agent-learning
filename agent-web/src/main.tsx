import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.tsx'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './query/query-client.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* QueryClientProvider 通过 React Context 提供共享的 QueryClient，使内部组件能够使用 useQuery、useMutation 等 Hooks */}
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
