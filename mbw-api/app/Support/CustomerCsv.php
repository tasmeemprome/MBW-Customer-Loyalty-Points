<?php
namespace App\Support;
use App\Models\Customer;
use Illuminate\Support\Facades\DB;

class CustomerCsv {
    // Needs name,phone. Optional points,tier,code. Existing customers keep their points.
    public static function import(string $path): int {
        $f = fopen($path, 'r');
        $head = array_map(fn ($h) => strtolower(trim($h, " \xEF\xBB\xBF")), fgetcsv($f) ?: []);
        abort_unless(in_array('name', $head) && in_array('phone', $head), 422, 'File e name ar phone column lagbe');

        $setting = fn ($k) => json_decode(DB::table('settings')->where('key', $k)->value('value') ?? '[]', true);
        $tiers = collect($setting('tiers'))->sortByDesc('minPoints');
        $number = fn ($code) => (int) preg_replace('/\D/', '', (string) $code);
        $last = max(0, ...Customer::pluck('code')->merge($setting('usedCodes'))->map($number)->all(), ...[0]);
        $n = 0;

        DB::transaction(function () use ($f, $head, $tiers, $number, &$last, &$n) {
            while (($line = fgetcsv($f)) !== false) {
                if (count($line) !== count($head)) continue;
                $r = array_map('trim', array_combine($head, $line));
                $phone = preg_replace('/[^0-9+]/', '', $r['phone']);
                // Excel drops the first 0 of a mobile number
                if (preg_match('/^1\d{9}$/', $phone)) $phone = "0$phone";
                if ($r['name'] === '' || $phone === '') continue;

                $code = $r['code'] ?? '';
                $c = $code !== '' ? Customer::where('code', $code)->first() : Customer::where('phone', $phone)->first();
                if (!$c) {
                    if ($code === '') $code = sprintf('MBW-%04d', ++$last);
                    else $last = max($last, $number($code));
                    $points = (float) str_replace(',', '', $r['points'] ?? 0);
                    $tier = ($r['tier'] ?? '') ?: ($tiers->first(fn ($t) => $points >= $t['minPoints'])['name'] ?? 'Silver');
                    $c = new Customer(['code' => $code, 'points' => $points, 'tier' => $tier]);
                }
                $c->fill(['name' => $r['name'], 'phone' => $phone])->save();
                $n++;
            }
        });
        fclose($f);
        return $n;
    }
}
