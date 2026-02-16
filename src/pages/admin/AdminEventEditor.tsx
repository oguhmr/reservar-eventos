import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Save, ArrowLeft, Grid } from 'lucide-react'

export default function AdminEventEditor() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [loading, setLoading] = useState(false)
    const isNew = !id || id === 'new'

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        event_date: '',
        start_validity: '',
        end_validity: '',
        location: '',
        total_seats: 0,
        is_active: true
    })

    // Seat generation config
    const [gridConfig, setGridConfig] = useState({ rows: 10, cols: 10 })

    useEffect(() => {
        if (!isNew && id) {
            loadEvent(id)
        }
    }, [id])

    const loadEvent = async (eventId: string) => {
        setLoading(true)
        const { data, error } = await supabase.from('events').select('*').eq('id', eventId).single()
        if (data) {
            setFormData({
                name: data.name,
                description: data.description || '',
                event_date: data.event_date,
                start_validity: data.start_validity ? data.start_validity.slice(0, 16) : '',
                end_validity: data.end_validity ? data.end_validity.slice(0, 16) : '',
                location: data.location,
                total_seats: data.total_seats,
                is_active: data.is_active
            })
        }
        setLoading(false)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            let eventId = id

            if (isNew) {
                const { data, error: insertError } = await supabase.from('events').insert([formData]).select().single()
                if (insertError) throw insertError
                eventId = data.id

                // Generate seats if new and we have an ID
                if (eventId) {
                    await generateSeats(eventId, gridConfig.rows, gridConfig.cols)
                }
            } else {
                const { error: updateError } = await supabase.from('events').update(formData).eq('id', id)
                if (updateError) throw updateError
            }

            navigate('/admin/events')
        } catch (error: any) {
            console.error('Error saving event:', error)
            alert('Error: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const generateSeats = async (eventId: string, rows: number, cols: number) => {
        const seats = []
        const rowLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

        // Simple deletion of existing seats if re-generating (only for new events usually, but safe to implement)
        // await supabase.from('seats').delete().eq('event_id', eventId)

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const rowLabel = rowLabels[r % 26] // Support more than 26 rows later if needed
                seats.push({
                    event_id: eventId,
                    row: rowLabel + (Math.floor(r / 26) > 0 ? Math.floor(r / 26) : ''),
                    number: c + 1,
                    x_position: c * 50, // 50px spacing
                    y_position: r * 50,
                    status: 'available'
                })
            }
        }

        const { error } = await supabase.from('seats').insert(seats)
        if (error) throw error
    }

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm max-w-2xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
                <button onClick={() => navigate('/admin/events')} className="p-2 hover:bg-gray-100 rounded-full">
                    <ArrowLeft size={20} />
                </button>
                <h2 className="text-2xl font-bold text-gray-800">{isNew ? 'Nuevo Evento' : 'Editar Evento'}</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Evento</label>
                        <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-pastel-blue outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                        <input
                            type="date"
                            required
                            value={formData.event_date}
                            onChange={e => setFormData({ ...formData, event_date: e.target.value })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-pastel-blue outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                    <textarea
                        value={formData.description}
                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-pastel-blue outline-none"
                        rows={3}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Inicio de Validez</label>
                        <input
                            type="datetime-local"
                            required
                            value={formData.start_validity}
                            onChange={e => setFormData({ ...formData, start_validity: e.target.value })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-pastel-blue outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Fin de Validez</label>
                        <input
                            type="datetime-local"
                            required
                            value={formData.end_validity}
                            onChange={e => setFormData({ ...formData, end_validity: e.target.value })}
                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-pastel-blue outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ubicación</label>
                    <input
                        type="text"
                        required
                        value={formData.location}
                        onChange={e => setFormData({ ...formData, location: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-pastel-blue outline-none"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Total de Lugares</label>
                    <input
                        type="number"
                        min="1"
                        required
                        value={formData.total_seats}
                        onChange={e => setFormData({ ...formData, total_seats: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-pastel-blue outline-none"
                    />
                </div>

                {isNew && (
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <Grid size={18} /> Generar Mapa de Asientos
                        </h3>
                        <div className="flex gap-4">
                            <div>
                                <label className="block text-xs text-gray-500">Filas</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="50"
                                    value={gridConfig.rows}
                                    onChange={e => setGridConfig({ ...gridConfig, rows: parseInt(e.target.value) })}
                                    className="w-20 px-2 py-1 border rounded"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-500">Columnas</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="50"
                                    value={gridConfig.cols}
                                    onChange={e => setGridConfig({ ...gridConfig, cols: parseInt(e.target.value) })}
                                    className="w-20 px-2 py-1 border rounded"
                                />
                            </div>
                            <div className="flex items-end pb-1 text-sm text-gray-500">
                                Total esperados: {gridConfig.rows * gridConfig.cols} asientos
                            </div>
                        </div>
                        <p className="text-xs text-gray-400 mt-2">
                            Se generarán asientos automáticamente. Podrás editar el mapa visualmente después.
                        </p>
                    </div>
                )}

                <div className="flex justify-end gap-3 pt-4">
                    <button
                        type="button"
                        onClick={() => navigate('/admin/events')}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="bg-pastel-blue hover:bg-blue-300 text-white px-6 py-2 rounded-lg flex items-center gap-2 font-medium"
                    >
                        <Save size={18} />
                        {loading ? 'Guardando...' : 'Guardar Evento'}
                    </button>
                </div>
            </form>
        </div>
    )
}
