<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ApiToken {
    public function handle(Request $r, Closure $next) {
        $id = Cache::get('token:' . $r->bearerToken());
        $users = json_decode(DB::table('settings')->where('key', 'mbw-system-users')->value('value') ?? '[]', true);
        $user = collect($users)->first(fn ($u) => $u['id'] == $id && $u['status'] === 'Active');
        abort_unless($user, 401);
        $r->attributes->set('userName', $user['name']);
        $r->attributes->set('role', \App\Support\RoleAccess::of($user['role']));
        return $next($r);
    }
}
