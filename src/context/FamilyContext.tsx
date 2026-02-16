import React, { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export type Family = {
    id: string
    unique_code: string
    apellido_paterno: string
    apellido_materno: string
    email: string
    qr_code_url: string
}

type FamilyContextType = {
    family: Family | null
    loading: boolean
    login: (code: string) => Promise<{ success: boolean; error?: string }>
    logout: () => void
}

const FamilyContext = createContext<FamilyContextType>({
    family: null,
    loading: true,
    login: async () => ({ success: false }),
    logout: () => { }
})

export const useFamily = () => useContext(FamilyContext)

export const FamilyProvider = ({ children }: { children: React.ReactNode }) => {
    const [family, setFamily] = useState<Family | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Check localStorage on load
        const savedFamily = localStorage.getItem('family_session')
        if (savedFamily) {
            try {
                setFamily(JSON.parse(savedFamily))
            } catch (e) {
                console.error('Failed to parse saved family session', e)
                localStorage.removeItem('family_session')
            }
        }
        setLoading(false)
    }, [])

    const login = async (code: string) => {
        try {
            const { data, error } = await supabase.rpc('login_family', { p_code: code })

            if (error) throw error

            if (data && data.success && data.family) {
                const familyData = data.family
                setFamily(familyData)
                localStorage.setItem('family_session', JSON.stringify(familyData))
                return { success: true }
            } else {
                return { success: false, error: data?.error || 'Invalid code' }
            }
        } catch (err: any) {
            console.error('Login error:', err)
            return { success: false, error: err.message }
        }
    }

    const logout = () => {
        setFamily(null)
        localStorage.removeItem('family_session')
    }

    return (
        <FamilyContext.Provider value={{ family, loading, login, logout }}>
            {children}
        </FamilyContext.Provider>
    )
}
