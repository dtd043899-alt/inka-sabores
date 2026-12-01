<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Bloqueo extends Model
{
    protected $table = 'bloqueo';
    protected $primaryKey = 'idbloqueo';
    public $timestamps = false;
    protected $fillable = [
        'idmesa',
        'fecha',
        'motivo'
    ];
}
