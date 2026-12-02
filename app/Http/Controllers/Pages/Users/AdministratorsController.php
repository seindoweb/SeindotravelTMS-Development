<?php

namespace App\Http\Controllers\Pages\Users;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Systems\TriadIdMask;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;
use Throwable;

class AdministratorsController extends Controller
{
    /**
     * Display the administrators listing page.
     */
    public function index(): Response
    {
        return Inertia::render('User/Administrators/Index');
    }

    /**
     * Display the create administrator form.
     */
    public function create(): Response
    {
        return Inertia::render('User/Administrators/Create');
    }

    /**
     * Display the edit administrator form.
     */
    public function edit(string $key): Response
    {
        $id = TriadIdMask::decode($key);

        if (! $id) {
            abort(404);
        }

        $administrator = User::with(['roles.permissions', 'countries', 'states', 'cities'])
            ->findOrFail($id);

        return Inertia::render('User/Administrators/Edit', [
            'administrator' => $administrator,
        ]);
    }

    /**
     * Retrieve paginated list of administrators (users who have roles).
     */
    public function dataList(Request $request): JsonResponse
    {
        try {
            $search = $request->input('search');
            $admins = User::has('roles')
                ->with(['roles.permissions'])
                ->when($search, function ($query, $search) {
                    $query->where(function ($q) use ($search) {
                        $q->where('full_name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('tracking_code', 'like', "%{$search}%");
                    });
                })
                ->orderBy('id', 'asc')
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
            return response()->json([
                'status' => 'error',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    /**
     * Retrieve static list of available roles with permissions.
     */
    public function dataRole(Request $request): JsonResponse
    {
        $roles = Role::with('permissions')
            ->where('guard_name', 'web')
            ->orderBy('id', 'asc')
            ->get();

        return response()->json($roles);
    }

    /**
     * Search existing customers by email or full name for administrator assignment.
     */
    public function searchCustomers(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));

        $customers = User::query()
            ->with(['roles:id,name', 'countries:id,name', 'states:id,name', 'cities:id,name'])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('email', 'like', "%{$search}%")
                        ->orWhere('full_name', 'like', "%{$search}%");
                });
            })
            ->orderBy('full_name', 'asc')
            ->limit(15)
            ->get();

        return response()->json($customers);
    }

    /**
     * Assign roles to an existing customer (create administrator).
     */
    public function dataStore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'roles' => ['required', 'array', 'min:1'],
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
            ->with('success', 'Administrator roles assigned successfully!');
    }

    /**
     * Update roles for an existing administrator.
     */
    public function dataUpdate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'exists:users,email'],
            'roles' => ['nullable', 'array'],
            'roles.*' => ['required', 'exists:roles,id'],
        ]);

        DB::transaction(function () use ($validated) {
            $user = User::query()->where('email', $validated['email'])->firstOrFail();

            $roles = Role::whereIn('id', $validated['roles'] ?? [])
                ->where('guard_name', 'web')
                ->get();

            $user->syncRoles($roles);
        });

        return redirect()
            ->route('user.administrators.index')
            ->with('success', 'Administrator roles updated successfully!');
    }

    /**
     * Retrieve full administrator details by masked key.
     */
    public function dataDetails(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'key' => ['required', 'string', function ($attribute, $value, $fail) {
                    $id = TriadIdMask::decode($value);

                    if (! $id || ! User::where('id', $id)->exists()) {
                        $fail('The key user is invalid or could not be found.');
                    }
                }],
            ]);

            $user = User::with(['roles.permissions', 'countries', 'states', 'cities', 'upline'])
                ->findOrFail(TriadIdMask::decode($validated['key']));

            return response()->json([
                'status' => 'success',
                'results' => $user,
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'errors' => $e->errors(),
            ], 422);
        } catch (Throwable $e) {
            return response()->json([
                'status' => 'error',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    /**
     * Remove all roles from the administrator without deleting the user account.
     */
    public function deleteAllRoles(Request $request, string $key): JsonResponse|RedirectResponse
    {
        $id = TriadIdMask::decode($key);

        if (! $id) {
            return response()->json([
                'status' => 'error',
                'message' => 'The key user is invalid or could not be found.',
            ], 422);
        }

        $user = User::find($id);

        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'User could not be found.',
            ], 404);
        }

        $user->syncRoles([]);

        if ($request->wantsJson()) {
            return response()->json([
                'status' => 'success',
                'message' => 'All user roles removed successfully.',
            ]);
        }

        return redirect()
            ->route('user.administrators.index')
            ->with('success', 'All user roles removed successfully.');
    }
}
