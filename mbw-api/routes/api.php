<?php
use App\Http\Middleware\ApiToken;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;

function setting(string $key, $default = null) {
    $v = DB::table('settings')->where('key', $key)->value('value');
    return $v === null ? $default : json_decode($v, true);
}

Route::post('/login', function (Request $r) {
    $name = '@' . ltrim(strtolower(trim($r->input('name', ''))), '@');
    $user = collect(setting('mbw-system-users', []))->first(fn ($u) => strtolower($u['username']) === $name);
    abort_unless($user && Hash::check($r->input('password', ''), $user['password']), 422, 'Wrong user ID or password.');
    abort_unless($user['status'] === 'Active', 422, 'This account is not active. Contact the admin.');
    $token = bin2hex(random_bytes(32));
    Cache::put("token:$token", $user['id'], now()->addHours(10));
    return ['token' => $token, 'id' => $user['id']];
})->middleware('throttle:10,1');

Route::middleware(ApiToken::class)->group(function () {

Route::post('/logout', function (Request $r) {
    Cache::forget('token:' . $r->bearerToken());
    return ['ok' => true];
});

Route::get('/data', fn () => [
    'customers' => Customer::orderBy('id')->get()->map->toApp(),
    // only recent rows at start; the ledger page asks page by page
    'transactions' => DB::table('transactions')
        ->where(fn ($q) => $q->where('date', '>=', now()->subDays(90)->toDateString())
            ->orWhereIn('id', DB::table('transactions')->orderByDesc('id')->limit(10)->pluck('id')))
        ->orderByDesc('id')->pluck('data')->map(fn ($d) => json_decode($d)),
    'totals' => [
        'earned' => (float) DB::table('transactions')->where('points', '>', 0)->sum('points'),
        'redeemed' => (float) abs(DB::table('transactions')->where('points', '<', 0)->where('search', 'not like', '%Expired points%')->sum('points')),
    ],
    'config' => (object) DB::table('settings')->pluck('value', 'key')->except('role-access')->map(fn ($v) => json_decode($v))->map(fn ($v, $k) => $k === 'mbw-system-users'
        ? array_map(fn ($u) => tap($u, fn ($x) => $x->password = ''), $v) : $v)->all(),
]);

Route::post('/sync', function (Request $r) {
    $r->validate([
        'customers.*.id' => 'required|integer', 'customers.*.code' => 'required',
        'customers.*.name' => 'required', 'customers.*.phone' => 'required',
        'customers.*.points' => 'numeric|min:0', 'transactions.*.id' => 'required',
    ]);
    $role = $r->attributes->get('role');
    abort_unless(in_array($role, ['Admin', 'Service Advisor']), 403);
    abort_if($role !== 'Admin' && array_diff(array_keys($r->input('config', [])), ['packages', 'usedCodes']), 403);
    abort_if(array_diff(array_keys($r->input('config', [])), ['vehicles', 'services', 'rules', 'tiers', 'packages', 'usedCodes']), 422);
    foreach ($r->input('customers', []) as $c) {
        $dup = Customer::where('phone', $c['phone'])->where('id', '!=', $c['id'])->first();
        if ($dup) abort(422, "Phone number {$c['phone']} already exists for {$dup->name} ({$dup->code}).");
        $sameCode = Customer::where('code', $c['code'])->where('id', '!=', $c['id'])->first();
        if ($sameCode) abort(422, "Customer ID {$c['code']} already exists for {$sameCode->name}.");
    }
    DB::transaction(function () use ($r) {
        Customer::destroy($r->input('deleted', []));
        foreach ($r->input('customers', []) as $c) {
            if ($r->attributes->get('role') !== 'Admin') unset($c['points'], $c['tier']);
            Customer::saveFromApp($c);
        }
        foreach ($r->input('config', []) as $k => $v)
            DB::table('settings')->updateOrInsert(['key' => $k], ['value' => json_encode($v)]);
    });
    return ['ok' => true];
});

Route::get('/transactions', function (Request $r) {
    $q = DB::table('transactions')->orderByDesc('id');
    if ($r->filled('search')) $q->where('search', 'like', '%' . addcslashes($r->query('search'), '%_\\') . '%');
    if ($r->query('type') === 'Earned') $q->where('points', '>=', 0);
    if ($r->query('type') === 'Redeemed') $q->where('points', '<', 0)->where('search', 'not like', '%Expired points%');
    $decode = fn ($x) => json_decode($x->data);
    if ($r->boolean('all')) return ['data' => $q->get(['data'])->map($decode)];
    return $q->paginate(50)->through($decode);
});

Route::post('/import', function (Request $r) {
    abort_unless($r->attributes->get('role') === 'Admin', 403, 'Only Admin can import');
    $r->validate(['file' => 'required|file|extensions:csv,txt|max:2048']);
    return ['count' => \App\Support\CustomerCsv::import($r->file('file')->getRealPath())];
});

Route::post('/redeem', function (Request $r) {
    abort_unless(in_array($r->attributes->get('role'), ['Admin', 'Service Advisor']), 403, 'Auditor cannot redeem');
    $r->validate(['customerId' => 'required|integer', 'rewardId' => 'required|integer']);
    return DB::transaction(function () use ($r) {
        $c = Customer::lockForUpdate()->findOrFail($r->customerId);
        // defaults apply until the admin saves the reward list once
        $rewards = setting('mbw-rewards', [
            ['id' => 1, 'name' => 'Service Discount', 'points' => 1000, 'status' => 'Active'],
            ['id' => 2, 'name' => 'Free Car Wash', 'points' => 2000, 'status' => 'Active'],
            ['id' => 3, 'name' => 'Oil Change Voucher', 'points' => 3500, 'status' => 'Active'],
        ]);
        $reward = collect($rewards)->firstWhere('id', $r->rewardId);
        abort_unless($reward && strtolower($reward['status']) === 'active', 422, 'Reward is not active');
        $cost = (float) $reward['points'];
        abort_if($cost <= 0 || $c->points < $cost, 422, 'Not enough points');
        $c->points -= $cost;
        $c->save();

        $row = [
            'id' => 'TX-' . strtoupper(bin2hex(random_bytes(5))),
            'customerId' => $c->id, 'customer' => $c->name,
            'description' => "Redeemed: {$reward['name']}",
            'points' => -$cost, 'type' => 'Redeem', 'by' => $r->attributes->get('userName'),
            'date' => now('Asia/Dhaka')->toDateString(),
        ];
        DB::table('transactions')->insert([
            'uid' => $row['id'], 'data' => json_encode($row),
            'date' => $row['date'], 'points' => $row['points'],
            'search' => "{$row['id']} {$row['customer']} {$row['description']} {$row['date']}",
        ]);
        return ['customer' => $c->toApp(), 'transaction' => $row];
    });
});

Route::get('/expiring', function () {
    return Cache::remember('expiring', 600, function () {
        $policy = setting('mbw-expiry-policy', ['period' => 12, 'notice' => 30]);
        $months = (int) ($policy['period'] ?? 12);
        $notice = (int) ($policy['notice'] ?? 30);
        $today = now('Asia/Dhaka');
        $from = $today->copy()->subMonths($months)->toDateString();
        $until = $today->copy()->subMonths($months)->addDays($notice)->toDateString();
        $rows = [];
        foreach (\App\Support\PointLots::build() as $id => $lots) {
            $soon = collect($lots)->filter(fn ($l) => $l['left'] > 0 && $l['date'] > $from && $l['date'] <= $until);
            $c = $soon->isEmpty() ? null : Customer::find($id);
            if (!$c) continue;
            $rows[] = [
                'id' => $c->id, 'name' => $c->name, 'phone' => $c->phone,
                'points' => min($soon->sum('left'), (float) $c->points),
                'expiresOn' => \Carbon\Carbon::parse($soon->min('date'))->addMonths($months)->toDateString(),
            ];
        }
        usort($rows, fn ($a, $b) => strcmp($a['expiresOn'], $b['expiresOn']));
        return ['notice' => $notice, 'rows' => $rows];
    });
});

Route::post('/award', function (Request $r) {
    abort_unless(in_array($r->attributes->get('role'), ['Admin', 'Service Advisor']), 403);
    $r->validate([
        'customerId' => 'required|integer', 'vehicleId' => 'required|integer',
        'serviceId' => 'required|integer', 'notes' => 'nullable|string|max:255',
    ]);
    return DB::transaction(function () use ($r) {
        $c = Customer::lockForUpdate()->findOrFail($r->customerId);
        $vehicle = collect(setting('vehicles', []))->firstWhere('id', $r->vehicleId);
        $package = collect(setting('packages', []))->first(
            fn ($p) => $p['id'] == $r->serviceId && $p['vehicleId'] == $r->vehicleId);
        $service = $package
            ? ['name' => $package['category'] . ': ' . $package['service'], 'points' => $package['points']]
            : collect(setting('services', []))->firstWhere('id', $r->serviceId);
        abort_unless($vehicle && $service, 422, 'Vehicle or service not found');

        $tiers = collect(setting('tiers', []));
        $vx = (float) ($vehicle['multiplier'] ?? 1) ?: 1;
        $tx = (float) ($tiers->firstWhere('name', $c->tier)['multiplier'] ?? 1) ?: 1;
        $points = (int) round($service['points'] * $vx * $tx);
        abort_if($points <= 0, 422, 'Points must be above zero');

        $c->points += $points;
        $c->tier = $tiers->sortByDesc('minPoints')
            ->first(fn ($t) => $c->points >= $t['minPoints'])['name'] ?? 'Silver';
        $c->save();

        $note = $r->notes ? " ({$r->notes})" : '';
        $row = [
            'id' => 'TX-' . strtoupper(bin2hex(random_bytes(5))),
            'customerId' => $c->id, 'customer' => $c->name,
            'description' => "{$service['name']} - {$vehicle['name']}{$note}",
            'points' => $points, 'type' => 'Award', 'by' => $r->attributes->get('userName'),
            'date' => now('Asia/Dhaka')->toDateString(),
        ];
        DB::table('transactions')->insert([
            'uid' => $row['id'], 'data' => json_encode($row),
            'date' => $row['date'], 'points' => $row['points'],
            'search' => "{$row['id']} {$row['customer']} {$row['description']} {$row['date']}",
        ]);
        return ['customer' => $c->toApp(), 'transaction' => $row];
    });
});

Route::post('/roles/rename', function (Request $r) {
    abort_unless($r->attributes->get('role') === 'Admin', 403);
    $r->validate(['from' => 'required|string', 'to' => 'required|string|max:40', 'roles' => 'required|array']);
    DB::transaction(function () use ($r) {
        $map = \App\Support\RoleAccess::map();
        $map[$r->to] = \App\Support\RoleAccess::of($r->from);
        unset($map[$r->from]);
        \App\Support\RoleAccess::save($map);
        $users = array_map(function ($u) use ($r) {
            if ($u['role'] === $r->from) $u['role'] = $r->to;
            return $u;
        }, setting('mbw-system-users', []));
        DB::table('settings')->updateOrInsert(['key' => 'mbw-system-users'], ['value' => json_encode($users)]);
        DB::table('settings')->updateOrInsert(['key' => 'mbw-roles'], ['value' => json_encode($r->roles)]);
    });
    return ['ok' => true];
});

Route::post('/settings', function (Request $r) {
    abort_unless($r->attributes->get('role') === 'Admin', 403);
    $data = $r->validate([
        'key' => 'required|in:mbw-system-users,mbw-rewards,mbw-expiry-policy,mbw-roles,mbw-system-settings',
        'value' => 'present|array',
    ]);
    $value = $r->input('value');
    if ($data['key'] === 'mbw-system-users') {
        $old = collect(setting('mbw-system-users', []))->keyBy('id');
        foreach ($value as &$u) {
            $u['password'] = !empty($u['password']) ? Hash::make($u['password']) : ($old[$u['id']]['password'] ?? null);
            abort_unless($u['password'], 422, 'Password required');
        }
        unset($u);
        abort_unless(collect($value)->contains(fn ($u) => \App\Support\RoleAccess::of($u['role']) === 'Admin' && $u['status'] === 'Active'), 422, 'One active Admin required');
    }
    if ($data['key'] === 'mbw-roles') {
        \App\Support\RoleAccess::save(array_intersect_key(\App\Support\RoleAccess::map(), array_flip($value)));
    }
    DB::table('settings')->updateOrInsert(['key' => $data['key']], ['value' => json_encode($value)]);
    return ['ok' => true];
});

});
