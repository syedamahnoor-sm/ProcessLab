import { BrowserRouter, Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.jsx'
import DesignPreview from './pages/DesignPreview.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DesignPreview />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
