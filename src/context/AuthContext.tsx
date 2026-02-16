import React, { createContext, useContext, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type AuthContextType = {
    user: User | null
    isAdmin: boolean
    loading: boolean
}

const AuthContext = createContext<AuthContextType>({ user: null, isAdmin: false, loading: true })

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null)
    const [isAdmin, setIsAdmin] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Get session on load
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null)
            if (session?.user) checkAdminRole(session.user.id)
            else setLoading(false)
        })

        // Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null)
            if (session?.user) checkAdminRole(session.user.id)
            else {
                setIsAdmin(false)
                setLoading(false)
            }
        })

        return () => subscription.unsubscribe()
    }, [])

    const checkAdminRole = async (userId: string) => {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('role')
                .eq('id', userId)
                .single()

            if (error) {
                console.error('Error fetching role:', error)
                setIsAdmin(false)
            } else {
                setIsAdmin(data.role === 'admin')
            }
        } catch (err) {
            console.error('Unexpected error fetching role:', err)
            setIsAdmin(false)
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthContext.Provider value={{ user, isAdmin, loading }}>
            {loading ? (
                <div className="min-h-screen flex items-center justify-center bg-pastel-green">
                    <div className="text-pastel-blue text-xl font-bold animate-pulse">Cargando...</div>
                </div>
            ) : (
                children
            )}
        </AuthContext.Provider>
    )
}
