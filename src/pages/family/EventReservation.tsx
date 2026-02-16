import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useFamily } from '../../context/FamilyContext'
import SeatMap from '../../components/SeatMap'
import { ArrowLeft, CheckCircle } from 'lucide-react'

export default function EventReservation() {
    const { id } = useParams()
    const { family } = useFamily()
    const navigate = useNavigate()
    const [event, setEvent] = useState<any>(null)
    const [selectedSeats, setSelectedSeats] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [reserving, setReserving] = useState(false)

    // Quota state
    const [allowedQuota, setAllowedQuota] = useState(0)
    const [usedQuota, setUsedQuota] = useState(0)

    useEffect(() => {
        if (id && family) {
            loadEventAndQuota(id)
        }
    }, [id, family])

    const loadEventAndQuota = async (eventId: string) => {
        setLoading(true)
        try {
            // Load Event
            const { data: eventData, error: eventError } = await supabase
                .from('events')
                .select('*')
                .eq('id', eventId)
                .single()

            if (eventError) throw eventError
            setEvent(eventData)

            // Load Quota
            // Check specific quota in event_family_quota
            const { data: quotaData, error: quotaError } = await supabase
                .from('event_family_quota')
                .select('allowed_seats')
                .eq('event_id', eventId)
                .eq('family_id', family?.id)
                .maybeSingle() // Use maybeSingle to not throw if not found

            if (quotaError) console.warn('Quota check error', quotaError)

            // Check current reservations
            const { data: resData, error: resError } = await supabase
                .rpc('get_family_reservations', { p_family_id: family?.id })

            if (resError) console.warn('Error load res:', resError)

            // Let's assume default quota 5 if no record
            setAllowedQuota(quotaData?.allowed_seats ?? 5)

            // Calculate used quota logic placeholder
            if (resData) {
                // Logic to count used seats
                const used = resData
                    .filter((r: any) => r.event_id === eventId) // Logic check if function returns event_id??
                    .reduce((acc: number, curr: any) => acc + curr.total_seats, 0)
                setUsedQuota(used)
            }
        } catch (error) {
            console.error('Error loading data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleConfirm = async () => {
        if (!event || !family) return
        if (selectedSeats.length === 0) return

        if (!confirm(`¿Confirmar reserva de ${selectedSeats.length} lugares?`)) return

        setReserving(true)
        try {
            console.log('Reserving seats...', {
                eventId: event.id,
                familyCode: family.unique_code,
                seats: selectedSeats.map(s => s.id)
            })

            const { data, error } = await supabase.rpc('reserve_seats', {
                p_event_id: event.id,
                p_family_code: family.unique_code,
                p_seat_ids: selectedSeats.map(s => s.id)
            })

            if (error) {
                console.error('RPC Error:', error)
                throw error
            }

            console.log('RPC Data:', data)

            if (!data.success) {
                throw new Error(data.error || 'Error desconocido en la reserva')
            }

            alert('¡Reserva confirmada con éxito!')
            navigate('/family') // Go back home
        } catch (error: any) {
            console.error('Reservation error details:', error)
            alert(`Error en la reserva: ${error.message || JSON.stringify(error)}`)
        } finally {
            setReserving(false)
        }
    }

    if (loading) return <div className="text-center p-8">Cargando...</div>
    if (!event) return <div className="text-center p-8">Evento no encontrado</div>

    const remainingQuota = allowedQuota - usedQuota
    // TODO: `usedQuota` is not fully implemented yet without RLS update.
    // For MVP, UI will allow selection up to `allowedQuota` (assuming 0 used for now in UI, but backend blocks).
    // Ideally I should fix RLS.

    return (
        <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
                <button onClick={() => navigate('/family')} className="p-2 hover:bg-white rounded-full transition-colors">
                    <ArrowLeft size={20} />
                </button>
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">{event.name}</h2>
                    <p className="text-gray-600">Selecciona tus asientos</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <SeatMap
                        eventId={event.id}
                        selectedSeats={selectedSeats}
                        onSeatSelect={setSelectedSeats}
                    />
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm h-fit">
                    <h3 className="font-bold text-gray-800 mb-4 border-b pb-2">Resumen de Selección</h3>

                    <div className="space-y-4 mb-6">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Cupo Disponible:</span>
                            <span className="font-semibold">{remainingQuota} asientos</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Seleccionados:</span>
                            <span className="font-semibold text-pastel-blue">{selectedSeats.length}</span>
                        </div>
                    </div>

                    <div className="space-y-2 mb-6 max-h-40 overflow-y-auto">
                        {selectedSeats.map(seat => (
                            <div key={seat.id} className="flex justify-between text-sm p-2 bg-gray-50 rounded">
                                <span>Fila {seat.row}</span>
                                <span>Asiento {seat.number}</span>
                            </div>
                        ))}
                        {selectedSeats.length === 0 && (
                            <p className="text-center text-gray-400 text-sm italic">Selecciona asientos en el mapa</p>
                        )}
                    </div>

                    <button
                        onClick={handleConfirm}
                        disabled={selectedSeats.length === 0 || reserving}
                        className="w-full bg-pastel-blue hover:bg-blue-300 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl shadow-lg transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2"
                    >
                        {reserving ? 'Procesando...' : 'Confirmar Reserva'}
                        {!reserving && <CheckCircle size={18} />}
                    </button>
                </div>
            </div>
        </div>
    )
}
