import React, { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { QRCodeCanvas } from 'qrcode.react'
import { Plus, Trash, Download, Search } from 'lucide-react'

type Family = {
    id: string
    apellido_paterno: string
    apellido_materno: string
    unique_code: string
    email: string
    integrantes: number
}

export default function AdminFamilies() {
    const [families, setFamilies] = useState<Family[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [showForm, setShowForm] = useState(false)

    // New Family Form
    const [newFamily, setNewFamily] = useState({
        apellido_paterno: '',
        apellido_materno: '',
        email: '',
        integrantes: 1
    })

    useEffect(() => {
        fetchFamilies()
    }, [])

    const fetchFamilies = async () => {
        try {
            const { data, error } = await supabase
                .from('families')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            setFamilies(data || [])
        } catch (error) {
            console.error('Error loading families:', error)
        } finally {
            setLoading(false)
        }
    }

    const generateCode = () => {
        // Generate 15 char random code
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
        let code = ''
        for (let i = 0; i < 15; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length))
        }
        return code
    }

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const code = generateCode()
            const { data, error } = await supabase.from('families').insert([{
                ...newFamily,
                unique_code: code
            }]).select().single()

            if (error) throw error

            setFamilies([data, ...families])
            setShowForm(false)
            setNewFamily({ apellido_paterno: '', apellido_materno: '', email: '', integrantes: 1 })
            alert(`Familia creada. Código: ${code}`)
        } catch (error: any) {
            console.error('Error creating family:', error)
            alert('Error: ' + error.message)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('¿Eliminar familia? Esta acción borrará sus reservas.')) return
        try {
            const { error } = await supabase.from('families').delete().eq('id', id)
            if (error) throw error
            setFamilies(families.filter(f => f.id !== id))
        } catch (error) {
            alert('Error al eliminar')
        }
    }

    const downloadQR = (family: Family) => {
        const canvas = document.getElementById(`qr-${family.id}`) as HTMLCanvasElement
        if (!canvas) return

        const pngUrl = canvas.toDataURL('image/png')
        const downloadLink = document.createElement('a')
        downloadLink.href = pngUrl
        downloadLink.download = `qr-${family.apellido_paterno}-${family.unique_code}.png`
        document.body.appendChild(downloadLink)
        downloadLink.click()
        document.body.removeChild(downloadLink)
    }

    const filteredFamilies = families.filter(f =>
        f.apellido_paterno.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.unique_code.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (loading) return <div className="text-center p-8">Cargando familias...</div>

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Gestionar Familias</h2>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="bg-pastel-purple hover:bg-purple-300 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                    <Plus size={18} /> Nueva Familia
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleCreate} className="mb-8 p-4 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <input
                            placeholder="Apellido Paterno"
                            required
                            value={newFamily.apellido_paterno}
                            onChange={e => setNewFamily({ ...newFamily, apellido_paterno: e.target.value })}
                            className="px-4 py-2 border rounded-lg"
                        />
                        <input
                            placeholder="Apellido Materno"
                            required
                            value={newFamily.apellido_materno}
                            onChange={e => setNewFamily({ ...newFamily, apellido_materno: e.target.value })}
                            className="px-4 py-2 border rounded-lg"
                        />
                        <input
                            placeholder="Email"
                            type="email"
                            value={newFamily.email}
                            onChange={e => setNewFamily({ ...newFamily, email: e.target.value })}
                            className="px-4 py-2 border rounded-lg"
                        />
                        <input
                            placeholder="Integrantes"
                            type="number"
                            min="1"
                            required
                            value={newFamily.integrantes}
                            onChange={e => setNewFamily({ ...newFamily, integrantes: parseInt(e.target.value) })}
                            className="px-4 py-2 border rounded-lg"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1 text-gray-500">Cancelar</button>
                        <button type="submit" className="bg-pastel-purple text-white px-4 py-1 rounded-lg">Guardar</button>
                    </div>
                </form>
            )}

            <div className="mb-4 relative">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input
                    placeholder="Buscar por apellido o código..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-pastel-purple"
                />
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="border-b border-gray-100 text-gray-500 text-sm">
                            <th className="pb-3 pl-2">Familia</th>
                            <th className="pb-3">Código</th>
                            <th className="pb-3">Integrantes</th>
                            <th className="pb-3">QR</th>
                            <th className="pb-3 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {filteredFamilies.map((family) => (
                            <tr key={family.id} className="hover:bg-gray-50 transition-colors">
                                <td className="py-4 pl-2 font-medium">
                                    {family.apellido_paterno} {family.apellido_materno}
                                    <div className="text-xs text-gray-500 font-normal">{family.email}</div>
                                </td>
                                <td className="py-4 font-mono text-sm bg-gray-50 px-2 rounded w-fit">{family.unique_code}</td>
                                <td className="py-4 text-center">{family.integrantes}</td>
                                <td className="py-4">
                                    <div className="flex items-center gap-2">
                                        <QRCodeCanvas
                                            id={`qr-${family.id}`}
                                            value={family.unique_code}
                                            size={40}
                                            level={"H"}
                                        />
                                        <button onClick={() => downloadQR(family)} className="text-gray-400 hover:text-gray-600" title="Descargar QR">
                                            <Download size={16} />
                                        </button>
                                    </div>
                                </td>
                                <td className="py-4 text-right">
                                    <button onClick={() => handleDelete(family.id)} className="text-red-400 hover:text-red-600">
                                        <Trash size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
