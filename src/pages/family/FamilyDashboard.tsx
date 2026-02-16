import { Routes, Route, useNavigate } from 'react-router-dom'
import { useFamily } from '../../context/FamilyContext'
import EventSelection from './EventSelection'
import EventReservation from './EventReservation'



export default function FamilyDashboard() {
    const { logout, family } = useFamily()
    const navigate = useNavigate()

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    if (!family) {
        navigate('/login')
        return null
    }

    return (
        <div className="min-h-screen bg-pastel-green/30">
            <header className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
                    <h1 className="text-xl font-bold text-gray-800">Reserva de Eventos</h1>
                    <button
                        onClick={handleLogout}
                        className="text-sm text-gray-500 hover:text-gray-800"
                    >
                        Salir
                    </button>
                </div>
            </header>
            <main className="p-4">
                <Routes>
                    <Route path="/" element={<EventSelection />} />
                    <Route path="/event/:id" element={<EventReservation />} />
                </Routes>
            </main>
        </div>
    )
}
