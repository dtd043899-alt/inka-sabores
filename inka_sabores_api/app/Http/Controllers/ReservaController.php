<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Reserva;
use App\Models\Cliente;
use App\Models\Bloqueo;

class ReservaController extends Controller
{
    // LISTAR reservas (usa el procedimiento almacenado)
    public function index()
    {
        $reservas = DB::select('CALL sp_listar_reservas()');
        return response()->json($reservas, 200);
    }

    // Reglas de validación comunes para registrar y editar
    private function reglas()
    {
        return [
            'nombre'   => 'required|string|max:150',
            'telefono' => 'required|string|max:20',
            'email'    => 'required|email|max:100',
            'idmesa'   => 'required|integer|exists:mesa,idmesa',
            'fecha'    => 'required|date',
            'hora'     => 'required|string|max:5',
            'personas' => 'required|string|max:20'
        ];
    }

    // Verifica que la mesa no esté ocupada ni bloqueada en esa fecha y hora
    private function mesaOcupada($idmesa, $fecha, $hora, $idreservaActual = null)
    {
        $ocupada = Reserva::where('idmesa', $idmesa)
            ->where('fecha', $fecha)
            ->where('hora', $hora)
            ->where('estado', '!=', 'Cancelada')
            ->where('idreserva', '!=', $idreservaActual ?? 0)
            ->count();

        $bloqueada = Bloqueo::where('idmesa', $idmesa)
            ->where('fecha', $fecha)
            ->count();

        return $ocupada > 0 || $bloqueada > 0;
    }

    // Busca el cliente por correo; si no existe lo registra
    private function obtenerCliente(Request $request)
    {
        $cliente = Cliente::where('correo', $request->email)->first();

        if (!$cliente) {
            $cliente = Cliente::create([
                'nombres'  => $request->nombre,
                'telefono' => $request->telefono,
                'correo'   => $request->email
            ]);
        } else {
            $cliente->update([
                'nombres'  => $request->nombre,
                'telefono' => $request->telefono
            ]);
        }

        return $cliente;
    }

    // REGISTRAR una reserva
    public function store(Request $request)
    {
        try {
            $request->validate($this->reglas());

            if ($this->mesaOcupada($request->idmesa, $request->fecha, $request->hora)) {
                return response()->json([
                    'success' => false,
                    'message' => 'La mesa ya está ocupada o bloqueada en ese horario'
                ], 409);
            }

            $cliente = $this->obtenerCliente($request);

            $reserva = Reserva::create([
                'idcliente'     => $cliente->idcliente,
                'idmesa'        => $request->idmesa,
                'fecha'         => $request->fecha,
                'hora'          => $request->hora,
                'personas'      => $request->personas,
                'notas'         => $request->notas,
                'estado'        => $request->estado ?? 'Pendiente de validación',
                'mediopago'     => $request->medioPago,
                'nrooperacion'  => $request->nroOperacion,
                'montogarantia' => $request->montoGarantia ?? 100
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Reserva registrada correctamente',
                'data'    => $reserva
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors'  => $e->errors(),
                'message' => 'Errores de validación'
            ], 422);
        }
    }

    // OBTENER una reserva por id
    public function show($id)
    {
        $reserva = Reserva::find($id);

        if (!$reserva) {
            return response()->json(['message' => 'Reserva no encontrada'], 404);
        }

        return response()->json($reserva, 200);
    }

    // ACTUALIZAR una reserva (datos completos)
    public function update(Request $request, $id)
    {
        $reserva = Reserva::find($id);

        if (!$reserva) {
            return response()->json(['message' => 'Reserva no encontrada'], 404);
        }

        try {
            $request->validate($this->reglas());

            $estado = $request->estado ?? $reserva->estado;

            if ($estado != 'Cancelada' && $this->mesaOcupada($request->idmesa, $request->fecha, $request->hora, $id)) {
                return response()->json([
                    'success' => false,
                    'message' => 'La mesa ya está ocupada o bloqueada en ese horario'
                ], 409);
            }

            $cliente = $this->obtenerCliente($request);

            $reserva->update([
                'idcliente'     => $cliente->idcliente,
                'idmesa'        => $request->idmesa,
                'fecha'         => $request->fecha,
                'hora'          => $request->hora,
                'personas'      => $request->personas,
                'notas'         => $request->notas,
                'estado'        => $estado,
                'mediopago'     => $request->medioPago,
                'nrooperacion'  => $request->nroOperacion,
                'montogarantia' => $request->montoGarantia ?? $reserva->montogarantia
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Reserva actualizada correctamente'
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors'  => $e->errors(),
                'message' => 'Errores de validación'
            ], 422);
        }
    }

    // CAMBIAR solo el estado (aprobar pago, rechazar, en mesa, etc.)
    public function cambiarEstado(Request $request, $id)
    {
        $reserva = Reserva::find($id);

        if (!$reserva) {
            return response()->json(['message' => 'Reserva no encontrada'], 404);
        }

        $request->validate([
            'estado' => 'required|in:Pendiente de validación,Confirmada,En Mesa,Finalizada,Cancelada,Pago rechazado'
        ]);

        $reserva->update(['estado' => $request->estado]);

        return response()->json(['message' => 'Estado actualizado a ' . $request->estado], 200);
    }

    // ELIMINAR una reserva
    public function destroy($id)
    {
        $reserva = Reserva::find($id);

        if (!$reserva) {
            return response()->json(['message' => 'Reserva no encontrada'], 404);
        }

        $reserva->delete();

        return response()->json(['message' => 'Reserva eliminada correctamente'], 200);
    }
}
