import { useState, useEffect } from 'react'
import './App.css'
import LandingPage from './LandingPage'

function App() {
  const [universities, setUniversities] = useState([])
  const [selectedUni, setSelectedUni] = useState(null)
  const [loading, setLoading] = useState(true)

  const API = import.meta.env.VITE_API_BASE

  useEffect(() => {
    fetch(`${API}/api/universities`)
      .then(r => r.json())
      .then(res => {
        if (res.success && res.data.length > 0) {
          setUniversities(res.data)
          setSelectedUni(res.data[0]._id)
        }
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching universities:', err)
        setLoading(false)
      })
  }, [API])

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading universities...</div>
  }

  return (
    <div className="app">
      <nav style={{ padding: '1rem', background: '#f5f5f5', marginBottom: '1rem' }}>
        <h3>Select University:</h3>
        <select 
          value={selectedUni || ''} 
          onChange={(e) => setSelectedUni(e.target.value)}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        >
          {universities.map(uni => (
            <option key={uni._id} value={uni._id}>
              {uni.name} - {uni.city}
            </option>
          ))}
        </select>
      </nav>
      
      {selectedUni && <LandingPage uniId={selectedUni} />}
    </div>
  )
}

export default App
