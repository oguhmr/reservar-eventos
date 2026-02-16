import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Plus, Edit, Trash, Calendar } from 'lucide-react'

type Event = {
    id: string
    name: string
    event_date: string
    location: string
    total_seats: number
    is_active: boolean
}

export default function AdminEvents() {
    const [events, setEvents] = useState<Event[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchEvents()
    }, [])

    const fetchEvents = async () => {
        try {
            const { data, error } = await supabase
                .from('events')
                .select('*')
                .order('event_date', { ascending: true })

            if (error) throw error
            setEvents(data || [])
        } catch (error) {
            console.error('Error loading events:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('¿Estás seguro de eliminar este evento?')) return

        try {
            const { error } = await supabase.from('events').delete().eq('id', id)
            if (error) throw error
            setEvents(events.filter(e => e.id !== id))
        } catch (error) {
            console.error('Error deleting event:', error)
            alert('Error al eliminar evento')
        }
    }

    if (loading) return <div className="p-8 text-center text-gray-500">Cargando eventos...</div>

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Gestionar Eventos</h2>
                <Link
                    to="/admin/events/new"
                    className="bg-pastel-blue hover:bg-blue-300 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                    <Plus size={18} /> Nuevo Evento
                </Link>
            </div>

            {events.length === 0 ? (
                <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-lg">
                    <Calendar size={48} className="mx-auto mb-4 opacity-50" />
                    <p>No hay eventos registrados.</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-gray-100 text-gray-500 text-sm">
                                <th className="pb-3 pl-2">Nombre</th>
                                <th className="pb-3">Fecha</th>
                                <th className="pb-3">Ubicación</th>
                                <th className="pb-3">Cupo Total</th>
                                <th className="pb-3">Estado</th>
                                <th className="pb-3 pr-2 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {events.map((event) => (
                                <tr key={event.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="py-4 pl-2 font-medium">{event.name}</td>
                                    <td className="py-4 text-gray-600">
                                        {format(new Date(event.event_date), 'PPP', { locale: es })}
                                    </td>
                                    <td className="py-4 text-gray-600">{event.location}</td>
                                    <td className="py-4 text-gray-600">{event.total_seats}</td>
                                    <td className="py-4">
                                        <span className={`px-2 py-1 rounded-full text-xs ${event.is_active
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-gray-100 text-gray-600'
                                            }`}>
                                            {event.is_active ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td className="py-4 pr-2 text-right">
                                        <div className="flex justify-end gap-2">
                                            <Link
                                                to={`/admin/events/${event.id}`}
                                                className="p-1 text-pastel-blue hover:bg-blue-50 rounded"
                                            >
                                                <Edit size={18} />
                                            </Link>
                                            <button
                                                onClick={() => handleDelete(event.id)}
                                                className="p-1 text-red-400 hover:bg-red-50 rounded"
                                            >
                                                <Trash size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
