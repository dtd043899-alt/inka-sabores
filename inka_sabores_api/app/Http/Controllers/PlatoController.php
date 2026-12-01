<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Plato;

class PlatoController extends Controller
{
    // LISTAR la carta
    public function index()
    {
        $platos = Plato::orderBy('categoria')->get();
        return response()->json($platos, 200);
    }

    // REGISTRAR un plato
    public function store(Request $request)
    {
        try {
            $request->validate([
                'nombreplato' => 'required|string|max:100|unique:plato,nombreplato',
                'descripcion' => 'required|string|max:255',
                'categoria'   => 'required|string|max:50',
                'precio'      => 'required|numeric|min:1',
                'imagen'      => 'required|string|max:255'
            ]);

            $plato = Plato::create([
                'nombreplato' => $request->nombreplato,
                'descripcion' => $request->descripcion,
                'categoria'   => $request->categoria,
                'precio'      => $request->precio,
                'imagen'      => $request->imagen,
                'estadoplato' => 1
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Plato registrado correctamente',
                'data'    => $plato
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors'  => $e->errors(),
                'message' => 'Errores de validación'
            ], 422);
        }
    }

    // OBTENER un plato por id
    public function show($id)
    {
        $plato = Plato::find($id);

        if (!$plato) {
            return response()->json(['message' => 'Plato no encontrado'], 404);
        }

        return response()->json($plato, 200);
    }

    // ACTUALIZAR un plato
    public function update(Request $request, $id)
    {
        $plato = Plato::find($id);

        if (!$plato) {
            return response()->json(['message' => 'Plato no encontrado'], 404);
        }

        try {
            $request->validate([
                'nombreplato' => 'required|string|max:100|unique:plato,nombreplato,' . $id . ',idplato',
                'descripcion' => 'required|string|max:255',
                'categoria'   => 'required|string|max:50',
                'precio'      => 'required|numeric|min:1',
                'imagen'      => 'required|string|max:255',
                'estadoplato' => 'required|in:0,1'
            ]);

            $plato->update($request->only(['nombreplato', 'descripcion', 'categoria', 'precio', 'imagen', 'estadoplato']));

            return response()->json([
                'success' => true,
                'message' => 'Plato actualizado correctamente',
                'data'    => $plato
            ], 200);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'errors'  => $e->errors(),
                'message' => 'Errores de validación'
            ], 422);
        }
    }

    // ELIMINAR un plato
    public function destroy($id)
    {
        $plato = Plato::find($id);

        if (!$plato) {
            return response()->json(['message' => 'Plato no encontrado'], 404);
        }

        $plato->delete();

        return response()->json(['message' => 'Plato eliminado correctamente'], 200);
    }
}
