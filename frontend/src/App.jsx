import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ScrollToTop from './components/ScrollToTop'
import TopBar from './components/TopBar'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import StudentDetail from './pages/StudentDetail'

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <TopBar />
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/student/:enrollment" element={<StudentDetail />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
