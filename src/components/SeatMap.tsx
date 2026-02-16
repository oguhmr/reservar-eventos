import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { cn } from '../lib/utils'

type Seat = {
    id: string
    row: string
    number: number
    x_position: number
    y_position: number
    status: 'available' | 'reserved'
    reserved_by?: string | null // For admin view or logic
}

type SeatMapProps = {
    eventId: string
    onSeatSelect: (seats: Seat[]) => void
    selectedSeats: Seat[]
    readOnly?: boolean
    refreshTrigger?: number // Simple way to force refresh
}

export default function SeatMap({ eventId, onSeatSelect, selectedSeats, readOnly = false, refreshTrigger }: SeatMapProps) {
    const [seats, setSeats] = useState<Seat[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadSeats()
    }, [eventId, refreshTrigger])

    const loadSeats = async () => {
        setLoading(true)
        const { data, error } = await supabase
            .from('seats')
            .select('*')
            .eq('event_id', eventId)
            .order('row', { ascending: true })
            .order('number', { ascending: true })

        if (data) {
            setSeats(data as Seat[])
        }
        setLoading(false)
    }

    const handleSeatClick = (seat: Seat) => {
        if (readOnly) return
        if (seat.status !== 'available') return

        const isSelected = selectedSeats.find(s => s.id === seat.id)
        if (isSelected) {
            onSeatSelect(selectedSeats.filter(s => s.id !== seat.id))
        } else {
            onSeatSelect([...selectedSeats, seat])
        }
    }

    // Calculate container dimensions based on max x/y
    const maxX = Math.max(...seats.map(s => s.x_position), 0) + 60
    const maxY = Math.max(...seats.map(s => s.y_position), 0) + 60

    if (loading) return <div className="text-center p-8 text-gray-500">Cargando mapa...</div>

    return (
        <div className="overflow-auto border rounded-lg bg-gray-50 p-8 shadow-inner min-h-[400px]">
            <div
                className="relative mx-auto bg-white shadow-sm rounded-lg"
                style={{ width: maxX, height: maxY }}
            >
                {/* Stage/Screen Indicator */}
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-1/2 h-8 bg-gray-200 rounded-b-lg flex items-center justify-center text-gray-500 text-sm font-medium">
                    ESCENARIO
                </div>

                {seats.map(seat => {
                    const isSelected = selectedSeats.find(s => s.id === seat.id)
                    const isReserved = seat.status === 'reserved'

                    return (
                        <button
                            key={seat.id}
                            onClick={() => handleSeatClick(seat)}
                            disabled={readOnly || isReserved}
                            className={cn(
                                "absolute w-8 h-8 rounded-t-lg transition-all transform hover:scale-110 flex items-center justify-center text-[10px] font-bold shadow-sm",
                                isReserved ? "bg-gray-300 text-gray-500 cursor-not-allowed" :
                                    isSelected ? "bg-pastel-blue text-white ring-2 ring-pastel-blue ring-offset-1" :
                                        "bg-pastel-green hover:bg-green-200 text-green-800"
                            )}
                            style={{
                                left: seat.x_position + 10, // offset
                                top: seat.y_position + 60 // offset for stage
                            }}
                            title={`Fila ${seat.row} - Asiento ${seat.number}`}
                        >
                            {seat.row}{seat.number}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
