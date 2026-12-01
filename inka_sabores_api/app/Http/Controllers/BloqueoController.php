<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Bloqueo;
use App\Models\Reserva;

class BloqueoController extends Controller
{
    // LISTAR bloqueos (usa el procedimiento almacenado)
    public function index()
    {
        $bloqueos = DB::select('CALL sp_listar_bloqueos()');
        return response()->json($bloqueos, 200);
    }

    // REGISTRAR un bloqueo (incidente) y, si se pide, cancelar las reservas de ese día
    public function store(Request $request)
    {
        try {
            $request->validate([
                'idmesa' => 'required|integer|exists:mesa,idmesa',
                'fecha'  => 'required|date',
                'motivo' => 'required|string|max:200'
            ]);

            $bloqueo = Bloqueo::create([
                'idmesa' => $request->idmesa,
                'fecha'  => $request->fecha,
                'motivo' => $request->motivo
            ]);

            $canceladas = 0;

            if ($request->cancelarReservas) {
                $canceladas = Reserva::where('idmesa', $request->idmesa)
                    ->where('fecha', $request->fecha)
                    ->where('estado', '!=', 'Cancelada')
                    ->update([
                        'estado' => 'Cancelada',
                        'notas'  => 'Cancelada por incidente: ' . $request->motivo
                    ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Mesa bloqueada. Reservas canceladas: ' . $canceladas,
                'data'    => $bloqueo
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors'  => $e->errors(),
                'message' => 'Errores de validación'
            ], 422);
        }
    }

    // ELIMINAR un bloqueo (rehabilitar la mesa)
    public function destroy($id)
    {
        $bloqueo = Bloqueo::find($id);

        if (!$bloqueo) {
            return response()->json(['message' => 'Bloqueo no encontrado'], 404);
        }

        $bloqueo->delete();

        return response()->json(['message' => 'Mesa rehabilitada correctamente'], 200);
    }
}
