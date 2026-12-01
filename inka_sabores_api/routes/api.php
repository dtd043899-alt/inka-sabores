<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\MesaController;
use App\Http\Controllers\PlatoController;
use App\Http\Controllers\ReservaController;
use App\Http\Controllers\BloqueoController;

// RUTAS PARA LA CLASE MESAS (CRUD)
Route::get('/mesas', [MesaController::class, 'index']);          // Listar
Route::post('/mesas', [MesaController::class, 'store']);         // Registrar
Route::get('/mesas/{id}', [MesaController::class, 'show']);      // Obtener datos
Route::put('/mesas/{id}', [MesaController::class, 'update']);    // Actualizar
Route::delete('/mesas/{id}', [MesaController::class, 'destroy']); // Eliminar

// RUTAS PARA LA CLASE PLATOS (CRUD)
Route::get('/platos', [PlatoController::class, 'index']);
Route::post('/platos', [PlatoController::class, 'store']);
Route::get('/platos/{id}', [PlatoController::class, 'show']);
Route::put('/platos/{id}', [PlatoController::class, 'update']);
Route::delete('/platos/{id}', [PlatoController::class, 'destroy']);

// RUTAS PARA LA CLASE RESERVAS (CRUD + cambio de estado)
Route::get('/reservas', [ReservaController::class, 'index']);
Route::post('/reservas', [ReservaController::class, 'store']);
Route::get('/reservas/{id}', [ReservaController::class, 'show']);
Route::put('/reservas/{id}', [ReservaController::class, 'update']);
Route::put('/reservas/{id}/estado', [ReservaController::class, 'cambiarEstado']);
Route::delete('/reservas/{id}', [ReservaController::class, 'destroy']);

// RUTAS PARA LOS BLOQUEOS DE MESA (incidentes)
Route::get('/bloqueos', [BloqueoController::class, 'index']);
Route::post('/bloqueos', [BloqueoController::class, 'store']);
Route::delete('/bloqueos/{id}', [BloqueoController::class, 'destroy']);

Route::get('/test', function () {
    return 'api inka sabores funcionando';
});
