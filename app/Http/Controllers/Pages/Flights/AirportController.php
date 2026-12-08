<?php

namespace App\Http\Controllers\Pages\Flights;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AirportController extends Controller
{
    /**
     * index
     *
     * @return void
     */
    public function index(Request $request)
    {
        return Inertia::render('Flight/Airports/Index', []);
    }

    /**
     * create
     */
    public function create()
    {
        return Inertia::render('Flight/Airports/Create');
    }

    /**
     * edit
     */
    public function edit(string|int $key)
    {
        return Inertia::render('Flight/Airports/Edit', [
            'airportKey' => (int) $key,
        ]);
    }
}
