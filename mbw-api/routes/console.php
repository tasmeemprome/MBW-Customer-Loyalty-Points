<?php
use App\Support\CustomerCsv;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

Artisan::command('customers:import {file}', function (string $file) {
    $this->info(CustomerCsv::import($file) . ' customers imported');
});

Artisan::command('demo:clear', function () {
    if (!$this->confirm('Shob customer ar transaction muche jabe. Nishchit?')) return;
    DB::table('transactions')->delete();
    DB::table('customers')->delete();
    DB::table('settings')->where('key', 'usedCodes')->delete();
    $this->info('Demo data muche geche');
});

// Points expire N months after they were earned (N from the Redemption & Expiry page).
// Redeemed points use the oldest points first. Opening balances from a CSV never expire.
Artisan::command('points:expire', function () {
    $policy = json_decode(DB::table('settings')->where('key', 'mbw-expiry-policy')->value('value') ?? '{}', true);
    $months = (int) ($policy['period'] ?? 12);
    $cutoff = now('Asia/Dhaka')->subMonths($months)->toDateString();

    $lots = \App\Support\PointLots::build();

    $expired = 0;
    foreach ($lots as $id => $list) {
        $sum = collect($list)->filter(fn ($l) => $l['date'] <= $cutoff)->sum('left');
        if ($sum <= 0) continue;
        DB::transaction(function () use ($id, $sum, $cutoff, &$expired) {
            $c = \App\Models\Customer::lockForUpdate()->find($id);
            if (!$c) return;
            $take = min($sum, $c->points);
            if ($take <= 0) return;
            $c->points -= $take;
            $c->save();
            $row = [
                'id' => 'TX-' . strtoupper(bin2hex(random_bytes(5))),
                'customerId' => $c->id, 'customer' => $c->name,
                'description' => "Expired points (earned on or before $cutoff)",
                'points' => -$take, 'type' => 'Expire',
                'date' => now('Asia/Dhaka')->toDateString(),
            ];
            DB::table('transactions')->insert([
                'uid' => $row['id'], 'data' => json_encode($row), 'date' => $row['date'],
                'points' => $row['points'], 'search' => "{$row['id']} {$row['customer']} {$row['description']} {$row['date']}",
            ]);
            $expired++;
        });
    }
    $this->info("$expired customers had points expired (period: $months months)");
});
