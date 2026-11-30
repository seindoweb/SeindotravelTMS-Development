<?php

namespace App\Http\Controllers\Pages\Users;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Systems\TriadIdMask;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;
use Illuminate\Validation\ValidationException;
use Throwable;

class AdministratorsController extends Controller
{
    /**
     * index
     *
     * @return void
     */
    public function index()
    {
        return Inertia::render('User/Administrators/Index');
    }

    /**
     * dataList
     *
     * @param Request $request
     * @return void
     */
    public function dataList(Request $request)
    {
        try {
            $search = $request->input('search');
            $admins = User::has('roles')
                ->with('roles')
                ->when($search, function ($query, $search) {
                    $query->where(function ($q) use ($search) {
                        $q->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
                })
                ->paginate(10)
                ->withQueryString();

            return response()->json([
                'status' => 'success',
                'results' => $admins,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'errors' => $e->errors(),
            ], 422);
        } catch (Throwable $e) {
            // Fallback jika terjadi error lain di server/database
            return response()->json([
                'status' => 'error',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    /**
     * dataRole
     *
     * @param Request $request
     * @return void
     */
    public function dataRole(Request $request)
    {
        $roles = Role::get();

        return response()->json($roles);
    }

    /**
     * dataStore
     *
     * @param Request $request
     * @return void
     */
    public function dataStore(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'unique:users,email'],
            'roles' => ['array'],
            'roles.*' => ['required', 'exists:roles,id'],
        ]);

        DB::transaction(function () use ($validated) {
            $user = User::where('email', $validated['email'])->firstOrFail();

            $roles = Role::whereIn('id', $validated['roles'] ?? [])
                ->where('guard_name', 'web')
                ->get();

            $user->syncRoles($roles);
        });

        return redirect()
            ->route('user.administrators.index')
            ->with('success', 'Transaction payload received successfully!');
    }

    public function dataUpdate(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'unique:users,email'],
            'roles' => ['array'],
            'roles.*' => ['required', 'exists:roles,id'],
        ]);

        DB::transaction(function () use ($validated) {
            $user = User::query()->where('email', $validated['email'])->firstOrFail();

            // Ambil role sesuai guard 'web' (jika roles kosong/tidak dicentang semua, otomatis jadi array kosong)
            $roles = Role::whereIn('id', $validated['roles'] ?? [])
                ->where('guard_name', 'web')
                ->get();

            // Sinkronkan role baru (menghapus role lama yang tidak dipilih)
            $user->syncRoles($roles);
        });

        return redirect()
            ->route('user.administrators.index')
            ->with('success', 'User roles updated successfully!');
    }

    /**
     * dataDetails
     *
     * @param Request $request
     * @return void
     */
    public function dataDetails(Request $request)
    {
        try {
            $validated = $request->validate([
                'key' => ['required', 'string',  function ($attribute, $value, $fail) {
                    $id = TriadIdMask::decode($value);

                    // Jika gagal decode (hasilnya null/false/kosong) atau ID tidak ada di tabel users
                    if (!$id || !User::where('id', $id)->exists()) {
                        $fail('The key user is invalid or could not be found.');
                    }
                }],
            ]);

            $user = User::findOrFail(TriadIdMask::decode($validated['key']));

            return response()->json([
                'status' => 'success',
                'results' => $user,
            ], 200);
        } catch (ValidationException $e) {
            // Mengembalikan error validasi (termasuk error dari TriadIdMask) sebagai JSON 422
            return response()->json([
                'status' => 'error',
                'errors' => $e->errors(),
            ], 422);
        } catch (Throwable $e) {
            // Fallback jika terjadi error lain di server/database
            return response()->json([
                'status' => 'error',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }
}
