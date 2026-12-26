import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { createBrowserRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { App } from "./app.tsx"
import "./index.css"

const root = document.getElementById("root")
if (!root) throw new Error("Root element not found")

// Only this kind of router can ask before leaving a page.
const router = createBrowserRouter([{ path: "*", element: <App /> }])

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
