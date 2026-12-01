<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Plato extends Model
{
    protected $table = 'plato';
    protected $primaryKey = 'idplato';
    public $timestamps = false;
    protected $fillable = [
        'nombreplato',
        'descripcion',
        'categoria',
        'precio',
        'imagen',
        'estadoplato'
    ];
}
