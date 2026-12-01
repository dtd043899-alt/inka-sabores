<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Mesa;
use App\Models\Reserva;

class MesaController extends Controller
{
    // LISTAR todas las mesas
    public function index()
    {
        $mesas = Mesa::orderBy('idmesa')->get();
        return response()->json($mesas, 200);
    }

    // REGISTRAR una mesa nueva
    public function store(Request $request)
    {
        try {
            $request->validate([
                'nombremesa' => 'required|string|max:20|unique:mesa,nombremesa',
                'capacidad'  => 'required|integer|min:1|max:20',
                'ubicacion'  => 'required|string|max:100',
                'estadomesa' => 'required|in:Disponible,Fuera de servicio'
            ]);

            $mesa = Mesa::create([
                'nombremesa' => $request->nombremesa,
                'capacidad'  => $request->capacidad,
                'ubicacion'  => $request->ubicacion,
                'estadomesa' => $request->estadomesa
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Mesa registrada correctamente',
                'data'    => $mesa
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors'  => $e->errors(),
                'message' => 'Errores de validación'
            ], 422);
        }
    }

    // OBTENER una mesa por id
    public function show($id)
    {
        $mesa = Mesa::find($id);

        if (!$mesa) {
            return response()->json(['message' => 'Mesa no encontrada'], 404);
        }

        return response()->json($mesa, 200);
    }

    // ACTUALIZAR una mesa
    public function update(Request $request, $id)
    {
        $mesa = Mesa::find($id);

        if (!$mesa) {
            return response()->json(['message' => 'Mesa no encontrada'], 404);
        }

        try {
            $request->validate([
                'nombremesa' => 'required|string|max:20|unique:mesa,nombremesa,' . $id . ',idmesa',
                'capacidad'  => 'required|integer|min:1|max:20',
                'ubicacion'  => 'required|string|max:100',
                'estadomesa' => 'required|in:Disponible,Fuera de servicio'
            ]);

            $mesa->update($request->only(['nombremesa', 'capacidad', 'ubicacion', 'estadomesa']));

            return response()->json([
                'success' => true,
                'message' => 'Mesa actualizada correctamente',
                'data'    => $mesa
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors'  => $e->errors(),
                'message' => 'Errores de validación'
            ], 422);
        }
    }

    // ELIMINAR una mesa (solo si no tiene reservas)
    public function destroy($id)
    {
        $mesa = Mesa::find($id);

        if (!$mesa) {
            return response()->json(['message' => 'Mesa no encontrada'], 404);
        }

        $tieneReservas = Reserva::where('idmesa', $id)->count();

        if ($tieneReservas > 0) {
            return response()->json([
                'message' => 'La mesa tiene reservas registradas. Cámbiela a "Fuera de servicio" en lugar de eliminarla.'
            ], 409);
        }

        $mesa->delete();

        return response()->json(['message' => 'Mesa eliminada correctamente'], 200);
    }
}
