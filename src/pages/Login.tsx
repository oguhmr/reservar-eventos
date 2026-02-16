import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFamily } from '../context/FamilyContext'
import { supabase } from '../lib/supabase'
import { Lock, Ticket, Users } from 'lucide-react'

// Simple Tab component
const TabButton = ({ active, onClick, children }: any) => (
    <button
        onClick={onClick}
        className={`flex-1 py-3 text-sm font-medium transition-colors ${active
                ? 'border-b-2 border-pastel-blue text-pastel-blue'
                : 'text-gray-500 hover:text-gray-700'
            }`}
    >
        {children}
    </button>
)

export default function Login() {
    const [mode, setMode] = useState<'family' | 'admin'>('family')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [familyCode, setFamilyCode] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const navigate = useNavigate()
    const { login: familyLogin } = useFamily()
    const { isAdmin } = useAuth()

    // Clean implementation of Admin Login
    const handleAdminLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            })
            if (error) throw error

            // Navigate based on role check in AuthContext (might take a moment, so we rely on AuthContext or just go to admin)
            // Since AuthContext handles state, if login succeeds, user is set.
            navigate('/admin')
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    // Implementation of Family Login
    const handleFamilyLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const result = await familyLogin(familyCode)
            if (result.success) {
                navigate('/family')
            } else {
                setError(result.error || 'Login failed')
            }
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-pastel-green p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="bg-pastel-blue p-8 text-center">
                    <h1 className="text-3xl font-bold text-white mb-2">Bienvenido</h1>
                    <p className="text-white/80">Gestión de Eventos y Reservas</p>
                </div>

                <div className="p-8">
                    <div className="flex mb-6 border-b border-gray-100">
                        <TabButton active={mode === 'family'} onClick={() => setMode('family')}>
                            <div className="flex items-center justify-center gap-2">
                                <Users size={18} /> Familia
                            </div>
                        </TabButton>
                        <TabButton active={mode === 'admin'} onClick={() => setMode('admin')}>
                            <div className="flex items-center justify-center gap-2">
                                <Lock size={18} /> Admin
                            </div>
                        </TabButton>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    {mode === 'family' ? (
                        <form onSubmit={handleFamilyLogin} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Código de Familia</label>
                                <div className="relative">
                                    <Ticket className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        value={familyCode}
                                        onChange={(e) => setFamilyCode(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pastel-blue focus:border-transparent"
                                        placeholder="Ingrese su código único"
                                        required
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-pastel-blue hover:bg-blue-300 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                            >
                                {loading ? 'Verificando...' : 'Ingresar'}
                            </button>

                            <div className="mt-4 text-center">
                                <p className="text-xs text-gray-400">O escanea tu código QR para ingresar directamente</p>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleAdminLogin} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pastel-purple focus:border-transparent"
                                    placeholder="admin@eventos.com"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pastel-purple focus:border-transparent"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-pastel-purple hover:bg-purple-300 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                            >
                                {loading ? 'Iniciando...' : 'Acceder'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}
