<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Reserva extends Model
{
    protected $table = 'reserva';
    protected $primaryKey = 'idreserva';
    public $timestamps = false;
    protected $fillable = [
        'idcliente',
        'idmesa',
        'fecha',
        'hora',
        'personas',
        'notas',
        'estado',
        'mediopago',
        'nrooperacion',
        'montogarantia'
    ];
}
