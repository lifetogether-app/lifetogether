import { QueryClientProvider } from "@tanstack/react-query"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { createBrowserRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { createQueryClient } from "@/lib/query-client"
import { App } from "./app.tsx"
import "./index.css"

const root = document.getElementById("root")
if (!root) throw new Error("Root element not found")

// Only this kind of router can ask before leaving a page.
const router = createBrowserRouter([{ path: "*", element: <App /> }])
const queryClient = createQueryClient()

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
