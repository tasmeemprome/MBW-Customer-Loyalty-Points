<?php
namespace App\Support;
use Illuminate\Support\Facades\DB;

class PointLots {
    // Every earn is a "lot"; redeems and expiries use the oldest lots first.
    public static function build(): array {
        $lots = [];
        foreach (DB::table('transactions')->orderBy('id')->cursor() as $row) {
            $t = json_decode($row->data, true);
            $id = $t['customerId'];
            if ($t['points'] > 0) {
                $lots[$id][] = ['date' => $t['date'], 'left' => $t['points']];
                continue;
            }
            $use = -$t['points'];
            foreach ($lots[$id] ?? [] as &$lot) {
                $take = min($use, $lot['left']);
                $lot['left'] -= $take;
                $use -= $take;
                if ($use <= 0) break;
            }
            unset($lot);
        }
        return $lots;
    }
}
