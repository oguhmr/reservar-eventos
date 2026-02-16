import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Calendar, MapPin, ArrowRight } from 'lucide-react'

type Event = {
    id: string
    name: string
    event_date: string
    location: string
    description: string
}

export default function EventSelection() {
    const [events, setEvents] = useState<Event[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchEvents()
    }, [])

    const fetchEvents = async () => {
        try {
            // Only fetch active events
            const { data, error } = await supabase
                .from('events')
                .select('*')
                .eq('is_active', true)
                .gte('event_date', new Date().toISOString()) // Future events only
                .order('event_date', { ascending: true })

            if (error) throw error
            setEvents(data || [])
        } catch (error) {
            console.error('Error loading events:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return <div className="text-center p-8 text-gray-500">Cargando eventos disponibles...</div>

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Eventos Disponibles</h2>

            {events.length === 0 ? (
                <div className="bg-white p-8 rounded-xl shadow-sm text-center">
                    <p className="text-gray-500">No hay eventos activos en este momento.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {events.map(event => (
                        <div key={event.id} className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden border border-gray-100">
                            <div className="p-6">
                                <h3 className="text-xl font-bold text-gray-800 mb-2">{event.name}</h3>
                                <div className="space-y-2 mb-4 text-gray-600">
                                    <div className="flex items-center gap-2 text-sm">
                                        <Calendar size={16} className="text-pastel-blue" />
                                        {format(new Date(event.event_date), 'PPP', { locale: es })}
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <MapPin size={16} className="text-pastel-purple" />
                                        {event.location}
                                    </div>
                                </div>
                                <p className="text-gray-500 text-sm mb-6 line-clamp-2">
                                    {event.description}
                                </p>
                                <Link
                                    to={`/family/event/${event.id}`}
                                    className="block w-full text-center bg-pastel-blue hover:bg-blue-300 text-white font-semibold py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                                >
                                    Seleccionar Asientos <ArrowRight size={16} />
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
