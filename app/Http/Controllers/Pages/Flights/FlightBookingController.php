<?php

namespace App\Http\Controllers\Pages\Flights;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FlightBookingController extends Controller
{
    /**
     * index
     *
     * @return void
     */
    public function index(Request $request)
    {
        return Inertia::render('Flight/Bookings/Index', []);
    }

    /**
     * Search available flights using shortened GET query parameters.
     *
     * URL Example:
     *
     * ONEWAY:
     * /flight/search?t=ONEWAY&c=ECONOMY&d=0&a=1&ch=0&i=0
     * &r[0][s]=KNO&r[0][e]=DPS&r[0][dt]=2026-12-23
     *
     * ROUNDTRIP:
     * /flight/search?t=ROUNDTRIP&c=ECONOMY&d=0&a=1&ch=0&i=0
     * &r[0][s]=KNO&r[0][e]=DPS&r[0][dt]=2026-12-23
     * &r[1][s]=DPS&r[1][e]=KNO&r[1][dt]=2026-12-26
     *
     * MULTICITY:
     * /flight/search?t=MULTICITY&c=ECONOMY&d=0&a=1&ch=0&i=0
     * &r[0][s]=KNO&r[0][e]=DPS&r[0][dt]=2026-12-23
     * &r[1][s]=DPS&r[1][e]=SIN&r[1][dt]=2026-12-26
     * &r[2][s]=SIN&r[2][e]=BKK&r[2][dt]=2027-01-18
     * &r[3][s]=BKK&r[3][e]=CGK&r[3][dt]=2027-01-16
     * &r[4][s]=CGK&r[4][e]=KUL&r[4][dt]=2027-01-26
     *
     * Query Parameters:
     * - t: Flight type (ONEWAY, ROUNDTRIP, MULTICITY).
     * - c: Cabin class.
     * - d: Direct flights only (0 = false, 1 = true).
     * - ad: Number of adults.
     * - ch: Number of children.
     * - in: Number of infants.
     * - r: Flight routes, supporting a maximum of 5 sectors.
     *   - src: Source/departure airport IATA code.
     *   - dest: Destination/arrival airport IATA code.
     *   - dt: Departure date (Y-m-d).
     *
     * Sector limitations:
     * - ONEWAY: Exactly 1 sector.
     * - ROUNDTRIP: Exactly 2 sectors.
     * - MULTICITY: Minimum 2 and maximum 5 sectors.
     *
     * The shortened GET parameters are reconstructed into the original
     * flight search JSON structure for the provider.
     *
     * @param Request $request
     * @return \Inertia\Response
     */
    public function search(Request $request)
    {
        // Validate shortened GET query parameters.
        $validated = $request->validate([
            't' => ['required', 'string', 'in:ONEWAY,ROUNDTRIP,MULTICITY'],
            'c' => ['required', 'string', 'in:ECONOMY,ECONOMY_FULL,BUSINESS,FIRST,ALL'],
            'd' => ['required', 'boolean'],

            'ad' => ['required', 'integer', 'min:1'],
            'ch' => ['required', 'integer', 'min:0'],
            'in' => ['required', 'integer', 'min:0'],

            'r' => ['required', 'array', 'min:1', 'max:5'],
            'r.*.src' => ['required', 'string', 'size:3', 'alpha'],
            'r.*.dest' => ['required', 'string', 'size:3', 'alpha'],
            'r.*.dt' => ['required', 'date_format:Y-m-d'],
        ]);

        // Validate sector count based on flight type.
        $sectorCount = count($validated['r']);

        if (
            ($validated['t'] === 'ONEWAY' && $sectorCount !== 1) ||
            ($validated['t'] === 'ROUNDTRIP' && $sectorCount !== 2) ||
            ($validated['t'] === 'MULTICITY' && $sectorCount < 2)
        ) {
            return redirect()->back()->withErrors([
                'r' => 'Invalid flight type or sector count.',
            ]);
        }

        // Validate route sequence.
        foreach ($validated['r'] as $index => $route) {
            if ($index === 0) {
                continue;
            }

            $previousRoute = $validated['r'][$index - 1];

            if ($previousRoute['e'] !== $route['s']) {
                return redirect()->back()->withErrors([
                    'r' => 'Invalid flight route sequence.',
                ]);
            }
        }

        // Reconstruct shortened routes into provider sector structure.
        $sectorInfos = collect($validated['r'])
            ->map(fn($route) => [
                'src' => [
                    'code' => strtoupper($route['src']),
                ],
                'dest' => [
                    'code' => strtoupper($route['dest']),
                ],
                'date' => $route['dt'],
            ])
            ->values()
            ->toArray();

        // Reconstruct original flight search parameters.
        $params = [
            'sectorInfos' => $sectorInfos,

            'paxCount' => [
                'adt' => (string) $validated['ad'],
                'chd' => (string) $validated['ch'],
                'inf' => (string) $validated['in'],
            ],

            'class' => $validated['c'],
            'directOnly' => (bool) $validated['d'],
            'type' => $validated['t'],
        ];

        return Inertia::render('Flight/Bookings/Search', $params);
    }
}
